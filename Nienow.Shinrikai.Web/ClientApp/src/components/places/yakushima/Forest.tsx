import { noise, shade, useDef, type Pt } from '../../battle/art'
import { BACK_CROWNS, FAR_CROWNS, LEFT_CROWNS, RIGHT_CROWNS, RIM_CROWNS, SHADING_CROWNS, lazy } from './forestPlan'
import { cast, grove, TINTS, type Crown, type Grove, type Tint } from './grove'
import { BACK_LINE, crownAt, FACE, FAR_LINE, LEFT_LINE, lineAt, mix, PALETTE, RIGHT_LINE, type Season } from './layout'

const d = (p: Pt[]) => `M${p.map(([x, y]) => `${x} ${y}`).join('L')}`

// A cor do ar entre os planos: a bruma da estação puxada para o azul do céu.
const AIR = PALETTE.haze.map((h, s) => mix(h, PALETTE.skyTop[s], 0.4))
// Quanto dessa bruma a estação tem: mais na primavera, pouca no outono.
const MIST = [1.35, 1, 0.55, 1.1]
// Tom da mata em cada nível de luz: do vão entre as copas à ponta acesa.
const RAMP = ['gap', 'leafDark', 'leaf', 'leafLight', 'leafTip'] as const
const toneAt = (s: Season, l: number) => {
  const q = Math.min(3.999, Math.max(0, (l - 0.04) / 0.21))
  return mix(PALETTE[RAMP[Math.floor(q)]][s], PALETTE[RAMP[Math.floor(q) + 1]][s], q % 1)
}
// A yamazakura e as folhas que viram, da sombra à luz.
const CHERRY = [
  PALETTE.leafDark[0],
  mix(PALETTE.waterShade[1], PALETTE.leafDark[0], 0.42),
  mix(PALETTE.graniteLit[1], PALETTE.water[1], 0.42),
  mix(PALETTE.water[1], PALETTE.graniteLit[1], 0.15),
]
const GOLD = [PALETTE.leafDark[2], PALETTE.tintOlive[2], mix(PALETTE.tintOlive[2], PALETTE.leafTip[2], 0.6), PALETTE.leafTip[2]]
// Os vermelhos do haze-no-ki do primeiro plano, já esfriados pela distância.
const RUST = [PALETTE.leafDark[3], '#4E3A2E', '#7A4836', '#A0664C']
// Cores de cada matiz na estação, da sombra à luz; sem cor, a copa fica no verde comum.
const TINT: Record<Tint, (s: Season) => string[] | undefined> = {
  blue: (s) => [PALETTE.tintBlue[s]],
  olive: (s) => [PALETTE.tintOlive[s]],
  shoot: (s) => [PALETTE.tintShoot[s]],
  glade: (s) => [PALETTE.leafTip[s]],
  cherry: (s) => (s === 0 ? CHERRY : undefined),
  turning: (s) => [undefined, undefined, GOLD, RUST][s],
}

/*
 * Folhas soltas numa telha de TILE quartos de meio px, para o preenchimento de cada tom: umas pegam luz, outras abrem
 * sombra. As que passam da borda se repetem do outro lado, e a emenda não aparece.
 */
const TILE: Pt = [592, 464]
const leaves = (seed: number, step: number, rare: number) => {
  let out = ''
  for (let y = 0; y < TILE[1]; y += step) {
    for (let x = 0; x < TILE[0]; x += step * 1.25) {
      const n = seed + x * 0.93 + y * 4.3
      if (noise(n) < rare) continue
      const [px, py, r] = [x + noise(n + 1) * step * 1.2, y + noise(n + 2) * step, step * (0.4 + noise(n + 3) * 0.44)].map(Math.round)
      const a = -0.5 + (noise(n + 4) - 0.5) * 1.5
      const [ax, ay] = [Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r)]
      const [bx, by] = [Math.round(ax * 0.5 + ay * 0.45), Math.round(ay * 0.5 - ax * 0.45)]
      for (const dx of px > TILE[0] - r ? [0, TILE[0]] : [0]) {
        for (const dy of py < r ? [0, TILE[1]] : [0]) out += `M${px - dx} ${py + dy}q${bx} ${by} ${ax} ${ay}q${-bx} ${-by} ${-ax} ${-ay}`
      }
    }
  }
  return out.replace(/ -/g, '-')
}
const LIT = leaves(5, 36, 0.3)
const SHADE = leaves(733, 34, 0.55)

// O contorno de cada tom leva um tracejado irregular da própria cor: a borda vira folhagem miúda sem um ponto a mais no caminho.
const FRINGE = { strokeWidth: 3, strokeLinecap: 'round' as const, strokeDasharray: '1 6 3 5 0 4 2 7 4 6 1 5' }

/**
 * A mata de um plano: name prefixa os ids, air (0 a 1) é a bruma dele, sun quanto a luz do céu aberto a amarela, leaf o
 * tamanho das folhas soltas (0 = sem) e dusk as copas do fundo das grotas, que vão em meia sombra por baixo dos tons.
 */
type CanopyProps = { s: Season; g: Grove; name: string; dusk?: Grove; air?: number; sun?: number; leaf?: number }
const Canopy = ({ s, g, name, dusk, air = 0, sun = 0, leaf = 0 }: CanopyProps) => {
  const def = useDef()
  const tone = (l: number) => mix(mix(toneAt(s, l + sun * 0.2), PALETTE.tintOlive[s], l > 0.2 ? sun : 0), AIR[s], air)
  return (
    <g transform="scale(.5)">
      {leaf > 0 && (
        <defs>
          <path id={def.id(`grove-${name}-shade`)} d={SHADE} />
          <path id={def.id(`grove-${name}-lit`)} d={LIT} />
          {g.levels.map((l, i) => (
            <pattern
              key={i} id={def.id(`grove-${name}-${i}`)} width={TILE[0]} height={TILE[1]} patternUnits="userSpaceOnUse"
              patternTransform={`translate(${i * 37} ${i * 53}) scale(${leaf / 4})`}
            >
              <rect width={TILE[0]} height={TILE[1]} fill={tone(l + 0.06)} />
              <use href={`#${def.id(`grove-${name}-shade`)}`} fill={tone(l - 0.12)} opacity="0.6" />
              <use href={`#${def.id(`grove-${name}-lit`)}`} fill={tone(l + 0.27)} opacity="0.7" />
            </pattern>
          ))}
          {TINTS.flatMap((t) => {
            const inks = TINT[t](s) ?? []
            return inks.length < 2 ? [] : inks.map((c, i) => (
              <pattern key={`${t}${i}`} id={def.id(`grove-${name}-${t}-${i}`)} width={TILE[0]} height={TILE[1]} patternUnits="userSpaceOnUse" patternTransform={`scale(${leaf / 4})`}>
                <rect width={TILE[0]} height={TILE[1]} fill={c} />
                <use href={`#${def.id(`grove-${name}-shade`)}`} fill={inks[Math.max(0, i - 1)]} opacity="0.7" />
                <use href={`#${def.id(`grove-${name}-lit`)}`} fill={inks[i + 1] ?? mix(c, PALETTE.light[s], 0.35)} opacity="0.7" />
              </pattern>
            ))
          })}
        </defs>
      )}
      <g fill={tone(0)} stroke={tone(0)} {...FRINGE}>{g.mass.map((p, k) => <path key={k} d={p} />)}</g>
      {dusk?.tones.map((list, i) => (
        <g key={i} fill={tone(dusk.levels[i] * 0.5)} stroke={tone(dusk.levels[i] * 0.5)} {...FRINGE}>{list.map((p, k) => <path key={k} d={p} />)}</g>
      ))}
      {g.tones.map((list, i) => (
        <g key={i} fill={leaf ? def.url(`grove-${name}-${i}`) : tone(g.levels[i] + 0.06)} stroke={tone(g.levels[i] + 0.06)} {...FRINGE}>
          {list.map((p, k) => <path key={k} d={p} />)}
        </g>
      ))}
      {TINTS.flatMap((t) => (TINT[t](s) ?? []).map((c, i, { length }) => (
        <g key={`${t}${i}`} fill={leaf && length > 1 ? def.url(`grove-${name}-${t}-${i}`) : c} stroke={c} {...FRINGE} opacity={(length > 1 ? 1 : 0.36) * (1 - air)}>{g.tint(t)[i].map((p, k) => <path key={k} d={p} />)}</g>
      )))}
    </g>
  )
}

/** Bruma que se junta ao pé de um plano e apaga dali para fora: centro, raios e força. */
const Mist = ({ s, name, at: [x, y, rx, ry], k }: { s: Season; name: string; at: [number, number, number, number]; k: number }) => {
  const def = useDef()
  return (
    <>
      <radialGradient id={def.id(`grove-mist-${name}`)}>
        {[1, 0.72, 0.3, 0].map((o, i) => <stop key={i} offset={i / 3} stopColor={AIR[s]} stopOpacity={o * k * MIST[s]} />)}
      </radialGradient>
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={def.url(`grove-mist-${name}`)} />
    </>
  )
}

// Árvores avulsas que passam da crista: posição no chão, altura e raio da copa. O tronco aparece contra o céu.
const lone = (line: Pt[], list: Pt[], r: number): { trunks: string; crowns: Crown[] } => ({
  // O tronco entra pela copa: vai até um pouco acima do centro dela.
  trunks: list.map(([x, up]) => `M${x} ${(lineAt(line, x) + 4).toFixed(1)}q${(up * 0.1).toFixed(1)} ${-up / 2} 0 ${-up - 5}`).join(''),
  crowns: list.map(([x, up], i) => ({ x, y: lineAt(line, x) - up, r: r * (0.8 + noise(i * 3.1 + x) * 0.5), tone: 0.1, habit: 'dome' })),
})
const BACK_LONE = lone(BACK_LINE, [[768, 3], [848, 4], [873, 4], [968, 4], [1024, 3], [1110, 4]], 4.4)
const LEFT_LONE = lone(LEFT_LINE, [[262, 3], [335, 5], [427, 4], [505, 4], [590, 4], [668, 4]], 6)

// O chão fica um pouco para dentro da crista: contra o céu e contra o vale só aparecem as copas.
// No pé da laje também recua: ali quem encosta no rio é a rocha.
const GROUND = [...LEFT_LINE.map(([x, y]): Pt => [x - 7, y + 6]), ...FACE.slice(1).map(([x, y]): Pt => [y > 560 ? x - 34 : x, y]), [0, 722] as Pt]

const FEW = [0.2, 0.36, 0.54, 0.72]
const FULL = [0.15, 0.29, 0.44, 0.6, 0.77]
const FAR = lazy(() => grove(FAR_CROWNS(), [636, 222, 816, 310], 1, FEW))
const BACK = lazy(() => grove([...BACK_LONE.crowns, ...BACK_CROWNS()], [696, 55, 1282, 366], 1, FEW))
const RIGHT = lazy(() => grove(RIGHT_CROWNS(), [790, 165, 1282, 722], 1.25, [0.13, 0.24, 0.38, 0.54, 0.73], 2.15))
// As copas do fundo das grotas outra vez, com o domo iluminado por inteiro: a tinta é que as deixa em meia sombra. As da crista
// (line) ficam de fora, para não passarem da silhueta.
const hollow = (crowns: Crown[], line: Pt[], box: [number, number, number, number]) => {
  const deep = crowns.filter((c) => c.tone < -0.5 && c.y > lineAt(line, c.x) + c.r * 1.8)
  return grove(deep.map((c) => ({ ...c, tone: 0 })), box, 1.6, [0.26, 0.46], 2.8)
}
const RIGHT_DUSK = lazy(() => hollow(RIGHT_CROWNS(), RIGHT_LINE, [790, 165, 1282, 722]))
// A encosta esquerda em dois: a mata de longe e, na frente dela, a do pé do mirante, com folha maior.
const near = ({ x, y }: { x: number; y: number }) => crownAt.left([x, y]) > 11.5
const UPPER = lazy(() => grove([...LEFT_LONE.crowns, ...LEFT_CROWNS().filter((c) => !near(c))], [-2, -2, 912, 722], 1.25, FULL, 2.2))
const LOWER = lazy(() => grove(LEFT_CROWNS().filter(near), [-2, 180, 840, 722], 1.1, [0.14, 0.26, 0.39, 0.53, 0.68, 0.84], 1.45))
const SHADOW = lazy(() => cast(SHADING_CROWNS(), [100, 110, 960, 722], 2, [0.14, 0.27, 0.4, 0.53, 0.66]))
const RIM = lazy(() => grove(RIM_CROWNS(), [1090, 440, 1282, 600], 1.25, FULL))
const UPPER_DUSK = lazy(() => hollow(LEFT_CROWNS().filter((c) => !near(c)), LEFT_LINE, [-2, -2, 912, 722]))
const LOWER_DUSK = lazy(() => hollow(LEFT_CROWNS().filter(near), LEFT_LINE, [-2, 180, 840, 722]))

/** Morro do fundo e morro das lajes, na bruma. */
export const Hills = ({ s }: { s: Season }) => (
  <g>
    <path d={`${d(FAR_LINE.map(([x, y]) => [x, y + 3]))}V420H640Z`} fill={mix(PALETTE.leafDark[s], AIR[s], 0.5)} />
    <Canopy s={s} g={FAR()} name="far" air={0.4} />
    <path d={`${d(BACK_LINE.map(([x, y]) => [x, y + 4]))}V420H700Z`} fill={mix(PALETTE.gap[s], AIR[s], 0.16)} />
    <path d={BACK_LONE.trunks} fill="none" stroke={mix(PALETTE.gap[s], AIR[s], 0.2)} />
    <Canopy s={s} g={BACK()} name="back" air={0.16} />
    <Mist s={s} name="back" at={[850, 350, 330, 105]} k={0.42} />
  </g>
)
/** Encosta leste, à direita, e o fundo do vale. */
export const RightForest = ({ s }: { s: Season }) => (
  <g>
    {/* O chão do vale é de mata; no leito, onde sobra uma fresta entre a laje e o rio, é rocha molhada. */}
    <path d={`${d(RIGHT_LINE.map(([x, y]) => [x, y + 5]))}V720H800Z`} fill={PALETTE.gap[s]} />
    <path d="M860 600H1030V720H860Z" fill={mix(PALETTE.graniteDark[s], PALETTE.wall[s], 0.5)} />
    <Canopy s={s} g={RIGHT()} dusk={RIGHT_DUSK()} name="right" sun={0.24} leaf={0.6} />
    <Mist s={s} name="valley" at={[880, 385, 210, 95]} k={0.22} />
  </g>
)
/** Mata da encosta esquerda: LeftGround vai atrás do granito, LeftForest na frente (as copas passam da borda da laje). */
export const LeftGround = ({ s }: { s: Season }) => <path d={`${d(GROUND)}Z`} fill={PALETTE.gap[s]} />
export const LeftForest = ({ s }: { s: Season }) => (
  <g>
    <g transform="scale(.5)" fill={shade(PALETTE.graniteDark[s], 0.4)} fillOpacity="0.13">
      {SHADOW().flat().map((p, k) => <path key={k} d={p} />)}
    </g>
    <path d={LEFT_LONE.trunks} fill="none" stroke={PALETTE.gap[s]} strokeWidth="1.2" />
    <Canopy s={s} g={UPPER()} dusk={UPPER_DUSK()} name="upper" leaf={0.55} />
    <Canopy s={s} g={LOWER()} dusk={LOWER_DUSK()} name="lower" leaf={1.15} />
    <Canopy s={s} g={RIM()} name="rim" sun={0.24} leaf={0.6} />
  </g>
)
