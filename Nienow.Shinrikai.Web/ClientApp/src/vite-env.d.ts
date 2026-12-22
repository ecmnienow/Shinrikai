/// <reference types="vite/client" />

/** Linhas de código da criatura e do cenário, por chave de creatures.ts (scripts/creature-lines.mjs). */
declare module 'virtual:creature-lines' {
  const lines: Record<string, { creature: number; scene: number }>
  export default lines
}
