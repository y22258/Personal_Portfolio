/**
 * The prototype ran on three.js r128, where hex colours went to the GPU untouched and the
 * output was not gamma-encoded. Newer three.js converts colours to linear space and encodes
 * the output as sRGB, which shifts every colour and light. To keep the approved look we keep
 * the old pipeline: colour management off here, linear output on the renderer.
 *
 * Must be imported before any THREE.Color or material is created.
 */
import * as THREE from 'three'

THREE.ColorManagement.enabled = false

/** r155+ dropped the legacy light units; multiplying by π reproduces the old brightness. */
export const LEGACY_LIGHT = Math.PI
