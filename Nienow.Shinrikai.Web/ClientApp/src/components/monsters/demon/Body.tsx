import type { SVGProps } from 'react'
import { useScope } from '../../battle/art'
import { MEMBRANE_PAINT } from './detail/membrane'
import { FIRE_LAYERS, PUFFS } from './fire'
import { LOCKS } from './mane'
import { FLAME_COUNT } from './flames'
import { NECK_LEAVES, NECK_TILES } from './neck'
import { EDGES, GASH, modelOf, type Part } from './rig'
import type { Side } from './skeleton'
import { GRAIN } from './skin'
import { RUBBLE } from './wounds'

/*
 * Os traços do dragão, vazios: o rig (rig.ts) preenche o caminho e a cor de cada um a cada quadro, pelo data-r. A ordem
 * aqui é a de pintura, do fundo para a frente.
 */
const INK = '#0d0f12'
/** Os contornos saem de outline em unidades miúdas (skin.ts). */
const FINE = `scale(${1 / GRAIN})`
const LAVA_EDGE = { stroke: '#B8300A', strokeOpacity: 0.55, strokeLinejoin: 'round', paintOrder: 'stroke' } as const
const LAYERS: Record<string, SVGProps<SVGPathElement>> = {
  ink: { fill: INK, stroke: INK, strokeWidth: 0.5 * GRAIN, strokeLinejoin: 'round' },
  scale: {},
  plate: {},
  throat: {},
  blade: {},
  shine: { fill: '#c9ccd2' },
  lava: { ...LAVA_EDGE, strokeWidth: 2.2 * GRAIN },
  rim: { ...LAVA_EDGE, strokeWidth: 2.2 * GRAIN, fill: 'none' },
  horn: { fill: 'url(#dd-horn)', stroke: '#0a0b0d', strokeWidth: 0.9 * GRAIN, strokeLinejoin: 'round' },
  ridge: { fill: '#0b0c0f', fillRule: 'evenodd', opacity: 0.75 },
}
/** Ferida: o buraco, a rocha crua, a lava (que muda de cor), o miolo dela e o fio de luz. */
const GASH_PAINT: Record<(typeof GASH)[number], SVGProps<SVGPathElement>> = {
  lip: { fill: '#060609' },
  raw: { fill: '#451710' },
  core: {},
  heart: {},
  glint: { fill: '#b4bac6', opacity: 0.6 },
}
const Part = ({ part }: { part: Part }) => (
  <g transform={FINE}>
    {part in EDGES && <path data-r={`${part}.edge`} fill="none" stroke="#596070" strokeWidth={1.9 * GRAIN} strokeLinejoin="round" />}
    {modelOf().sheets.filter((s) => s.part === part).flatMap((s) => s.marks).map(({ key, layer }) => <path key={key} data-r={key} {...LAYERS[layer]} />)}
    {modelOf().details.filter((s) => s.part === part).map(({ key, line }) => <path key={key} data-r={key} {...(line && { fill: 'none', strokeWidth: line * GRAIN, strokeLinecap: 'round', strokeLinejoin: 'round' })} />)}
    {modelOf().cuts.filter((c) => c.part === part).map(({ i, layers }) => <g key={i} data-r={`cut.${i}`}>{layers.map(({ layer }) => <path key={layer} data-r={`cut.${i}.${layer}`} {...GASH_PAINT[layer]} />)}</g>)}
  </g>
)

// A borda prateada vai por baixo de todos os vãos: por cima, riscaria a emenda entre eles.
const RIM = { fill: 'none', stroke: '#6d7078', strokeWidth: 1.7 * GRAIN, strokeLinejoin: 'round' } as const
const { knuckle, ...inside } = MEMBRANE_PAINT
const WING_PAINT: Record<string, SVGProps<SVGPathElement>> = {
  skin: { fill: 'url(#dd-mem)' },
  shade: { fill: '#05060a' },
  ...inside,
  ink: { fill: INK },
  lava: {},
  shine: { fill: '#70737e' },
  knuckle,
  char: { fill: '#0a0a0d' },
  ember: {},
}
/** Camadas que o polegar da asa, uma peça só, não tem. */
const NO_THUMB = ['shade', 'lava', 'char', 'ember']
const slotsOf = (side: Side) => [...modelOf().wings[side].panels.keys(), 'crown']
const Wing = ({ side }: { side: Side }) => (
  <g transform={FINE}>
    {slotsOf(side).map((slot) => <path key={slot} data-r={`wing${side}.${slot}.rim`} {...RIM} />)}
    {slotsOf(side).map((slot) => (
      <g key={slot}>
        {/* O polegar da asa é uma peça só, sem sombra de vão nem lava. */}
        {Object.entries(WING_PAINT).filter(([layer]) => slot !== 'crown' || !NO_THUMB.includes(layer)).map(([layer, paint]) => <path key={layer} data-r={`wing${side}.${slot}.${layer}`} {...paint} {...(slot === 'crown' && layer === 'skin' ? { fill: '#363940' } : {})} />)}
      </g>
    ))}
  </g>
)
/** Pedaços que as feridas soltam, no chão: na frente do corpo ou, quando ele cai em cima deles, debaixo (demon/wounds.ts). */
const Rubble = ({ place }: { place: 'over' | 'under' }) => (
  <>
    {RUBBLE.map(({ i, horn }) => [`rubble.${place}.${i}`, horn] as const).map(([id, horn]) => (
      <g key={id} data-r={id}>
        <path data-r={`${id}.rock`} fill={horn ? 'url(#dd-horn)' : '#231c1d'} stroke="#07070a" strokeWidth={1} strokeLinejoin="round" />
        <path data-r={`${id}.face`} fill={horn ? '#c9ccd2' : '#6b5c59'} />
        <path data-r={`${id}.ember`} />
        {horn && <path data-r={`${id}.rings`} fill="none" stroke="#0a0b0d" strokeWidth={0.9} opacity={0.7} />}
      </g>
    ))}
  </>
)

const Neck = () => (
  <g>
    <path data-r="neck.ink" fill={INK} />
    <g data-r="neck.nape">
      <path data-r="neck.rim" fill="none" stroke="#596070" strokeWidth={1.9} strokeLinejoin="round" />
      {Array.from({ length: NECK_LEAVES }, (_, i) => <path key={i} data-r={`neck.leaf.${i}`} />)}
      {Array.from({ length: NECK_TILES }, (_, i) => (
        <g key={i}>
          <path data-r={`neck.tile.${i}`} fill={INK} />
          <path data-r={`neck.face.${i}`} />
        </g>
      ))}
      <path data-r="neck.vein" {...LAVA_EDGE} strokeWidth={2.2} />
    </g>
    <g data-r="neck.flames">
      {Array.from({ length: FLAME_COUNT }, (_, i) => (
        <g key={i}>
          <path data-r={`flame.${i}`} fill={INK} stroke="#4a505d" strokeWidth={0.9} />
          <path data-r={`flame.${i}.face`} />
          <path data-r={`flame.${i}.glint`} fill="none" stroke="#a4a8b2" strokeWidth={0.9} strokeLinecap="round" />
        </g>
      ))}
    </g>
  </g>
)

/** Boca (detail/mouth.ts), do fundo para a frente. */
function Mouth() {
  // O recorte muda a cada quadro: um id por instância, ou uma cópia pegaria a boca da outra.
  const clip = `${useScope()}dd-maw`
  return (
    <g>
      <clipPath id={clip}>
        <path data-r="maw.gap" transform={FINE} />
      </clipPath>
      <clipPath id={`${clip}-hole`}>
        <path data-r="maw.hole" transform={FINE} />
      </clipPath>
      <g clipPath={`url(#${clip}-hole)`}>
        <path data-r="maw.palate" fill="#4a1006" opacity={0.42} transform={FINE} />
        <path data-r="maw.gullet.0" opacity={0.55} transform={FINE} />
        <path data-r="maw.gullet.1" opacity={0.75} transform={FINE} />
      </g>
      <g clipPath={`url(#${clip})`}>
        <path data-r="maw.tongue" stroke="#1c0a08" strokeWidth={0.5} strokeLinejoin="round" />
        <path data-r="maw.groove" />
        <path data-r="maw.sheen" />
        <path data-r="maw.bone" stroke="#0d0f12" strokeWidth={0.45 * GRAIN} strokeLinejoin="round" transform={FINE} />
        <path data-r="maw.enamel" transform={FINE} />
        <path data-r="maw.drool" />
      </g>
      <path data-r="maw.gum" transform={FINE} />
      <path data-r="maw.nostril" transform={FINE} />
      <path data-r="maw.smoke" fill="#a3a8b3" />
    </g>
  )
}

function Eye() {
  // O recorte muda a cada quadro: um id por instância, ou uma cópia pegaria a pálpebra da outra.
  const clip = `${useScope()}dd-eye`
  return (
    <g>
      <clipPath id={clip}>
        <path data-r="eye.clip" />
      </clipPath>
      <circle data-r="eye.glow" r={6.5} fill="url(#dd-maw)" />
      <path data-r="eye.white" fill="#f7dcbd" stroke={INK} strokeWidth={1.1} strokeLinejoin="round" />
      <g clipPath={`url(#${clip})`}>
        <path data-r="eye.iris" fill="#ffd552" />
        <path data-r="eye.pupil" fill="#3b0a08" />
        <path data-r="eye.glint" fill="#fffbe6" />
        <path data-r="eye.lid" fill="none" stroke="#6e2a12" strokeWidth={0.7} />
      </g>
    </g>
  )
}

export function Body() {
  return (
    <g>
      <Rubble place="under" />
      <Wing side="R" />
      <Wing side="L" />
      <path data-r="tail.tube" fill={INK} />
      <path data-r="tail.crest" fill="#2c2f36" />
      <Part part="tailA" />
      <Part part="tailB" />
      <g transform={FINE}>{modelOf().seams.map(({ key, tone }) => <path key={key} data-r={key} {...LAYERS[tone]} />)}</g>
      <Part part="hornL" />
      {/* No desenho esse braço está colado ao corpo, preto sobre preto: o resto dele só sai de trás do peito quando o braço se abre. */}
      <Part part="bicepL" />
      <Part part="trunk" />
      <Part part="nape" />
      <path data-r="horn.root" fill={INK} />
      <Neck />
      <Part part="upperL" />
      <Part part="upperR" />
      <Part part="padL" />
      <Part part="padR" />
      <Part part="head" />
      <Mouth />
      <Eye />
      <Part part="hornR" />
      <g fill="url(#dd-silver)" stroke={INK} strokeWidth={0.7 * GRAIN} strokeLinejoin="round" transform={FINE}>
        {Array.from({ length: LOCKS }, (_, i) => <path key={i} data-r={`mane.${i}`} />)}
      </g>
      <circle data-r="fire.glow" r={26} fill="url(#dd-maw)" />
      {FIRE_LAYERS.map(({ fill, opacity }, i) => <path key={i} data-r={`fire.${i}`} fill={fill} opacity={opacity} />)}
      <path data-r="fire.drool" fill="#fd6a0a" />
      <Part part="foreL" />
      <Part part="spurL" />
      <Part part="foreR" />
      <Part part="spurR" />
      <Rubble place="over" />
      <path data-r="wound.drops" />
      <path data-r="wound.chips" fill="#ff9d3c" />
      <path data-r="trail.L" fill="url(#dd-slash)" />
      <path data-r="trail.R" fill="url(#dd-slash)" />
      <path data-r="fire.chips" fill="#ff8a2c" />
      {Array.from({ length: PUFFS }, (_, i) => <circle key={i} data-r={`cough.${i}`} r={26} fill="url(#dd-smokeBack)" />)}
      <path data-r="fire.stomp" fill="#ff8a2c" />
      <path data-r="fire.gust" fill="#ffa24a" opacity={0.85} />
    </g>
  )
}
