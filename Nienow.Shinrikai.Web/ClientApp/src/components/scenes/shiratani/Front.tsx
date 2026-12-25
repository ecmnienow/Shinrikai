import type { CSSProperties } from 'react'
import { blob, num, samples, STILL, useDef, type Pt } from '../../battle/art'
import { FernClump, type Clump } from './Ferns'
import { leaf } from './growth'
import { AUTUMN, DUSK, fade, H, lens, MIST, pick, tint, W, WATER } from './layout'

/*
 * O que passa na frente dela: a água do riacho, que tinge e quebra os pés e o cabelo que boia, com os brilhos da superfície
 * e os anéis em volta das canelas; duas pedras molhadas entre os pés e o cabelo; a moldura de samambaias nos cantos de
 * baixo e as folhas que a rajada arranca. Nada sobe acima de WATER entre x 250 e 480.
 */
const SURFACE = `M-10 ${WATER}H${W + 10}V${H}H-10Z`
// Lâminas de luz na superfície: o poente à esquerda, a névoa à direita, rarefeitas em cima dos pés.
const glints = (x0: number, x1: number, n: number, seed: number) => samples(n).map((_, k) => {
  const y = WATER + 1 + pick(seed + k, 0, 1) ** 1.4 * 30
  return lens(pick(seed + k + 40, x0, x1), y, pick(seed + k + 80, 8, 26) * (0.6 + (y - WATER) / 40), 0.5 + (y - WATER) / 30)
}).join('')
const WARM = glints(-20, 250, 16, 2000)
const COOL = glints(340, 700, 22, 2100)
// Anéis que as canelas mandam para fora, bem deitados.
// Só a metade da frente de cada anel, quebrada: a de trás some na pedra e nas canelas.
const RINGS = [[288, 16], [312, 12], [298, 30]].map(([x, r]) => `M${x - r} ${WATER + 1}a${r} ${num(r * 0.16)} 0 0 0 ${num(r * 1.2)} ${num(r * 0.15)}M${num(x + r * 0.5)} ${num(WATER + 1 + r * 0.14)}a${r} ${num(r * 0.16)} 0 0 0 ${num(r * 0.5)} ${num(-r * 0.14)}`).join('')
// Folhas boiando abaixo dos pés.
const FLOAT = [[60, 322, 0], [250, 326, 1], [420, 320, 3], [560, 328, 2], [150, 316, 1]].map(([x, y, c], k) => ({ d: leaf([x, y], 6, pick(k + 900, -40, 40), 0.46), c: AUTUMN[c] }))

// Pedras molhadas da frente: centro, meia largura, meia altura e semente.
const STONES: [number, number, number, number, number][] = [[292, 324, 20, 8, 3], [452, 322, 30, 11, 7], [418, 330, 14, 6, 11]]

// Moldura: touceiras nos cantos de baixo, a da direita baixa para só roçar as pontas do cabelo.
const CORNERS: Clump[] = [[[24, 338], 70, 9, [-150, -40], 3100], [[92, 340], 48, 6, [-120, -60], 3200], [[676, 340], 46, 6, [-170, -110], 3300]]
// Folhas que a rajada arranca e leva para fora do quadro: ponto de saída, deslocamento e giro.
const FLURRY: [Pt, number, number, number, number][] = [[[150, 40], -230, 90, 520, 0], [[200, 70], -300, 40, -400, 1], [[120, 96], -190, 130, 300, 3], [[250, 30], -320, 110, -620, 2], [[96, 60], -170, 60, 460, 1]]

export function Front({ step }: { step: number }) {
  const def = useDef()
  const water = [['#2C4A44', '#0E2420'], ['#26403C', '#0C1E1C'], ['#203636', '#0A1A1C'], ['#182A30', '#060E14'], ['#34485A', '#16222E']][step]
  const shade = [0, 0.18, 0.34, 0.5, 0.3][step]
  return (
    <g>
      <defs>
        <linearGradient id={def.id('shiratani-front-water')} x1="0" y1={WATER} x2="0" y2={H} gradientUnits="userSpaceOnUse">
          <stop offset="0" style={tint(water[0])} stopOpacity={0.15} />
          <stop offset=".25" style={tint(water[0])} stopOpacity={0.4} />
          <stop offset="1" style={tint(water[1])} stopOpacity={0.62} />
        </linearGradient>
        <linearGradient id={def.id('shiratani-front-stone')} x1="0" y1="0" x2=".3" y2="1">
          <stop offset="0" stopColor="#8C8A7A" />
          <stop offset=".35" stopColor="#3C3E36" />
          <stop offset="1" stopColor="#0E120E" />
        </linearGradient>
        <radialGradient id={def.id('shiratani-front-mist')}>
          <stop offset="0" stopColor={MIST} stopOpacity={0.7} />
          <stop offset="1" stopColor={MIST} stopOpacity={0} />
        </radialGradient>
      </defs>

      <path d={SURFACE} fill={def.url('shiratani-front-water')} />
      <g style={fade([1, 0.8, 0.55, 0.35, 0.5][step])}>
        <g>
          {!STILL && <animateTransform attributeName="transform" type="translate" from="0 0" to={`${W} 0`} dur="30s" repeatCount="indefinite" />}
          {[0, -W].map((dx) => (
            <g key={dx} transform={`translate(${dx} 0)`}>
              <path d={WARM} fill={DUSK} style={fade([0.55, 0.4, 0.25, 0.1, 0][step])} />
              <path d={COOL} fill="#DCEAEC" opacity={0.4} />
              {FLOAT.map(({ d, c }, k) => <path key={k} d={d} fill={c} opacity={0.9} />)}
            </g>
          ))}
        </g>
        <path d={RINGS} fill="none" stroke="#E6F0EC" strokeWidth={0.6}>
          {!STILL && <animate attributeName="opacity" values="0;.35;0" dur="2.4s" repeatCount="indefinite" />}
        </path>
      </g>

      {STONES.map(([x, y, rx, ry, seed]) => (
        <g key={seed}>
          <path d={blob([x, y], rx, ry, seed, 0.25)} fill={def.url('shiratani-front-stone')} />
          <path d={blob([x - rx * 0.25, y - ry * 0.45], rx * 0.55, ry * 0.32, seed + 1, 0.3)} fill="#4E6A2C" />
          <path d={`M${num(x - rx * 0.8)} ${num(y - ry * 0.2)}q${num(rx * 0.3)} ${num(-ry * 0.6)} ${num(rx * 0.8)} ${num(-ry * 0.7)}`} fill="none" stroke="#E4EEE8" strokeWidth={0.8} strokeLinecap="round" opacity={0.6} />
          <path d={`M${num(x - rx * 1.3)} ${num(y + ry * 0.3)}q${num(rx * 0.3)} -2 ${num(rx * 0.6)} -1`} fill="none" stroke="#F2F6F2" strokeWidth={0.9} strokeLinecap="round" opacity={0.7} />
        </g>
      ))}

      <ellipse cx={110} cy={316} rx={150} ry={22} fill={def.url('shiratani-front-mist')} style={fade([0, 0, 0.15, 0.25, 0.75][step], 4)} />
      <ellipse cx={590} cy={318} rx={150} ry={20} fill={def.url('shiratani-front-mist')} style={fade([0, 0, 0.15, 0.25, 0.7][step], 4)} />

      {CORNERS.map((c) => <FernClump key={c[4]} clump={c} rim={DUSK} near shade={shade} />)}
      <g className="shiratani-gust">
        <g className="shiratani-flurry">
          {FLURRY.map(([p, dx, dy, spin, c], k) => <path key={k} d={leaf(p, 5, k * 70, 0.45)} fill={AUTUMN[c]} style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--spin': `${spin}deg`, transformOrigin: `${p[0]}px ${p[1]}px` } as CSSProperties} />)}
        </g>
      </g>
    </g>
  )
}
