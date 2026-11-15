/** Arcade handling. Tweak these to change how the car feels. */
export const VEHICLE = {
  maxSpeed: 18,
  maxReverse: 7,
  /** m/s² while holding throttle */
  accel: 20,
  /** m/s² when braking or pressing the opposite direction */
  brake: 34,
  /** m/s² of slow-down when no key is pressed */
  coastDrag: 6,
  /** rad/s at full lock and speed */
  turnRate: 2.4,
  /** How fast sideways sliding is cancelled (higher = grippier) */
  grip: 9,
  /** Respawn if the car falls below this height */
  resetY: -8,
  wheelRadius: 0.38,
}
