/** Mancha redonda que some para a borda: rubor, sombra ou luz da pele. */
export const Soft = ({ id, color, peak, mid = 0.45 }: { id: string; color: string; peak: number; mid?: number }) => (
  <radialGradient id={id}>
    <stop offset="0" stopColor={color} stopOpacity={peak} />
    <stop offset=".5" stopColor={color} stopOpacity={peak * mid} />
    <stop offset="1" stopColor={color} stopOpacity={0} />
  </radialGradient>
)
