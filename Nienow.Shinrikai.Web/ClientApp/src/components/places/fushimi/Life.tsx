import { blob, noise, type Pt } from '../../battle/art'
import { Cat, Sparrow } from './Animals'
import { Figure } from './Figure'
import { SNOW, SNOW_SHADE, type Season } from './layout'
import { Man, MAN_CAST } from './Man'
import { Miko, MIKO_CAST } from './Miko'
import { Far, Near } from './Visitors'
import { PARASOL_CAST, Woman, WOMAN_CAST } from './Woman'

/**
 * A vida do pátio: um casal que caminha para a escadaria, a miko que varre, o gato que mora no santuário, os pardais e,
 * fora do inverno, os visitantes.
 */

/** O que a miko junta com a vassoura: pétalas, folhas de bordo ou neve. */
const LITTER = [['#E8A8BC', '#F8D0DC', '#FFF0F4'], [], ['#9A2C1A', '#D8501E', '#F0A03A'], [SNOW_SHADE, '#E2EAF4', SNOW]]
const Heap = ({ s }: { s: Season }) => (
  <g>
    {LITTER[s].map((ink, k) => (
      <path key={ink} fill={ink} d={Array.from({ length: 46 }, (_, i) => {
        const [t, h] = [noise(i + k * 60 + 16000) * 2 - 1, noise(i + k * 60 + 16001)]
        return blob([t * 21, -h * (1 - t * t) * (9 + k * 1.5)], 3, 1.7, 16200 + i * 13 + k * 700, 0.7, h * 70)
      }).join('')} />
    ))}
  </g>
)

const SPARROWS: Pt[] = [[-6.2, 13.5], [-5.4, 14.6], [-4.4, 13.2], [-3.2, 12.6], [-7, 16]]
export function Life({ s }: { s: Season }) {
  return (
    <g>
      {s !== 3 && <Far s={s} />}
      <Figure at={[-3.6, 0, 29]} cast={MIKO_CAST}><Miko s={s} /></Figure>
      {s !== 1 && <Figure at={[-2.15, 0, 28.6]} shadow={26} tall={24}><Heap s={s} /></Figure>}
      <g className="fi-stroll">
        <Figure at={[-8.6, 0, 27]} cast={WOMAN_CAST + (s % 2 ? PARASOL_CAST : '')}><Woman s={s} /></Figure>
        <Figure at={[-7.1, 0, 27]} cast={MAN_CAST}><Man s={s} /></Figure>
      </g>
      {s !== 3 && <Near s={s} />}
      <Figure shadow={18} tall={22} at={[-1, 0, 17.5]}><Cat s={s} /></Figure>
      {SPARROWS.map(([x, z], k) => (
        <Figure key={k} shadow={9} tall={9} at={[x, 0, z]} className="fi-hop" style={{ animationDelay: `${-k * 0.9}s`, animationDuration: `${3.4 + k * 0.5}s` }}>
          <g transform={`scale(${(k % 2 ? -1 : 1) * 0.44} 0.44)`}><Sparrow s={s} /></g>
        </Figure>
      ))}
    </g>
  )
}
