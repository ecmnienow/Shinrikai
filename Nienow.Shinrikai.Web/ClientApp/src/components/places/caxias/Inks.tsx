import type { Ink } from './draw'

/** Os caminhos de uma parte, na ordem em que se cobrem. */
export const Inks = ({ of }: { of: Ink[] }) => <g strokeLinecap="round" strokeLinejoin="round">{of.map((ink, k) => <path key={k} {...ink} />)}</g>
