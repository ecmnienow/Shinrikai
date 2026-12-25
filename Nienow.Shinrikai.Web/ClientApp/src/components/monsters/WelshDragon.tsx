import { useRef } from 'react'
import { stageOf } from '../battle/art'
import { HEIGHT, WIDTH } from '../scenes/emrys/land'
import type { DragonEvent } from './Dragon'
import { LOWEST } from './parts/sheet'
import { useStage, type Stage } from './parts/useStage'
import { degreeOf, LURE } from './welsh/damage'
import { castOf } from './welsh/load'
import { createPainter } from './welsh/paint'
import { resolution, sprites, warm } from './welsh/sprites'
import { createWorld, type Mark, type World } from './welsh/world'

const STAGE: Stage<World> = {
  width: WIDTH,
  lowest: LOWEST,
  resolution,
  baked: () => sprites().res,
  bake: (res) => warm(castOf(), res),
  open: createWorld,
  painter: (board) => createPainter(board, sprites()),
}
/** O que o mundo avisa à partitura (scores/welshDragon.ts) e de que ponto da cena cada aviso vem. */
const MARKS: Record<Mark, number> = { foreN: 1330, foreF: 1520, hindN: 920, hindF: 1190, breath: 1660, cry: 1660, flap: 800, tremor: 1230, vent: 900, white: 1400 }

/**
 * Dragão vermelho de Gales (Y Ddraig Goch): quadrúpede de três asas à vista que anda de lado por Dinas Emrys. Na isca dorme na lagoa
 * debaixo da torre de Vortigern; o primeiro golpe lhe abre o olho, o segundo faz a terra engolir a torre e ele sai da água. O aluno
 * é o dragão branco, que mergulha do céu a cada acerto e lhe abre feridas (welsh/damage.ts); na queda a água sobe e ele adormece. O corpo são 16
 * figuras presas por malha a um esqueleto em 3D (welsh/rig.ts), pintadas em WebGL. O svg por baixo dá o tamanho, o nome e o relógio.
 */
export function WelshDragon({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const svg = useRef<SVGSVGElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const s = stageOf(hp, max)
  useStage(svg, canvas, STAGE, { degree: degreeOf(hp, max), lure: hp / max > LURE, cornered: s === 3, dead: s === 4 }, event)
  return (
    <div className="goch-lair">
      <canvas ref={canvas} aria-hidden="true" />
      <svg ref={svg} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`Dragão vermelho de Gales com ${hp} de ${max} pontos de vida`}>
        {/* O Firefox só faz andar o relógio do svg, que move a cena, se houver nele uma animação SMIL. */}
        <rect width="0" height="0">
          <animate attributeName="x" values="0;1" dur="60s" repeatCount="indefinite" />
        </rect>
        {Object.entries(MARKS).map(([mark, x]) => <rect key={mark} data-sound={`goch-${mark}`} data-mark={mark} data-period="9999" x={x} y="700" width="1" height="1" fill="none" />)}
      </svg>
    </div>
  )
}
