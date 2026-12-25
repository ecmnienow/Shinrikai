import type { ReactNode, SVGProps } from 'react'
import { useScope } from '../../battle/art'
import { CROWN_COUNT, FINE_TONES, FINGER_COUNT, HAND_TONES, PLATE_COUNT } from './arm'
import { MEMBRANE_PAINT } from './detail/membrane'
import { FIRE_LAYERS, PUFFS } from './fire'
import { FAR, LOCKS, STRAND_COUNT } from './mane'
import { FLAME_COUNT } from './flames'
import { TRESS_COUNT } from './tresses'
import { NECK_LEAVES, NECK_TILES } from './neck'
import { EDGES, GASH, modelOf, SIDE, type Part } from './rig'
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
/** Placas que se cobrem, ou que passam sobre outras: o preto separa uma da outra. */
const OVERLAPPED = { stroke: INK, strokeWidth: 1.5 * GRAIN, strokeLinejoin: 'round' } as const
/** As placas da cauda levam a borda preta com elas: de lado, elas chegam à beirada do corpo. */
const BORDERED = { stroke: INK, strokeWidth: 5 * GRAIN, strokeLinejoin: 'round', paintOrder: 'stroke' } as const
const HAIR = { fill: 'url(#dd-silver)', stroke: INK, strokeWidth: 0.7 * GRAIN, strokeLinejoin: 'round', transform: FINE } as const
/** O fio de luz que separa preto de preto. */
const SKIRT = { fill: 'none', stroke: '#596070', strokeWidth: 1.9, strokeLinejoin: 'round' } as const
const Cuts = ({ part }: { part: Part }) => modelOf().cuts.filter((c) => c.part === part).map(({ i, layers }) => <g key={i} data-r={`cut.${i}`}>{layers.map(({ layer }) => <path key={layer} data-r={`cut.${i}.${layer}`} {...GASH_PAINT[layer]} />)}</g>)
/** only separa a tinta do resto: onde duas partes se encontram, o preto de uma não pode cobrir as placas da outra. */
const Part = ({ part, only }: { part: Part; only?: 'ink' | 'rest' }) => (
  <g transform={FINE}>
    {part in EDGES && <path data-r={`${part}.edge`} fill="none" stroke="#596070" strokeWidth={1.9 * GRAIN} strokeLinejoin="round" />}
    {modelOf().sheets.filter((s) => s.part === part).flatMap((s) => s.marks).filter(({ layer }) => !only || (layer === 'ink') === (only === 'ink')).map(({ key, layer }) => <path key={key} data-r={key} {...LAYERS[layer]} {...((part === 'backR' || part === 'gullet') && OVERLAPPED)} {...((part === 'rump' || part === 'hem') && BORDERED)} />)}
    {only !== 'ink' && modelOf().details.filter((s) => s.part === part).map(({ key, line }) => <path key={key} data-r={key} {...(line && { fill: 'none', strokeWidth: line * GRAIN, strokeLinecap: 'round', strokeLinejoin: 'round' })} />)}
    {only !== 'ink' && part !== 'foreR' && <Cuts part={part} />}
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
        <g key={i} data-r={`flame.${i}.lock`}>
          <path data-r={`flame.${i}`} fill={INK} stroke="#4a505d" strokeWidth={0.9} />
          <path data-r={`flame.${i}.face`} />
          <path data-r={`flame.${i}.glint`} fill="none" stroke="#a4a8b2" strokeWidth={0.9} strokeLinecap="round" />
        </g>
      ))}
    </g>
  </g>
)

/** Antebraço e mão de cá em volume, enquanto trocam de rumo na virada (arm.ts). */
const Sleeve = () => (
  <>
    <path data-r="solid.palm" {...SKIRT} />
    <path data-r="solid.under" {...SKIRT} />
    <path data-r="solid.ink" fill={INK} />
    <g transform={FINE}>
      {Array.from({ length: PLATE_COUNT }, (_, i) => <path key={i} data-r={`solid.plate.${i}`} />)}
      {Array.from({ length: CROWN_COUNT }, (_, i) => <path key={i} data-r={`solid.crown.${i}`} stroke={INK} strokeWidth={1.6 * GRAIN} strokeLinejoin="round" />)}
      <path data-r="solid.vein" {...LAYERS.lava} />
      {FINE_TONES.map((tone) => <path key={tone} data-r={`solid.fine.${tone}`} />)}
    </g>
  </>
)
/** O fio de luz vai por baixo de todos os dedos: em volta de cada um, ele riscaria os vizinhos. */
const Fist = () => (
  <>
    {Array.from({ length: FINGER_COUNT }, (_, i) => (
      <g key={i}>
        <path data-r={`solid.${i}.rim`} {...SKIRT} opacity={0.75} />
        <path data-r={`hand.${i}.rim`} {...SKIRT} strokeWidth={1.9 * GRAIN} transform={FINE} />
      </g>
    ))}
    {Array.from({ length: FINGER_COUNT }, (_, i) => (
      <g key={i}>
        <path data-r={`solid.${i}.ink`} fill={INK} />
        <path data-r={`hand.${i}.ink`} fill={INK} transform={FINE} />
        <path data-r={`solid.${i}.joint`} />
        <path data-r={`solid.${i}.core`} />
        <path data-r={`solid.${i}.glint`} fill="#d3d6dc" opacity={0.85} />
        <g transform={FINE}>
          {HAND_TONES.map((tone) => <path key={tone} data-r={`hand.${i}.${tone}`} />)}
        </g>
      </g>
    ))}
  </>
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

const Group = ({ name, children }: { name: string; children: ReactNode }) => <g data-r={`g.${name}`}>{children}</g>
export function Body() {
  return (
    <g>
      <Group name="under"><Rubble place="under" /></Group>
      <Group name="wingR"><Group name="webR"><Wing side="R" /></Group></Group>
      <Group name="wingL"><Group name="webL"><Wing side="L" /></Group></Group>
      <Group name="tail">
        <path data-r="tail.tube" fill={INK} />
        <path data-r="tail.crest" fill="#2c2f36" />
        <Part part="tailA" />
        <Part part="tailB" />
        <g transform={FINE}>{modelOf().seams.map(({ key, tone }) => <path key={key} data-r={key} {...LAYERS[tone]} />)}</g>
      </Group>
      <Group name="hornL"><Part part="hornL" /></Group>
      <Group name="bicepL"><Part part="bicepL" /></Group>
      <Group name="body">
        <path data-r="neck.front" fill={INK} />
        <path data-r="torso.tube" fill={INK} />
        <Part part="torso" only="ink" />
        {/* As placas do ventre passam da bacia para a cauda, por cima do preto do tronco e por trás da coxa. */}
        <Part part="hem" />
        <Part part="rump" />
        <Part part="legs" only="ink" />
        <g transform={FINE}>{SIDE.map(({ key, tone }) => <path key={key} data-r={key} {...LAYERS[tone]} />)}</g>
        <Part part="halves" />
        <Part part="torso" only="rest" />
        <Part part="legs" only="rest" />
        <Group name="chipsL"><Part part="chipsL" /></Group>
        <Part part="chipsR" />
      </Group>
      <Group name="nape">
        <Part part="nape" />
        <path data-r="horn.root" fill={INK} />
        <Neck />
        <g data-r="tresses" transform={FINE} stroke={INK} strokeLinejoin="round">
          {Array.from({ length: TRESS_COUNT }, (_, i) => <g key={i}><path data-r={`tress.${i}.back`} fill={INK} strokeWidth={2.6 * GRAIN} /><path data-r={`tress.${i}`} fill="url(#dd-silver)" strokeWidth={0.7 * GRAIN} /></g>)}
        </g>
      </Group>
      <Group name="capL"><Part part="upperL" /><Part part="padL" /></Group>
      <Group name="capR"><Part part="upperR" /><Part part="padR" /></Group>
      <Group name="head">
        <Part part="head" />
        <Part part="stub" />
        {/* As mechas do ombro de lá passam por trás da garganta, mas por cima do pé dela. */}
        <g {...HAIR}>{FAR.map((i) => <path key={i} data-r={`mane.${i}`} />)}</g>
        <Part part="bib" />
        <Group name="gullet"><Part part="gullet" /></Group>
        <Part part="gorge" />
        <Mouth />
        <Eye />
        <Part part="hornR" />
        <g {...HAIR} data-r="strands">
          {Array.from({ length: STRAND_COUNT }, (_, i) => <g key={i}><path data-r={`strand.${i}.back`} fill={INK} strokeWidth={2.6 * GRAIN} /><path data-r={`strand.${i}`} /></g>)}
        </g>
        <g {...HAIR}>
          {Array.from({ length: LOCKS }, (_, i) => i).filter((i) => !FAR.includes(i)).map((i) => <path key={i} data-r={`mane.${i}`} />)}
        </g>
        <circle data-r="fire.glow" r={26} fill="url(#dd-maw)" />
        {FIRE_LAYERS.map(({ fill, opacity }, i) => <path key={i} data-r={`fire.${i}`} fill={fill} opacity={opacity} />)}
        <path data-r="fire.drool" fill="#fd6a0a" />
      </Group>
      <Group name="handL"><Part part="foreL" /><Part part="spurL" /></Group>
      <Group name="handR">
        <Group name="sleeve"><Sleeve /></Group>
        <Group name="armR">
          <Group name="foreR"><Part part="foreR" /></Group>
          <Group name="spurR"><Part part="spurR" /></Group>
        </Group>
        <Group name="elbowR"><Part part="elbowR" /></Group>
        <Group name="cutsR"><g transform={FINE}><Cuts part="foreR" /></g></Group>
        <Group name="fist"><Fist /></Group>
        <Group name="backR"><Part part="backR" /></Group>
      </Group>
      <Group name="over">
        <Rubble place="over" />
        <path data-r="wound.drops" />
        <path data-r="wound.chips" fill="#ff9d3c" />
        <path data-r="trail.L" fill="url(#dd-slash)" />
        <path data-r="trail.R" fill="url(#dd-slash)" />
        <path data-r="fire.chips" fill="#ff8a2c" />
        {Array.from({ length: PUFFS }, (_, i) => <circle key={i} data-r={`cough.${i}`} r={26} fill="url(#dd-smokeBack)" />)}
        <path data-r="fire.stomp" fill="#ff8a2c" />
        <path data-r="fire.gust" fill="#ffa24a" opacity={0.85} />
      </Group>
    </g>
  )
}
