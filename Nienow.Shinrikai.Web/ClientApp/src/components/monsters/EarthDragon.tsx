import { useRef } from 'react'
import { stageOf } from '../battle/art'
import { LOWEST, WIDTH } from '../scenes/cavern/sheet'
import type { DragonEvent } from './Dragon'
import { degreeOf, LURE } from './earth/damage'
import { castOf } from './earth/load'
import { createPainter } from './earth/paint'
import { resolution, sprites, warm } from './earth/sprites'
import { createWorld, type Mark, type World } from './earth/world'
import { useStage, type Stage } from './parts/useStage'

const STAGE: Stage<World> = {
  width: WIDTH,
  lowest: LOWEST,
  resolution,
  baked: () => sprites().res,
  bake: (res) => warm(castOf(), res),
  open: (announce) => createWorld(castOf().pieces, announce),
  painter: (board) => createPainter(board, castOf().pieces, sprites()),
}

/** O que o mundo avisa à partitura (scores/earthDragon.ts), o som de cada aviso e de que ponto da cena ele vem. */
const MARKS: Record<Mark, [sound: string, x: number]> = { foreN: ['terra-fore', 610], foreF: ['terra-fore', 700], hindN: ['terra-hind', 330], hindF: ['terra-hind', 300], breath: ['terra-breath', 960], growl: ['terra-growl', 960], bats: ['terra-bats', 600] }

/**
 * Dragão da terra (Jishin): quadrúpede de couraça de pedra e chifres vermelhos que anda de lado por uma caverna. Na isca dorme
 * enterrado, só com o dorso de fora; acorda no primeiro golpe e sai inteiro no segundo. Daí em diante cada ponto de vida lhe arranca
 * placas, chifre e gancho (earth/damage.ts) e derruba uma estalactite; na queda o teto desaba em volta dele. O corpo são 250 peças num esqueleto em 3D (earth/rig.ts), pintadas
 * num canvas: em svg, tantas peças grandes a cada quadro não chegam aos 60. O svg por baixo dá o tamanho, o nome e o relógio.
 */
export function EarthDragon({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const svg = useRef<SVGSVGElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const s = stageOf(hp, max)
  useStage(svg, canvas, STAGE, {
    degree: degreeOf(hp, max),
    lure: hp / max > LURE,
    cornered: s === 3,
    dead: s === 4,
  }, event)
  return (
    <div className="terra-lair">
      <canvas ref={canvas} aria-hidden="true" />
      <svg ref={svg} viewBox="0 0 1200 760" role="img" aria-label={`Dragão da terra com ${hp} de ${max} pontos de vida`}>
        {/* O Firefox só faz andar o relógio do svg, que move a cena, se houver nele uma animação SMIL. */}
        <rect width="0" height="0">
          <animate attributeName="x" values="0;1" dur="60s" repeatCount="indefinite" />
        </rect>
        {Object.entries(MARKS).map(([mark, [sound, x]]) => <rect key={mark} data-sound={sound} data-mark={mark} data-period="9999" x={x} y="660" width="1" height="1" fill="none" />)}
      </svg>
    </div>
  )
}
