import type { shine } from './sculpt'

type Lit = ReturnType<typeof shine>

/** Uma peça de sculpt.ts só com a luz fria, que não apaga. */
export const Rock = ({ of }: { of: Lit }) => <>{of.cool.map(({ d, fill }, i) => <path key={i} d={d} fill={fill} />)}</>

/** O calor da lava sobre várias peças, um traço por degrau; vai na parte viva, porque apaga com o lago. */
export const Heat = ({ of, dim = 0.12 }: { of: Lit[]; dim?: number }) => (
  <>{['#7a2c14', '#a33a14', '#c8501a', '#e8742a', '#ffab58'].map((fill, i) => <path key={fill} d={of.map((rock) => rock.warm[i]).join('')} fill={fill} opacity={dim + i * 0.06} />)}</>
)
