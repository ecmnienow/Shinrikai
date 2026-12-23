import type { Mark } from '../ink'
import type { Module } from '../kit'

export type Bone = Module
/** Módulo de osso: traz o contorno nas próprias marcas, e sem opens entra no desenho quando a junta começa a abrir (modules.ts). */
export const bone = (slot: string, marks: Mark[], more?: Partial<Module>): Bone => ({ slot, bare: true, marks, ...more })
