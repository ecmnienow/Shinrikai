/** As camadas do dragão de Gales, de trás para a frente. Cada uma é uma figura inteira (pieces.bin), presa ao esqueleto por uma malha. */
export type Layer = 'wingF' | 'thighF' | 'legF' | 'armF' | 'wingM' | 'body' | 'nape' | 'mouth' | 'jaw' | 'hinge' | 'skull' | 'legN' | 'thighN' | 'wingN' | 'armN' | 'shoulderN'

/**
 * tone: cor que multiplica (o que está longe recua para a cor do ar). cast: sombra que a camada faz em quem está por baixo, força e
 * deslocamento. melt: de um y a outro, a borda se desfaz no corpo num raio, em vez de fechar num fio escuro.
 */
interface Look { tone?: [number, number, number]; cast?: [alpha: number, x: number, y: number]; melt?: [from: number, to: number, radius: number] }
export const LOOKS: Partial<Record<Layer, Look>> = {
  wingF: { tone: [0.92, 0.86, 0.88] },
  thighF: { tone: [0.8, 0.74, 0.76] },
  legF: { cast: [0.4, 0, 4] },
  armF: { cast: [0.4, 0, 4] },
  body: { cast: [0.42, 0, 9] },
  nape: { cast: [0.7, -1, 5] },
  jaw: { cast: [0.4, 0, 3] },
  hinge: { cast: [0.6, 0, 3] },
  skull: { cast: [0.7, -2, 5] },
  thighN: { cast: [0.5, 1, 6], melt: [545, 610, 7] },
  wingN: { cast: [0.55, -3, 9] },
  armN: { cast: [0.5, 0, 5], melt: [575, 604, 6] },
  shoulderN: { cast: [0.5, 1, 6], melt: [545, 600, 5] },
}
