/// <reference types="vite/client" />

/** Linhas de código da criatura e do cenário, por chave de creatures.ts (scripts/code-lines.mjs). */
declare module 'virtual:creature-lines' {
  const lines: Record<string, { creature: number; scene: number }>
  export default lines
}

/** Linhas de código de cada lugar, por chave de places.ts (scripts/code-lines.mjs). */
declare module 'virtual:place-lines' {
  const lines: Record<string, number>
  export default lines
}
