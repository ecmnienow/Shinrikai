import { CLAWS } from './armor/claws'
import { HEAD } from './armor/head'
import { LIMBS } from './armor/limbs'
import { NECK } from './armor/neck'
import { TAIL } from './armor/tail'
import { TORSO } from './armor/torso'
import { WING } from './armor/wing'
import { BONES } from './bones'
import { SINEWS } from './bones/sinew'
import { CLAW_FALLS } from './frame'
import { pieceOf, type Module, type Piece } from './kit'
import { SYSTEMS } from './systems'
import { UNDER, WEBS } from './under'

const bySlot = (pieces: Piece[]) => pieces.reduce<Record<string, Piece[]>>((slots, piece) => {
  (slots[piece.slot] ??= []).push(piece)
  return slots
}, {})
const claws = CLAWS.map((claw): Module => ({ ...claw, from: CLAW_FALLS[claw.slot as keyof typeof CLAW_FALLS] }))
const ARMOR = [...HEAD, ...NECK, ...TORSO, ...LIMBS, ...claws, ...TAIL, ...WING]
/** Degrau em que a junta começa a abrir: quando cai a primeira lâmina da subarmadura ou, sem ela, a primeira chapa. */
const opening = (slot: string) => {
  const falls = [UNDER, ARMOR].map((list) => list.flatMap((m) => (m.slot === slot && m.from != null ? [m.from] : [])))
  return Math.min(...(falls[0].length ? falls[0] : falls[1]))
}
const hidden = (module: Module): Module => ({ ...module, opens: module.opens ?? opening(module.slot) })
const INNER = [...[...SYSTEMS, ...SINEWS, ...BONES].map(hidden), ...WEBS, ...UNDER].map(pieceOf)
const OUTER = ARMOR.map(pieceOf)
export const MODULES = [...INNER, ...OUTER]
/** Módulos por junta: por dentro, os sistemas, os ossos e a subarmadura; por fora, a armadura. */
export const PIECES = { inner: bySlot(INNER), outer: bySlot(OUTER) }
