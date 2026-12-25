import * as THREE from "three";
import { SLEIGH_EXIT, SLEIGH_PAD, SLEIGH_POS, SLEIGH_SEAT_Y, sleighLoopPose } from "./worldData";

// A ride in Santa's Sleigh (Christmas Land), as a function of time. The sleigh model follows the same clock
// (sleighRideClock), so the unicorn stays in her seat:
//   board - hop from the star pad into the parked sleigh
//   fly   - once round the giant Christmas tree (sleighLoopPose): a gentle take-off, fast over the far side,
//           and a gentle landing back on the parking spot
//   exit  - hop out over the pad and land beyond it
const T_BOARD = 0.8;
const T_FLY = 11;
const T_EXIT = 0.8;
export const SLEIGH_RIDE_DURATION = T_BOARD + T_FLY + T_EXIT;

/** R3F clock time the ride in progress started at, or -1 while the sleigh is parked */
export const sleighRideClock = { start: -1 };

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Fraction of the loop flown `elapsed` seconds into a ride (0 while boarding, 1 once landed). */
export function sleighLoopFraction(elapsed: number): number {
  const s = THREE.MathUtils.clamp((elapsed - T_BOARD) / T_FLY, 0, 1);
  // Speed runs from a quarter of the average (take-off, landing) up to 1.75× it (half-way round)
  return s - (0.75 * Math.sin(Math.PI * 2 * s)) / (Math.PI * 2);
}

/**
 * Writes the unicorn's position `elapsed` seconds into a sleigh ride into `out` and returns the yaw she faces.
 * The ride is over once elapsed >= SLEIGH_RIDE_DURATION.
 */
export function sleighRidePose(elapsed: number, out: THREE.Vector3): number {
  const [sx, , sz] = SLEIGH_POS;
  if (elapsed < T_BOARD) {
    const [px, , pz] = SLEIGH_PAD;
    const u = smooth(elapsed / T_BOARD);
    out.set(px + (sx - px) * u, SLEIGH_SEAT_Y * u + Math.sin(u * Math.PI) * 0.8, pz + (sz - pz) * u);
    return Math.atan2(sx - px, sz - pz);
  }
  if (elapsed < T_BOARD + T_FLY) {
    const { pos, yaw } = sleighLoopPose(sleighLoopFraction(elapsed));
    out.set(pos[0], pos[1] + SLEIGH_SEAT_Y, pos[2]);
    return yaw;
  }
  const [ex, , ez] = SLEIGH_EXIT;
  const u = smooth(Math.min(1, (elapsed - T_BOARD - T_FLY) / T_EXIT));
  out.set(sx + (ex - sx) * u, SLEIGH_SEAT_Y * (1 - u) + Math.sin(u * Math.PI) * 0.8, sz + (ez - sz) * u);
  return Math.atan2(ex - sx, ez - sz);
}
