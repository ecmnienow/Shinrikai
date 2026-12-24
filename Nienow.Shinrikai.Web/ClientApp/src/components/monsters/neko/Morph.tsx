type Look = { fill?: string; stroke?: string; strokeWidth?: number; opacity?: number; strokeLinecap?: 'round' }

/** Caminho que troca de forma pelos quadros do SMIL (a cauda ondulando) ou fica no primeiro. */
export const Morph = ({ frames, dur, ...rest }: { frames: string[]; dur?: number } & Look) => (
  <path d={frames[0]} {...rest}>
    {dur && <animate attributeName="d" values={frames.join(';')} dur={`${dur}s`} repeatCount="indefinite" />}
  </path>
)
