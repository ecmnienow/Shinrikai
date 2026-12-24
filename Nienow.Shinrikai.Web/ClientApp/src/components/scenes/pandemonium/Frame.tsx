import { RELICS } from './relics'
import { Rock } from './Rock'

/** A moldura do primeiro plano, na frente do dragão, só nos cantos de baixo. */
export const Frame = () => <g>{RELICS.map((relic, i) => <Rock key={i} of={relic} />)}</g>
