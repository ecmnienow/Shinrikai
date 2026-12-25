import type { CSSProperties } from 'react'
import { add, at, frame, noise, num, polar, pt, STILL, useDef, type Pt } from '../../battle/art'
import { WATER } from '../../scenes/shiratani/layout'
import { DUSK, HAIR, HAIR_SHEEN, MIST, SAKAKI } from './look'

/*
 * Efeitos de golpe da yamahime: o pai monta cada um só no evento, e cada animação de Strikes.css roda uma vez e termina
 * apagada. O ramo de sakaki que a cala, o riso que chama o aluno, a água que estoura quando ela se revela, as trocas de
 * faixa e o silêncio da derrota.
 */
const vars = (v: Record<string, number | string>, delay = 0) =>
  ({ ...Object.fromEntries(Object.entries(v).map(([k, x]) => [`--${k}`, typeof x === 'number' ? `${num(x)}px` : x])), animationDelay: `${Math.round(delay * 1000)}ms` }) as CSSProperties

type Leaf = { base: Pt; len: number; a: number }
type Tone = { body: string; lit: string; rib: string; sheen?: string }
/** Folha oblonga e lisa, da base para `a` graus: a metade de cima pega a luz, com o brilho de cera junto da nervura. */
function leafOf({ base, len, a }: Leaf) {
  const up = Math.cos((a * Math.PI) / 180) > 0 ? -90 : 90
  const p = (s: number, k: number) => pt(add(add(base, polar(len * s, a)), polar(len * 0.2 * k, a + up)))
  const edge = `M${p(0, 0)}C${p(0.12, 0.72)} ${p(0.4, 1.08)} ${p(0.62, 0.94)}C${p(0.8, 0.82)} ${p(0.95, 0.36)} ${p(1, 0)}`
  return {
    body: `${edge}C${p(0.95, -0.36)} ${p(0.8, -0.82)} ${p(0.62, -0.94)}C${p(0.4, -1.08)} ${p(0.12, -0.72)} ${p(0, 0)}Z`,
    lit: `${edge}Q${p(0.5, 0.1)} ${p(0, 0)}Z`,
    sheen: `M${p(0.2, 0.16)}Q${p(0.46, 0.68)} ${p(0.82, 0.22)}Q${p(0.48, 0.34)} ${p(0.2, 0.16)}Z`,
    rib: `M${p(-0.16, 0)}Q${p(0.5, 0.08)} ${p(0.94, 0)}`,
  }
}
function Foliage({ list, tone }: { list: Leaf[]; tone: Tone }) {
  const d = (key: keyof ReturnType<typeof leafOf>) => list.map((l) => leafOf(l)[key]).join('')
  return (
    <g>
      <path d={d('body')} fill={tone.body} />
      <path d={d('lit')} fill={tone.lit} opacity={0.55} />
      {tone.sheen && <path d={d('sheen')} fill={tone.sheen} opacity={0.5} />}
      <path d={d('rib')} fill="none" stroke={tone.rib} strokeWidth={0.45} strokeLinecap="round" />
    </g>
  )
}
const centered = (len: number, a: number): Leaf => ({ base: polar(-len / 2, a), len, a })
const GLOSSY: Tone = { body: SAKAKI.leaf, lit: SAKAKI.light, rib: '#A9C47E', sheen: '#E8F4D4' }
/** O avesso da folha de sakaki, mais claro e fosco. */
const PALE: Tone = { body: '#5F7B4C', lit: '#A9C28C', rib: '#D6E2BC' }
const AUTUMN: Tone[] = [{ body: '#9C3E24', lit: '#E0824A', rib: '#E8A878' }, { body: '#B97E2E', lit: '#EEC26A', rib: '#F4D9A0' }, { body: '#6E5228', lit: '#AE8A4E', rib: '#C9AA74' }]
const DEAD: Tone[] = [{ body: '#3E3022', lit: '#6E5A3E', rib: '#24190F' }, { body: '#2E2620', lit: '#5A4C3C', rib: '#1A140E' }, { body: '#54402C', lit: '#86694A', rib: '#2E2216' }]
const drop = (r: number) => `M0 ${num(-r * 1.9)}Q${num(r * 1.2)} 0 0 ${num(r)}Q${num(-r * 1.2)} 0 0 ${num(-r * 1.9)}Z`

// Ramo no espaço da mão do aluno, fora do quadro à esquerda; PLACE o deita na direção do peito dela, (351, 150) na ponta.
const PLACE = 'translate(-24 196) rotate(-7)'
const STEM: Pt[] = [[0, 0], [130, -10], [270, -8], [380, 2]]
const twig = (s: number, offs: Pt[]): Pt[] => [at(STEM, s), ...offs.map((d) => add(at(STEM, s), d))]
const TWIGS = [STEM, twig(0.6, [[34, -14], [74, -26], [108, -28]]), twig(0.74, [[26, 10], [58, 22], [88, 22]])]
const curve = ([a, b, c, d]: Pt[]) => `M${pt(a)}C${pt(b)} ${pt(c)} ${pt(d)}`
const heading = (c: Pt[], s: number) => {
  const { tx, ty } = frame(c, s)
  return (Math.atan2(ty, tx) * 180) / Math.PI
}
/** Folhas alternadas em duas fileiras, mais deitadas para a ponta; shed é a batida em que a folha se solta (0: fica). */
const LEAVES = TWIGS.flatMap((c, j) => {
  const n = [10, 6, 5][j]
  return Array.from({ length: n }, (_, i) => {
    const s = (j ? 0.12 : 0.58) + ((j ? 0.85 : 0.39) * i) / (n - 1)
    const a = heading(c, s) + (i % 2 ? 1 : -1) * (34 + 18 * noise(j * 20 + i)) * (1 - 0.35 * s)
    const len = 19 + 8 * noise(j * 30 + i + 7) - 4 * s
    return { leaf: { base: add(at(c, s), polar(len * 0.16, a)), len, a }, tone: noise(j * 40 + i + 3) > 0.78 ? PALE : GLOSSY, shed: i >= n - (j ? 2 : 3) ? 1 + ((i + j) % 2) : 0 }
  })
})
const CONTACT = [0.32, 0.7]
/** Gema curva, em garra, na ponta de cada galho: o sinal do sakaki. */
const BUDS = TWIGS.map((c) => {
  const [e, d] = [c[3], heading(c, 0.98)]
  return `M${pt(e)}Q${pt(add(e, polar(5, d - 14)))} ${pt(add(e, polar(9, d - 38)))}`
}).join('')
const SCARS = [0.12, 0.26, 0.4, 0.5].map((s) => at(STEM, s)).map(([x, y]) => `M${num(x - 1.2)} ${num(y - 1.2)}q1.2 -1 2.4 0`).join('')
const TIE = at(STEM, 0.54)
// Shide: tira de papel cortada e dobrada em quatro painéis em zigue-zague, cada um quase uma largura ao lado do de cima e
// inclinado como um raio; os de trás ficam na sombra e cada dobra mostra o papel virando.
const [SW, SH, JOG] = [4.4, 10, 3.6]
const PANELS: Pt[] = [0, 1, 2, 3].map((k) => [k % 2 ? -JOG : 0, 2.6 + k * SH])
const panel = ([x, y]: Pt) => `M${num(x)} ${num(y)}h${SW}l-0.8 ${SH}h${-SW}Z`
const SHIDE = {
  front: PANELS.filter((_, k) => k % 2 === 0).map(panel).join(''),
  back: PANELS.filter((_, k) => k % 2).map(panel).join(''),
  folds: PANELS.slice(0, -1).map(([x, y], k) => (k % 2 ? `M${x + SW - 0.8} ${y + SH}L${x + SW - 2.4} ${y + SH + 1.8}L${x + JOG - 0.8} ${y + SH}Z` : `M${x - 0.8} ${y + SH}L${x + 0.8} ${y + SH + 1.8}L${x + SW - JOG - 0.8} ${y + SH}Z`)).join(''),
  rim: PANELS.filter((_, k) => k % 2 === 0).map(([x, y]) => `M${x + 0.3} ${y}l-0.8 ${SH}`).join(''),
}
const SPARK = Array.from({ length: 8 }, (_, k) => `M${pt(polar(k % 2 ? 20 : 36, k * 45 + 22))}L${pt(polar(2.2, k * 45 + 112))}L${pt(polar(2.2, k * 45 - 68))}Z`).join('')

/** Golpe do aluno: o ramo de sakaki com shide entra pela esquerda, é agitado duas vezes diante dela e sai, perdendo folhas. */
export function Sakaki() {
  const def = useDef()
  if (STILL) return null
  return (
    <g>
      <radialGradient id={def.id('yama-flash')}>
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".35" stopColor={SAKAKI.paper} stopOpacity={0.8} />
        <stop offset="1" stopColor={SAKAKI.paper} stopOpacity={0} />
      </radialGradient>
      <g transform={PLACE}>
        <g className="yama-bough" strokeLinecap="round" fill="none">
          <path d={curve(STEM)} stroke={SAKAKI.stem} strokeWidth={2} />
          <path d={curve(STEM)} stroke={SAKAKI.stem} strokeWidth={3.4} strokeDasharray="230 400" />
          <path d={TWIGS.slice(1).map(curve).join('')} stroke={SAKAKI.stem} strokeWidth={1.3} />
          <path d={TWIGS.map(curve).join('')} stroke="#A0805A" strokeWidth={0.6} transform="translate(0 -0.8)" opacity={0.8} />
          <path d={SCARS} stroke="#3A2814" strokeWidth={0.7} />
          <path d={BUDS} stroke="#7E9C4C" strokeWidth={1.1} />
          {[GLOSSY, PALE].map((tone) => <Foliage key={tone.body} list={LEAVES.filter((l) => !l.shed && l.tone === tone).map((l) => l.leaf)} tone={tone} />)}
          {LEAVES.filter((l) => l.shed).map(({ leaf, tone, shed }, i) => (
            <g key={i} className="yama-pluck" style={vars({ at: `${CONTACT[shed - 1] * 1000}ms` })}>
              <Foliage list={[leaf]} tone={tone} />
            </g>
          ))}
          <g transform={`translate(${pt(TIE)}) rotate(7)`}>
            {[[7, true], [-1, false]].map(([dx, back]) => (
              <g key={String(back)} transform={`translate(${dx} 0)`}>
                <g className="yama-shide" style={vars({}, back ? 0.05 : 0)}>
                  <path d={SHIDE.front} fill={back ? '#DCD5C4' : SAKAKI.paper} />
                  <path d={SHIDE.back} fill={back ? '#B4AA94' : '#CFC6B0'} />
                  <path d={SHIDE.folds} fill="#A89C82" />
                  {!back && <path d={SHIDE.rim} stroke={DUSK} strokeWidth={0.6} opacity={0.8} />}
                </g>
              </g>
            ))}
            <path d="M-2.4 -2.6h4.8v5.2h-4.8Z" fill={SAKAKI.paper} />
            <path d="M-2.4 2.6h4.8" stroke="#B8AE96" strokeWidth={0.6} />
          </g>
        </g>
        {LEAVES.filter((l) => l.shed).map(({ leaf: { base, len, a }, tone, shed }, i) => (
          <g key={i} transform={`translate(${pt(add(base, polar(len / 2, a)))})`}>
            <g className="yama-fly" style={vars({ dx: 30 + 50 * noise(i + 3), dy: 16 + 40 * noise(i + 9), spin: `${num(600 * (noise(i + 5) - 0.5))}deg`, fall: 110 }, CONTACT[shed - 1])}>
              <Foliage list={[centered(len, a)]} tone={tone} />
            </g>
          </g>
        ))}
      </g>
      {CONTACT.map((t, k) => (
        <g key={t} transform="translate(346 150)">
          <g className="yama-flash" style={vars({}, t)}>
            <circle r={24 + 8 * k} fill={def.url('yama-flash')} />
            <path d={SPARK} fill="#FFFFFF" transform={`scale(${1 + 0.3 * k})`} />
          </g>
        </g>
      ))}
    </g>
  )
}

/** Crescente aberto para a direita, de raio r, meia abertura de 55° e espessura t no meio: uma onda do riso. */
const lune = (r: number, t: number) => {
  const [x, y] = [-r * Math.cos(0.96), r * Math.sin(0.96)]
  const s = r * (1 - Math.cos(0.96)) - t
  const R = (y * y + s * s) / (2 * s)
  return `M${num(x)} ${num(-y)}A${r} ${r} 0 0 0 ${num(x)} ${num(y)}A${num(R)} ${num(R)} 0 0 1 ${num(x)} ${num(-y)}Z`
}
// Gargalhada em duas rajadas (ha-ha-ha-ha, ha-ha-ha) e, na isca, um risinho de quatro por trás da mão, mais perto e mais
// fraco. As ondas ficam entre y 82 e 130 e somem antes de x 60, longe das mechas que disparam por cima da cabeça.
const CACKLE = [0, 0.11, 0.22, 0.34, 0.52, 0.63, 0.75].map((t, i) => ({ t, far: -226 - 30 * noise(i + 3), grow: 1.35 + 0.25 * noise(i + 9) }))
const GIGGLE = [0, 0.15, 0.3, 0.44].map((t, i) => ({ t, far: -110 - 36 * noise(i + 5), grow: 1 + 0.2 * noise(i + 1) }))
export function Laugh({ lure }: { lure: boolean }) {
  const def = useDef()
  if (STILL) return null
  const [halo, core] = lure ? ['#FFE2C4', '#FFF6EA'] : ['#E2ECF0', '#FFFFFF']
  return (
    <g transform="translate(340.4 102.4)" className={lure ? 'yama-coy' : undefined}>
      {!lure && (
        <g>
          <radialGradient id={def.id('yama-breath')}>
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.9} />
            <stop offset="1" stopColor={MIST} stopOpacity={0} />
          </radialGradient>
          <ellipse className="yama-breath" cx={-5} rx={10} ry={7} fill={def.url('yama-breath')} />
        </g>
      )}
      {(lure ? GIGGLE : CACKLE).map(({ t, far, grow }) => (
        <g key={t} className="yama-ring" style={vars({ far, grow: num(grow) }, t)}>
          <path d={lune(18, 6)} fill={halo} opacity={0.4} />
          <path d={lune(18, 2.2)} fill={core} />
          <path d={lune(14, 1)} fill={core} opacity={0.5} transform="translate(5 0)" />
        </g>
      ))}
    </g>
  )
}

// O meio entre os pés, onde a água estoura, e cada pé (leg.ts).
const FEET = 362
const SOLES = [340, 384]
// A coroa d'água em volta dos pés: lâminas que sobem tortas para fora do meio, gotas e as folhas que boiavam.
// Cada lâmina afina para cima e arrebenta numa conta d'água na ponta.
const JETS = Array.from({ length: 11 }, (_, i) => {
  const x = FEET - 36 + (74 * (i + noise(i + 50))) / 11
  const [h, w, lean] = [30 + 60 * noise(i + 60) * (1 - Math.abs(x - FEET) / 80), 3.4 + 3.6 * noise(i + 70), (x - FEET) * 0.5]
  return {
    x, t: 0.06 * noise(i + 80), tip: [lean, -h] as Pt, w,
    body: `M${num(-w)} 0C${num(-w * 0.6)} ${num(-h * 0.5)} ${num(lean - 1)} ${num(-h * 0.8)} ${num(lean)} ${num(-h)}C${num(lean + 0.6)} ${num(-h * 0.7)} ${num(w * 0.5)} ${num(-h * 0.4)} ${num(w)} 0Z`,
    core: `M${num(-w * 0.4)} 0Q${num(lean * 0.3 - w * 0.3)} ${num(-h * 0.5)} ${num(lean)} ${num(-h)}`,
  }
})
/** A água que se ergue em cúpula sob cada pé antes de estourar. */
const MOUND = 'M-20 0C-14 -5 -8 -17 0 -17C8 -17 14 -5 20 0Z'
const SPRAY = Array.from({ length: 30 }, (_, i) => {
  const x = FEET - 34 + 70 * noise(i * 3.1 + 5)
  return { x, r: 0.6 + 1.4 * noise(i * 2.7) ** 2, dx: (x - FEET) * (0.6 + noise(i + 9)) + 14 * (noise(i + 20) - 0.5), dy: -40 - 80 * noise(i * 1.3 + 2), t: 0.04 + 0.2 * noise(i + 40) }
})
const RISEN = Array.from({ length: 10 }, (_, i) => {
  const x = FEET - 40 + 82 * noise(i * 4.3)
  return { x, len: 12 + 6 * noise(i + 3), a: 360 * noise(i + 7), dx: (x - FEET) * 0.8 + 20 * (noise(i + 2) - 0.5), dy: -60 - 70 * noise(i + 11), spin: 700 * (noise(i + 13) - 0.5), t: 0.08 + 0.15 * noise(i) }
})
/** Ela se revela: a água estoura em volta dos pés, folhas e respingos sobem e um clarão frio sobe por ela. */
export function Reveal() {
  const def = useDef()
  if (STILL) return null
  return (
    <g>
      <radialGradient id={def.id('yama-chill')}>
        <stop offset="0" stopColor="#F4FBFF" stopOpacity={0.9} />
        <stop offset=".45" stopColor={MIST} stopOpacity={0.45} />
        <stop offset="1" stopColor={MIST} stopOpacity={0} />
      </radialGradient>
      <g transform={`translate(${FEET} 210)`}>
        <ellipse className="yama-chill" rx={150} ry={140} fill={def.url('yama-chill')} />
      </g>
      {[0, 0.18, 0.4].map((t) => (
        <g key={t} transform={`translate(${FEET} ${WATER + 2})`}>
          <ellipse className="yama-ripple" rx={34} ry={4.5} fill="none" stroke="#E8F4F8" strokeWidth={0.9} style={vars({}, t)} />
        </g>
      ))}
      {[-180, 180].map((dx) => (
        <g key={dx} transform={`translate(${FEET} ${WATER + 0.5})`}>
          <path className="yama-glint" d="M-24 0H24" stroke="#FFFFFF" strokeWidth={1.2} strokeLinecap="round" style={vars({ dx })} />
        </g>
      ))}
      {SOLES.map((x) => (
        <g key={x} transform={`translate(${x} ${WATER + 1})`}>
          <g className="yama-jet">
            <path d={MOUND} fill="#CFE4EC" opacity={0.6} />
            <path d="M-12 -7C-8 -13 -3 -15 2 -15" fill="none" stroke="#FFFFFF" strokeWidth={0.8} strokeLinecap="round" opacity={0.8} />
          </g>
        </g>
      ))}
      {JETS.map(({ x, t, tip, w, body, core }) => (
        <g key={x} transform={`translate(${num(x)} ${WATER})`}>
          <g className="yama-jet" style={vars({}, t)}>
            <path d={body} fill="#DCEEF4" opacity={0.85} />
            <circle cx={num(tip[0] * 1.06)} cy={num(tip[1] - w * 0.7)} r={num(w * 0.3)} fill="#EAF6FA" />
            <path d={core} fill="none" stroke="#FFFFFF" strokeWidth={0.7} />
          </g>
        </g>
      ))}
      {SPRAY.map(({ x, r, dx, dy, t }, i) => (
        <g key={i} transform={`translate(${num(x)} ${WATER - 4})`}>
          <path className="yama-fly" d={drop(r)} fill={i % 3 ? '#E4F2F8' : '#FFFFFF'} style={vars({ dx, dy, spin: '0deg', flip: '1', fall: 120, dur: '1.1s' }, t)} />
        </g>
      ))}
      {RISEN.map(({ x, len, a, dx, dy, spin, t }, i) => (
        <g key={i} transform={`translate(${num(x)} ${WATER})`}>
          <g className="yama-fly" style={vars({ dx, dy, spin: `${num(spin)}deg`, fall: 70, dur: '1.8s' }, t)}>
            <Foliage list={[centered(len, a)]} tone={AUTUMN[i % 3]} />
          </g>
        </g>
      ))}
    </g>
  )
}

/** Fio solto de cabelo, de comprimento len, deitado em `a` graus, com a curva em S de k. */
const strand = (len: number, a: number, k: number) => {
  const p = (s: number, off: number) => pt(add(polar(len * s, a), polar(off, a + 90)))
  return `M${p(-0.5, 0)}C${p(-0.2, k)} ${p(0.2, -k)} ${p(0.5, 0)}`
}
// Folhas mortas e fios do cabelo dela, arrancados da cabeleira e do colo, voam para a direita, rio abaixo.
const TORN = Array.from({ length: 26 }, (_, i) => ({
  at: [340 + 80 * noise(i * 3.7), 60 + 170 * noise(i * 5.3)] as Pt, dx: 110 + 150 * noise(i + 8), dy: -50 + 70 * noise(i + 4), spin: 500 * (noise(i + 2) - 0.5), t: 0.05 + 0.2 * noise(i + 6),
  len: 16 + 24 * noise(i + 10), a: 360 * noise(i + 12),
}))
/** Riscos de vento: crescentes finos e longos que arqueiam para cima, cada um num atraso. */
const GUSTS = Array.from({ length: 6 }, (_, i) => {
  const [len, bow] = [130 + 90 * noise(i + 31), 10 + 12 * noise(i + 33)]
  return { y: 74 + 30 * i + 12 * noise(i + 30), t: 0.04 * i + 0.08 * noise(i + 32), d: `M${num(-len / 2)} 0Q0 ${num(-bow - 3)} ${num(len / 2)} -6Q0 ${num(-bow + 1)} ${num(-len / 2)} 0Z` }
})
/** Ela perde uma faixa: uma rajada escura de folhas mortas e fios de cabelo. */
export function Worse() {
  const def = useDef()
  if (STILL) return null
  return (
    <g>
      <linearGradient id={def.id('yama-gust')} x1="0" x2="1">
        <stop offset="0" stopColor="#120E12" stopOpacity={0} />
        <stop offset=".6" stopColor="#120E12" stopOpacity={0.6} />
        <stop offset="1" stopColor="#120E12" stopOpacity={0} />
      </linearGradient>
      {GUSTS.map(({ y, t, d }) => (
        <g key={y} transform={`translate(400 ${num(y)})`}>
          <path className="yama-gust" d={d} fill={def.url('yama-gust')} style={vars({}, t)} />
        </g>
      ))}
      {TORN.map(({ at: [x, y], dx, dy, spin, t, len, a }, i) => (
        <g key={i} transform={`translate(${num(x)} ${num(y)})`}>
          <g className="yama-fly" style={vars({ dx, dy, spin: `${num(spin)}deg`, fall: 40, dur: '1.25s' }, t)}>
            {i % 2 ? (
              <path d={strand(len, a, 3 + 4 * noise(i))} fill="none" stroke={i % 3 ? HAIR[1] : HAIR_SHEEN} strokeWidth={0.7} strokeLinecap="round" />
            ) : (
              <Foliage list={[centered(9 + len * 0.3, a)]} tone={DEAD[i % 3]} />
            )}
          </g>
        </g>
      ))}
    </g>
  )
}

// Três feixes do sol baixo, entre os cedros, da borda esquerda até ela, e o pó que brilha neles. Cada feixe são três cunhas
// sobrepostas, da mais larga à mais estreita, para a borda esmaecer sem filtro.
const RAYS = [[30, 54, 92, 148], [84, 104, 150, 214], [124, 140, 206, 262]].map(([a, b, c, d], k) => ({
  t: 0.07 * k, soft: [0, 7, 16].map((e) => `M-10 ${num(a - e * 0.3)}L-10 ${num(b + e * 0.3)}L470 ${d + e}L470 ${c - e}Z`),
}))
const MOTES = Array.from({ length: 12 }, (_, i) => ({ at: [150 + 230 * noise(i * 2.3), 70 + 160 * noise(i * 4.1)] as Pt, r: 0.6 + 0.8 * noise(i + 3), dx: 30 + 40 * noise(i + 5), dy: 14 * (noise(i + 7) - 0.5), t: 0.15 * noise(i + 9) }))
/** Ela se cura: a luz quente do entardecer treme sobre ela, vinda da esquerda. */
export function Better() {
  const def = useDef()
  if (STILL) return null
  return (
    <g>
      <linearGradient id={def.id('yama-ray')} gradientUnits="userSpaceOnUse" x1="0" x2="470" y1="0" y2="0">
        <stop offset="0" stopColor={DUSK} stopOpacity={0} />
        <stop offset=".35" stopColor={DUSK} stopOpacity={0.36} />
        <stop offset=".75" stopColor={DUSK} stopOpacity={0.3} />
        <stop offset="1" stopColor={DUSK} stopOpacity={0} />
      </linearGradient>
      <radialGradient id={def.id('yama-glow')}>
        <stop offset="0" stopColor={DUSK} stopOpacity={0.5} />
        <stop offset="1" stopColor={DUSK} stopOpacity={0} />
      </radialGradient>
      {RAYS.map(({ soft, t }) => (
        <g key={t} className="yama-ray" style={vars({}, t)}>
          {soft.map((d) => <path key={d} d={d} fill={def.url('yama-ray')} />)}
        </g>
      ))}
      <ellipse className="yama-ray" cx={354} cy={150} rx={66} ry={98} fill={def.url('yama-glow')} style={vars({}, 0.04)} />
      {MOTES.map(({ at: [x, y], r, dx, dy, t }, i) => (
        <g key={i} transform={`translate(${num(x)} ${num(y)})`}>
          <circle className="yama-mote" r={num(r)} fill={i % 3 ? DUSK : '#FFF2DC'} style={vars({ dx, dy }, t)} />
        </g>
      ))}
    </g>
  )
}

// Chuva de folhas de sakaki: caem devagar, balançando, sobre ela e pousam no riacho, onde a corrente as leva um pouco.
const RAIN = Array.from({ length: 16 }, (_, i) => {
  const [x, y] = [252 + (196 * (i + noise(i * 2.9))) / 16, -24 + 26 * noise(i + 4)]
  return { x, y, fall: WATER + 3 + 16 * noise(i + 8) - y, len: 14 + 6 * noise(i + 12), a: (i % 2 ? 0 : 180) + 30 * (noise(i + 16) - 0.5), sway: 8 + 10 * noise(i + 20), rest: `${num(20 * (noise(i + 24) - 0.5))}deg`, t: 0.5 * noise(i * 5.1), tone: i % 4 === 3 ? PALE : GLOSSY }
})
const FALL = 2.3
/** Derrota: as folhas de sakaki caem sobre ela e um anel de silêncio se fecha nela. */
export function Silence() {
  const def = useDef()
  if (STILL) return null
  return (
    <g>
      <radialGradient id={def.id('yama-calm')}>
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.7} />
        <stop offset="1" stopColor={MIST} stopOpacity={0} />
      </radialGradient>
      {[0.2, 0.55].map((t) => (
        <g key={t} transform="translate(362 165)">
          <g className="yama-hush" fill="none" style={vars({}, t)}>
            <circle r={238} stroke={MIST} strokeWidth={16} opacity={0.12} />
            <circle r={240} stroke={MIST} strokeWidth={2.4} opacity={0.6} />
            <circle r={233} stroke="#FFFFFF" strokeWidth={0.8} />
          </g>
        </g>
      ))}
      <g transform="translate(362 165)">
        <ellipse className="yama-calm" rx={40} ry={56} fill={def.url('yama-calm')} style={vars({}, 2.3)} />
      </g>
      {RAIN.map(({ x, y, fall, len, a, sway, rest, t, tone }, i) => (
        <g key={i}>
          <g transform={`translate(${num(x)} ${num(y)})`}>
            <g className="yama-fall" style={vars({ fall, dur: `${FALL}s` }, t)}>
              <g className="yama-sway" style={vars({ sway, rest, dur: `${FALL}s` }, t)}>
                <Foliage list={[centered(len, a)]} tone={tone} />
              </g>
            </g>
          </g>
          <g transform={`translate(${num(x)} ${num(y + fall)})`}>
            <ellipse className="yama-ripple" rx={9} ry={1.6} fill="none" stroke="#E8F4F8" strokeWidth={0.6} style={vars({ dur: '0.7s' }, t + FALL * 0.78)} />
          </g>
        </g>
      ))}
    </g>
  )
}
