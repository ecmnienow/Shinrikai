import type { Bone } from './bone'
import { LIMB_BONES } from './limbs'
import { SKULL } from './skull'
import { SPINE } from './spine'
import { TRUNK } from './trunk'
import { WING_BONES } from './wing'

/** Esqueleto inteiro, do fundo para a frente em cada junta. Fica de pé até o fim, menos o que perde pelo caminho: costelas, quilha, apófises e a cauda. */
export const BONES: Bone[] = [...LIMB_BONES.farHind, ...LIMB_BONES.far, ...TRUNK(SPINE.dorsal), ...LIMB_BONES.near, ...SPINE.neck, ...SPINE.sacral, ...SPINE.tail, ...LIMB_BONES.haunch, ...LIMB_BONES.claws, ...WING_BONES, ...SKULL]
