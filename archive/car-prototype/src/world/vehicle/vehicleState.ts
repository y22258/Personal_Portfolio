import { Vector3 } from 'three'

/**
 * Per-frame vehicle telemetry, written by <Vehicle /> and read by the camera,
 * lights, zone detection and minimap. A plain mutable object on purpose:
 * it changes 60×/s and must not trigger React renders.
 */
export const vehicleState = {
  position: new Vector3(0, 0, 6),
  /** Unit vector the car is facing, on the XZ plane. */
  heading: new Vector3(0, 0, -1),
  /** Signed forward speed in m/s. */
  speed: 0,
  /** -1 (right) … 1 (left) */
  steer: 0,
}
