"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Float, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { ExtrudedStar3D } from "../MagicalDecor3D";
import { HeartCoinBatch3D } from "./assets/BatchedProps";
import { playPopSound, playSparkleSound } from "@/lib/soundEffects";
import { t } from "@/config/translate";
import { TargetRing3D, UnicornPlayer3D } from "./assets";
import { CastleWorldTerrain } from "./CastleWorldTerrain";
import {
  clampToWalkableZones,
  getCrossZoneSteeringTarget,
  getSurfaceHeightAt,
  getWalkableFloorHeight,
  pushPointOutOfCircleObstacles,
  resolvePlayerCollisions,
  slideStepAroundCircles,
} from "./physics";
import {
  BOUNCE_MUSHROOMS,
  CASTLE_CAKE_POS,
  CASTLE_CAROUSEL_POS,
  CASTLE_CROWN_POS,
  CASTLE_ROSE_GARDEN_POS,
  CASTLE_SWAN_POND_POS,
  CAROLERS_POS,
  CAROLERS_R,
  CHRISTMAS_BOUNCE_GIFTS,
  CHRISTMAS_BRIDGE_CENTER_X,
  CHRISTMAS_TREE_POS,
  CHRISTMAS_TREE_R,
  DINO_BABY_PINK_POS,
  DINO_BIG_BLUE_POS,
  DINO_BOUNCE_EGGS,
  DINO_BRONTO_POS,
  DINO_SKELETON_POS,
  DINO_TRICERATOPS_POS,
  ELF_BENCH_POS,
  FROZEN_CARROT_PATCH_POS,
  FROZEN_CAVE,
  FROZEN_IGLOOS,
  FROZEN_OLAF_POS,
  FROZEN_PENGUIN_FAMILY_POS,
  FROZEN_SKATE_SPEED,
  FROZEN_SKATING_POND_POS,
  FROZEN_SKATING_POND_R,
  FROZEN_SLIDE_PAD,
  FROZEN_SLIDE_PAD_TRIGGER_R,
  FROZEN_SLIDE_POS,
  FROZEN_SNOW_DEN_POS,
  FROZEN_SNOWMAN_POS,
  FROZEN_WATERFALL_POOL_POS,
  GARDEN_BALLOON_POS,
  GARDEN_CARROT_PATCH_POS,
  GARDEN_HOPSCOTCH_POS,
  GARDEN_MUSHROOM_HOUSE_POS,
  GARDEN_SLIDE_POS,
  GARDEN_SWING_POS,
  GINGERBREAD_HOUSE_POS,
  GINGERBREAD_HOUSE_R,
  HEART_TRAIL,
  KUROMI_HOST_POS,
  KUROMI_MOON_SWING_POS,
  KUROMI_RINK_POS,
  KUROMI_RINK_R,
  KUROMI_STAR_PADS,
  MELODY_HOST_POS,
  MELODY_JELLY_PADS,
  MELODY_STRAWBERRY_GARDEN_POS,
  MELODY_STRAWBERRY_GARDEN_R,
  MELODY_TEACUPS_POS,
  MELODY_TEACUPS_R,
  MELODY_WHEEL_PAD,
  MELODY_WHEEL_PAD_TRIGGER_R,
  MELODY_WHEEL_POS,
  PLAYER_START_POS,
  REINDEER_MEADOW_POS,
  REINDEER_MEADOW_R,
  SANTA_POS,
  SLEIGH_PAD,
  SLEIGH_PAD_TRIGGER_R,
  SLEIGH_POS,
  SNOW_GLOBE_POS,
  SNOW_GLOBE_R,
  STAR_SPOTS,
} from "./worldData";
import { playerWorldPos } from "./playerTracker";
import { stepDrawn, toWorld, warpToLayout, warpToWorld } from "./worldSpace";
import { SLIDE_RIDE_DURATION, slideRidePose } from "./frozenSlideRide";
import { WHEEL_RIDE_DURATION, wheelGondolaToBoard, wheelRidePose } from "./melodyWheelRide";
import { SLEIGH_RIDE_DURATION, sleighRideClock, sleighRidePose } from "./sleighRide";

// true: the camera swings round behind the unicorn as she turns. false: fixed north-facing camera.
const CAMERA_FOLLOWS_FACING = true;

// Pickups as drawn (their data stays in layout coordinates, see worldSpace.ts)
const STAR_DRAW_POS = STAR_SPOTS.map(toWorld);
const HEART_DRAW_POS = HEART_TRAIL.map(toWorld);
const CASTLE_SPARKLES_POS = toWorld([0, 4.2, -48]);
// Everything she bounces off when she walks onto it
const BOUNCE_SPOTS = [
  ...BOUNCE_MUSHROOMS,
  ...DINO_BOUNCE_EGGS,
  ...MELODY_JELLY_PADS,
  ...KUROMI_STAR_PADS,
  ...CHRISTMAS_BOUNCE_GIFTS,
];
// Tall, wide things the chase camera would end up inside when she walks away from them: where they are drawn, and
// the radius the camera stays out of (at its own height)
const CAMERA_BLOCKERS: { x: number; z: number; r: number }[] = [
  { x: toWorld(CHRISTMAS_TREE_POS)[0], z: toWorld(CHRISTMAS_TREE_POS)[2], r: 3.4 },
];
// Christmas Land lies north of Frozen Land, west of the Royal Castle's island
const inChristmasLand = (x: number, z: number) => x < -27.0 && z < -23.0;

export type CastleWorldSceneProps = {
  collectedStars: boolean[];
  collectedHearts: boolean[];
  won: boolean;
  onCollectStar: (idx: number) => void;
  onCollectHeart: (idx: number) => void;
  onTriggerMessage: (msg: string) => void;
};

export function CastleWorldScene({
  collectedStars,
  collectedHearts,
  won,
  onCollectStar,
  onCollectHeart,
  onTriggerMessage,
}: CastleWorldSceneProps) {
  const camera = useThree((s) => s.camera);
  // CSS pixels of the canvas (not world units), so phones actually get the wider camera framing
  const canvasWidth = useThree((s) => s.size.width);
  const isNarrow = canvasWidth < 640;

  const playerGroupRef = useRef<THREE.Group>(null);
  const playerPosRef = useRef(new THREE.Vector3(...PLAYER_START_POS));
  const playerYawRef = useRef(Math.PI);
  // Yaw the chase camera looks along (starts behind the unicorn, facing the castle)
  const camYawRef = useRef(Math.PI);
  const camTargetRef = useRef(new THREE.Vector3());
  const targetPosRef = useRef<THREE.Vector3 | null>(null);
  const jumpVelRef = useRef(0);
  const keysRef = useRef<Record<string, boolean>>({});
  const lastBounceRef = useRef(0);
  const lastFriendMsgRef = useRef<Record<string, number>>({});
  const activeGreetingZoneRef = useRef<string | null>(null);  const inFrozenLandRef = useRef(false);
  const inDinoLandRef = useRef(false);
  const inMelodyLandRef = useRef(false);
  const inCastleRef = useRef(false);
  const inChristmasLandRef = useRef(false);
  const blockedTimerRef = useRef(0);
  // Ice Slide ride: start time (performance.now ms) while riding, and when the lift pad works again
  const rideStartRef = useRef<number | null>(null);
  const rideCooldownUntilRef = useRef(0);
  // Ferris Wheel ride (My Melody Land): clock time it started and the gondola she rides, and when the pad works again
  const wheelRideRef = useRef<{ start: number; gondola: number } | null>(null);
  const wheelCooldownUntilRef = useRef(0);
  // Santa's Sleigh ride (Christmas Land): clock time it started (the sleigh follows sleighRideClock), and when the
  // pad works again
  const sleighRideRef = useRef<number | null>(null);
  const sleighCooldownUntilRef = useRef(0);

  // The sleigh is parked whenever the scene (re)starts
  useEffect(() => {
    sleighRideClock.start = -1;
    return () => {
      sleighRideClock.start = -1;
    };
  }, []);

  useEffect(() => {
    const keys = keysRef.current;
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      return (
        target.isContentEditable ||
        ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(target.tagName)
      );
    };
    // Match physical keys (e.code) so WASD also works on the Persian keyboard layout
    const down = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
      keys[e.code] = true;
    };
    const up = (e: KeyboardEvent) => {
      // Always release, even if focus moved to a button meanwhile, so keys never stick
      keys[e.code] = false;
    };
    const releaseAll = () => {
      for (const k of Object.keys(keys)) keys[k] = false;
    };
    const onVisibility = () => {
      if (document.hidden) releaseAll();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", releaseAll);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", releaseAll);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // Stable identity (refs and module imports only) so the memoized terrain isn't redrawn on every pickup
  const handleGroundClick = useCallback((e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    // A tap on the fountain/tree/tower lands inside its collision circle: move the target to the
    // obstacle's edge so the unicorn can actually arrive instead of circling it forever.
    // Twice: a tap past an obstacle at the island's edge can be pushed off the island, then clamped back onto it
    // The tap is where the ground is drawn: back to layout coordinates first
    const [lx, lz] = warpToLayout(e.point.x, e.point.z);
    let clamped = { x: lx, z: lz };
    for (let pass = 0; pass < 2; pass++) {
      const outside = pushPointOutOfCircleObstacles(clamped.x, clamped.z);
      clamped = clampToWalkableZones(outside.x, outside.z);
    }
    const surfaceY = getSurfaceHeightAt(clamped.x, clamped.z);
    targetPosRef.current = new THREE.Vector3(clamped.x, surfaceY, clamped.z);
    blockedTimerRef.current = 0;
    playPopSound(1.25);
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const pos = playerPosRef.current;
    playerWorldPos.copy(pos);
    const prevX = pos.x;
    const prevZ = pos.z;
    const now = performance.now();
    const rideStart = rideStartRef.current;
    const wheelRide = wheelRideRef.current;
    const sleighStart = sleighRideRef.current;
    const riding = rideStart !== null || wheelRide !== null || sleighStart !== null;
    // On the skating pond (and Kuromi's skate rink) she glides a little faster, without trotting
    const onIce =
      !riding &&
      pos.y < 0.2 &&
      (Math.hypot(pos.x - FROZEN_SKATING_POND_POS[0], pos.z - FROZEN_SKATING_POND_POS[2]) < FROZEN_SKATING_POND_R ||
        Math.hypot(pos.x - KUROMI_RINK_POS[0], pos.z - KUROMI_RINK_POS[2]) < KUROMI_RINK_R);
    const speed = 6.8 * (onIce ? FROZEN_SKATE_SPEED : 1);
    // Bridges are drawn much longer than they are in layout: steps are measured where she is drawn
    // (stepDrawn), so she keeps the same speed on screen everywhere
    const [fromX, fromZ] = warpToWorld(pos.x, pos.z);
    let moved = false;
    // Distance the tap-to-move steering asked for this frame (frame-rate independent blocked check)
    let expectedMove = 0;

    let kx = 0;
    let kz = 0;
    const keys = keysRef.current;
    if (keys["ArrowLeft"] || keys["KeyA"]) kx -= 1;
    if (keys["ArrowRight"] || keys["KeyD"]) kx += 1;
    if (keys["ArrowUp"] || keys["KeyW"]) kz -= 1;
    if (keys["ArrowDown"] || keys["KeyS"]) kz += 1;

    const currentFloorY = getWalkableFloorHeight(pos.x, pos.z, pos.y);
    const isGrounded = pos.y <= currentFloorY + 0.04 && jumpVelRef.current <= 0;

    // Optional keyboard Spacebar jump
    if (keys["Space"] && isGrounded && !riding) {
      jumpVelRef.current = 6.8;
      playPopSound(1.35);
    }

    if (wheelRide) {
      // Ferris Wheel ride: hop into a gondola, go once round with the wheel, hop out (follows the wheel's clock)
      const elapsed = state.clock.elapsedTime - wheelRide.start;
      const yaw = wheelRidePose(Math.min(elapsed, WHEEL_RIDE_DURATION), wheelRide.start, wheelRide.gondola, pos);
      const diff = Math.atan2(Math.sin(yaw - playerYawRef.current), Math.cos(yaw - playerYawRef.current));
      playerYawRef.current += diff * Math.min(1, dt * 8);
      moved = true;
      if (elapsed >= WHEEL_RIDE_DURATION) {
        wheelRideRef.current = null;
        wheelCooldownUntilRef.current = now + 1200;
        pos.y = 0;
        jumpVelRef.current = 0;
      }
    } else if (sleighStart !== null) {
      // Sleigh ride: hop in, fly once round the giant Christmas tree behind the reindeer, hop out
      const elapsed = state.clock.elapsedTime - sleighStart;
      const yaw = sleighRidePose(Math.min(elapsed, SLEIGH_RIDE_DURATION), pos);
      const diff = Math.atan2(Math.sin(yaw - playerYawRef.current), Math.cos(yaw - playerYawRef.current));
      playerYawRef.current += diff * Math.min(1, dt * 8);
      moved = true;
      if (elapsed >= SLEIGH_RIDE_DURATION) {
        sleighRideRef.current = null;
        sleighRideClock.start = -1;
        sleighCooldownUntilRef.current = now + 1200;
        pos.y = 0;
        jumpVelRef.current = 0;
      }
    } else if (rideStart !== null) {
      // Ice Slide ride: the path is scripted (lift, glide onto the tower, whoosh down the spiral, coast out)
      const elapsed = (now - rideStart) / 1000;
      const yaw = slideRidePose(Math.min(elapsed, SLIDE_RIDE_DURATION), pos);
      if (yaw !== null) {
        const diff = Math.atan2(Math.sin(yaw - playerYawRef.current), Math.cos(yaw - playerYawRef.current));
        playerYawRef.current += diff * Math.min(1, dt * 14);
      }
      moved = true;
      if (elapsed >= SLIDE_RIDE_DURATION) {
        rideStartRef.current = null;
        rideCooldownUntilRef.current = now + 1200;
        pos.y = 0;
        jumpVelRef.current = 0;
      }
    } else if (kx !== 0 || kz !== 0) {
      targetPosRef.current = null;
      blockedTimerRef.current = 0;
      const len = Math.hypot(kx, kz);
      // Keys are camera-relative: Up = away from the camera, Left/Right = screen left/right
      const cy = camYawRef.current;
      const fwdX = Math.sin(cy);
      const fwdZ = Math.cos(cy);
      const rightX = -Math.cos(cy);
      const rightZ = Math.sin(cy);
      const ix = kx / len;
      const iz = -kz / len;
      const vx = (fwdX * iz + rightX * ix) * speed * dt;
      const vz = (fwdZ * iz + rightZ * ix) * speed * dt;
      const [nx, nz] = stepDrawn(pos.x, pos.z, vx, vz);
      const clamped = clampToWalkableZones(nx, nz);
      pos.x = clamped.x;
      pos.z = clamped.z;
      const desiredYaw = Math.atan2(vx, vz);
      let diff = desiredYaw - playerYawRef.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      playerYawRef.current += diff * Math.min(1, dt * 10);
      moved = true;
    } else if (targetPosRef.current) {
      // Distances on screen (a layout metre on a bridge is drawn 18 m long)
      const [finalX, finalZ] = warpToWorld(targetPosRef.current.x, targetPosRef.current.z);
      const distToFinal = Math.hypot(finalX - fromX, finalZ - fromZ);
      if (distToFinal > 0.22) {
        const steer = getCrossZoneSteeringTarget(pos, targetPosRef.current);
        const [steerX, steerZ] = warpToWorld(steer.x, steer.z);
        const dx = steerX - fromX;
        const dz = steerZ - fromZ;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.01) {
          const step = Math.min(dist, speed * dt);
          const [nx, nz] = stepDrawn(pos.x, pos.z, (dx / dist) * step, (dz / dist) * step);
          // The same step in layout, where the blocked check below also measures
          expectedMove = Math.hypot(nx - pos.x, nz - pos.z);
          // Slide around circular obstacles (fountain, towers, trees…) instead of pushing into them
          const slid = slideStepAroundCircles(pos, nx - pos.x, nz - pos.z);
          pos.x += slid.dx;
          pos.z += slid.dz;
          const desiredYaw = Math.atan2(dx, dz);
          let diff = desiredYaw - playerYawRef.current;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          playerYawRef.current += diff * Math.min(1, dt * 10);
          moved = true;
        }
      } else {
        targetPosRef.current = null;
        blockedTimerRef.current = 0;
      }
    }

    const { hitTerraceWall, shouldAutoHopTerrace } = riding
      ? { hitTerraceWall: false, shouldAutoHopTerrace: false }
      : resolvePlayerCollisions(pos, targetPosRef.current, isGrounded);

    if (shouldAutoHopTerrace) {
      jumpVelRef.current = 6.9;
      playPopSound(1.35);
    }

    // If click-to-move is blocked against a solid obstacle, stop cleanly instead of trotting in place
    if (targetPosRef.current && moved && expectedMove > 0) {
      const actualMove = Math.hypot(pos.x - prevX, pos.z - prevZ);
      // Compare against the expected travel for this frame (speed * dt), not a fixed distance,
      // so the check behaves the same at 30, 60 or 120 Hz.
      if (actualMove < expectedMove * 0.2 && !hitTerraceWall && jumpVelRef.current <= 0) {
        blockedTimerRef.current += dt;
        if (blockedTimerRef.current > 0.16) {
          targetPosRef.current = null;
          blockedTimerRef.current = 0;
        }
      } else {
        blockedTimerRef.current = 0;
      }
    }

    // Vertical physics: smooth ramp ascent/descent, gravity, landing on raised terraces/upper castle
    const floorAfterMove = getWalkableFloorHeight(pos.x, pos.z, pos.y);
    if (riding) {
      // height comes from the ride
    } else if (jumpVelRef.current > 0 || pos.y > floorAfterMove + 0.18) {
      pos.y += jumpVelRef.current * dt;
      jumpVelRef.current -= 17 * dt;
      const landingFloor = getWalkableFloorHeight(pos.x, pos.z, pos.y);
      if (pos.y <= landingFloor) {
        pos.y = landingFloor;
        jumpVelRef.current = 0;
      }
    } else {
      pos.y = floorAfterMove;
      jumpVelRef.current = 0;
    }

    // Step on the glowing snowflake pad to ride the Ice Slide
    if (
      !riding &&
      rideStartRef.current === null &&
      now > rideCooldownUntilRef.current &&
      pos.y < 0.2 &&
      Math.hypot(pos.x - FROZEN_SLIDE_PAD[0], pos.z - FROZEN_SLIDE_PAD[2]) < FROZEN_SLIDE_PAD_TRIGGER_R
    ) {
      rideStartRef.current = now;
      targetPosRef.current = null;
      blockedTimerRef.current = 0;
      jumpVelRef.current = 0;
      playSparkleSound();
    }

    // Step on the glowing heart pad to ride My Melody's Ferris Wheel
    if (
      !riding &&
      wheelRideRef.current === null &&
      now > wheelCooldownUntilRef.current &&
      pos.y < 0.2 &&
      Math.hypot(pos.x - MELODY_WHEEL_PAD[0], pos.z - MELODY_WHEEL_PAD[2]) < MELODY_WHEEL_PAD_TRIGGER_R
    ) {
      const clock = state.clock.elapsedTime;
      wheelRideRef.current = { start: clock, gondola: wheelGondolaToBoard(clock) };
      targetPosRef.current = null;
      blockedTimerRef.current = 0;
      jumpVelRef.current = 0;
      playSparkleSound();
    }

    // Step on the glowing star pad to fly in Santa's Sleigh
    if (
      !riding &&
      sleighRideRef.current === null &&
      now > sleighCooldownUntilRef.current &&
      pos.y < 0.2 &&
      Math.hypot(pos.x - SLEIGH_PAD[0], pos.z - SLEIGH_PAD[2]) < SLEIGH_PAD_TRIGGER_R
    ) {
      sleighRideRef.current = state.clock.elapsedTime;
      sleighRideClock.start = state.clock.elapsedTime;
      targetPosRef.current = null;
      blockedTimerRef.current = 0;
      jumpVelRef.current = 0;
      playSparkleSound();
    }

    for (const [mx, , mz] of BOUNCE_SPOTS) {
      if (
        !riding &&
        Math.hypot(pos.x - mx, pos.z - mz) < 0.95 &&
        pos.y < 0.2 &&
        now - lastBounceRef.current > 650
      ) {
        jumpVelRef.current = 8.0;
        lastBounceRef.current = now;
        playSparkleSound();
      }
    }

    const onGroundNow = Math.abs(pos.y - floorAfterMove) < 0.04 && jumpVelRef.current === 0;
    // Where she is drawn: the lands and bridges are drawn further out than their layout
    const [drawX, drawZ] = warpToWorld(pos.x, pos.z);
    if (playerGroupRef.current) {
      const trotHop =
        moved && onGroundNow && !onIce && !riding
          ? Math.abs(Math.sin(state.clock.elapsedTime * 12)) * 0.22
          : 0;
      playerGroupRef.current.position.set(drawX, pos.y + trotHop + 0.16, drawZ);
      playerGroupRef.current.rotation.y = playerYawRef.current;
      // Skating: a gentle side-to-side sway as she glides
      playerGroupRef.current.rotation.z = onIce && moved ? Math.sin(state.clock.elapsedTime * 3.2) * 0.12 : 0;
    }

    const fDist = Math.hypot(pos.x - 0, pos.z - 3.6);

    // Pickups are measured where they are drawn (on a bridge a layout metre is drawn 18 m long)
    STAR_DRAW_POS.forEach(([sx, , sz], idx) => {
      if (!collectedStars[idx] && Math.hypot(drawX - sx, drawZ - sz) < 1.35) {
        onCollectStar(idx);
      }
    });

    HEART_DRAW_POS.forEach(([hx, hy, hz], idx) => {
      // While riding the slide, only hearts at her height count (the spiral passes over the same spot twice)
      if (
        !collectedHearts[idx] &&
        Math.hypot(drawX - hx, drawZ - hz) < 1.15 &&
        (!riding || Math.abs(pos.y + 0.72 - hy) < 1.3)
      ) {
        onCollectHeart(idx);
      }
    });

    const triggerOnEnter = (key: string, msg: string) => {
      if (activeGreetingZoneRef.current === key) return;
      activeGreetingZoneRef.current = key;
      if (!lastFriendMsgRef.current[key] || now - lastFriendMsgRef.current[key] > 5500) {
        lastFriendMsgRef.current[key] = now;
        playSparkleSound();
        onTriggerMessage(msg);
      }
    };

    const nearXZ = (p: readonly number[], r: number) =>
      Math.hypot(pos.x - p[0], pos.z - p[2]) < r;
    const snowmanDist = Math.hypot(
      pos.x - FROZEN_SNOWMAN_POS[0],
      pos.z - FROZEN_SNOWMAN_POS[2]
    );
    const olafDist = Math.hypot(
      pos.x - FROZEN_OLAF_POS[0],
      pos.z - FROZEN_OLAF_POS[2]
    );
    const brontoDist = Math.hypot(
      pos.x - DINO_BRONTO_POS[0],
      pos.z - DINO_BRONTO_POS[2]
    );
    const melodyHostDist = Math.hypot(
      pos.x - MELODY_HOST_POS[0],
      pos.z - MELODY_HOST_POS[2]
    );
    const kuromiHostDist = Math.hypot(
      pos.x - KUROMI_HOST_POS[0],
      pos.z - KUROMI_HOST_POS[2]
    );

    // One-time-on-entry Frozen Land welcome message (resets when returning east across the Ice Bridge)
    if (pos.x < -28.5 && !inFrozenLandRef.current) {
      inFrozenLandRef.current = true;
      triggerOnEnter("frozen", t.castleWorld.frozenLandMsg);
    } else if (pos.x > -24.5) {
      inFrozenLandRef.current = false;
    }

    // One-time-on-entry Dinosaur Land welcome message (resets when returning west across the Dino Log Bridge)
    if (pos.x > 28.5 && !inDinoLandRef.current) {
      inDinoLandRef.current = true;
      triggerOnEnter("dino", t.castleWorld.dinoLandMsg);
    } else if (pos.x < 24.5) {
      inDinoLandRef.current = false;
    }

    // One-time-on-entry Royal Castle welcome message (resets when returning south across the Royal Bridge)
    if (pos.z < -26.0 && pos.x > -27.0 && !inCastleRef.current) {
      inCastleRef.current = true;
      triggerOnEnter("castle", t.castleWorld.castleGateMsg);
    } else if (pos.z > -21.5) {
      inCastleRef.current = false;
    }

    // One-time-on-entry Christmas Land welcome message (resets when returning south across the Candy Cane Bridge)
    if (inChristmasLand(pos.x, pos.z) && !inChristmasLandRef.current) {
      inChristmasLandRef.current = true;
      triggerOnEnter("christmas", t.castleWorld.christmasLandMsg);
    } else if (pos.z > -20.5 || pos.x > -27.0) {
      inChristmasLandRef.current = false;
    }

    // One-time-on-entry My Melody & Kuromi Land welcome message (resets when returning north across the Pastel Ribbon Bridge)
    if (pos.z > 29.5 && !inMelodyLandRef.current) {
      inMelodyLandRef.current = true;
      triggerOnEnter("melodyLand", t.castleWorld.melodyLandMsg);
    } else if (pos.z < 24.5) {
      inMelodyLandRef.current = false;
    }

    if (melodyHostDist < 2.4) {
      triggerOnEnter("melodyHost", t.castleWorld.melodyHostMsg);
    } else if (kuromiHostDist < 2.4) {
      triggerOnEnter("kuromiHost", t.castleWorld.kuromiHostMsg);
    } else if (wheelRide !== null || nearXZ(MELODY_WHEEL_POS, 5.2)) {
      triggerOnEnter("melodyWheel", t.castleWorld.melodyWheelMsg);
    } else if (nearXZ(MELODY_STRAWBERRY_GARDEN_POS, MELODY_STRAWBERRY_GARDEN_R + 1.6)) {
      triggerOnEnter("strawberries", t.castleWorld.melodyStrawberryMsg);
    } else if (nearXZ(MELODY_TEACUPS_POS, MELODY_TEACUPS_R + 1.5)) {
      triggerOnEnter("teacups", t.castleWorld.melodyTeacupMsg);
    } else if (nearXZ(KUROMI_MOON_SWING_POS, 3.6)) {
      triggerOnEnter("moonSwing", t.castleWorld.kuromiMoonMsg);
    } else if (nearXZ(KUROMI_RINK_POS, KUROMI_RINK_R)) {
      triggerOnEnter("kuromiRink", t.castleWorld.kuromiSkateMsg);
    } else if (MELODY_JELLY_PADS.some((p) => nearXZ(p, 1.6))) {
      triggerOnEnter("jellyPads", t.castleWorld.melodyJellyMsg);
    } else if (KUROMI_STAR_PADS.some((p) => nearXZ(p, 1.6))) {
      triggerOnEnter("starPads", t.castleWorld.kuromiStarPadMsg);
    } else if (sleighStart !== null || nearXZ(SLEIGH_PAD, 2.6) || nearXZ(SLEIGH_POS, 3.0)) {
      triggerOnEnter("sleigh", t.castleWorld.sleighMsg);
    } else if (nearXZ(SANTA_POS, 2.8)) {
      triggerOnEnter("santa", t.castleWorld.santaMsg);
    } else if (nearXZ(ELF_BENCH_POS, 2.9)) {
      triggerOnEnter("elves", t.castleWorld.elvesMsg);
    } else if (nearXZ(CHRISTMAS_TREE_POS, CHRISTMAS_TREE_R + 2.0)) {
      triggerOnEnter("christmasTree", t.castleWorld.christmasTreeMsg);
    } else if (nearXZ(GINGERBREAD_HOUSE_POS, GINGERBREAD_HOUSE_R + 2.2)) {
      triggerOnEnter("gingerbread", t.castleWorld.gingerbreadMsg);
    } else if (nearXZ(CAROLERS_POS, CAROLERS_R + 1.8)) {
      triggerOnEnter("carolers", t.castleWorld.carolersMsg);
    } else if (CHRISTMAS_BOUNCE_GIFTS.some((p) => nearXZ(p, 1.8))) {
      triggerOnEnter("bouncyGifts", t.castleWorld.bouncyGiftsMsg);
    } else if (nearXZ(SNOW_GLOBE_POS, SNOW_GLOBE_R + 1.8)) {
      triggerOnEnter("snowGlobe", t.castleWorld.snowGlobeMsg);
    } else if (nearXZ(REINDEER_MEADOW_POS, REINDEER_MEADOW_R + 1.8)) {
      triggerOnEnter("reindeer", t.castleWorld.reindeerMsg);
    } else if (Math.abs(pos.x - CHRISTMAS_BRIDGE_CENTER_X) < 3.4 && pos.z < -16.6 && pos.z > -20.4) {
      // In front of the Candy Cane Archway, on Frozen Land's side
      triggerOnEnter("christmasGate", t.castleWorld.christmasGateMsg);
    } else if (brontoDist < 2.8) {
      triggerOnEnter("bronto", t.castleWorld.brontoMsg);
    } else if (nearXZ(DINO_TRICERATOPS_POS, 3.6)) {
      triggerOnEnter("triceratops", t.castleWorld.triceratopsMsg);
    } else if (nearXZ(DINO_BIG_BLUE_POS, 3.0)) {
      triggerOnEnter("bigBlue", t.castleWorld.bigBlueMsg);
    } else if (nearXZ(DINO_BABY_PINK_POS, 2.4)) {
      triggerOnEnter("babyPink", t.castleWorld.babyPinkMsg);
    } else if (nearXZ(DINO_SKELETON_POS, 3.8)) {
      triggerOnEnter("fossil", t.castleWorld.dinoFossilMsg);
    } else if (olafDist < 2.4) {
      triggerOnEnter("olaf", t.castleWorld.olafMsg);
    } else if (snowmanDist < 2.4) {
      triggerOnEnter("snowman", t.castleWorld.snowmanMsg);
    } else if (rideStart !== null || nearXZ(FROZEN_SLIDE_POS, 4.4)) {
      triggerOnEnter("iceSlide", t.castleWorld.iceSlideMsg);
    } else if (nearXZ(FROZEN_PENGUIN_FAMILY_POS, 2.8)) {
      triggerOnEnter("penguins", t.castleWorld.penguinMsg);
    } else if (FROZEN_IGLOOS.some((ig) => nearXZ(ig.pos, ig.r + 1.6))) {
      triggerOnEnter("igloo", t.castleWorld.iglooMsg);
    } else if (pos.x < FROZEN_CAVE.maxX + 0.4 && pos.z > FROZEN_CAVE.minZ && pos.z < FROZEN_CAVE.maxZ) {
      triggerOnEnter("iceCave", t.castleWorld.iceCaveMsg);
    } else if (nearXZ(FROZEN_WATERFALL_POOL_POS, 2.9)) {
      triggerOnEnter("waterfall", t.castleWorld.waterfallMsg);
    } else if (nearXZ(FROZEN_CARROT_PATCH_POS, 3.2)) {
      triggerOnEnter("bunnies", t.castleWorld.snowBunnyMsg);
    } else if (nearXZ(FROZEN_SNOW_DEN_POS, 4.0)) {
      triggerOnEnter("snowDen", t.castleWorld.snowDenMsg);
    } else if (onIce) {
      triggerOnEnter("skating", t.castleWorld.skatingMsg);
    } else if (nearXZ(CASTLE_CAKE_POS, 3.4)) {
      triggerOnEnter("cake", t.castleWorld.castleCakeMsg);
    } else if (nearXZ(CASTLE_CAROUSEL_POS, 4.2)) {
      triggerOnEnter("carousel", t.castleWorld.castleCarouselMsg);
    } else if (nearXZ(CASTLE_SWAN_POND_POS, 4.0)) {
      triggerOnEnter("swans", t.castleWorld.castleSwanPondMsg);
    } else if (nearXZ(CASTLE_CROWN_POS, 2.9)) {
      triggerOnEnter("crown", t.castleWorld.castleCrownMsg);
    } else if (nearXZ(CASTLE_ROSE_GARDEN_POS, 2.4)) {
      triggerOnEnter("roses", t.castleWorld.castleRoseGardenMsg);
    } else if (nearXZ(GARDEN_BALLOON_POS, 3.6)) {
      triggerOnEnter("balloons", t.castleWorld.gardenBalloonMsg);
    } else if (nearXZ(GARDEN_MUSHROOM_HOUSE_POS, 5.4)) {
      triggerOnEnter("mushroomHouse", t.castleWorld.gardenMushroomMsg);
    } else if (nearXZ(GARDEN_CARROT_PATCH_POS, 4.6)) {
      triggerOnEnter("bunnyMeadow", t.castleWorld.gardenBunnyMsg);
    } else if (nearXZ(GARDEN_SWING_POS, 3.6) || nearXZ(GARDEN_SLIDE_POS, 3.0)) {
      triggerOnEnter("playground", t.castleWorld.gardenPlaygroundMsg);
    } else if (Math.abs(pos.x - GARDEN_HOPSCOTCH_POS[0]) < 3.2 && Math.abs(pos.z - GARDEN_HOPSCOTCH_POS[2]) < 1.3) {
      triggerOnEnter("hopscotch", t.castleWorld.gardenHopscotchMsg);
    } else if (fDist < 2.6) {
      triggerOnEnter("fountain", t.castleWorld.fountainMsg);
    } else if (
      (activeGreetingZoneRef.current !== "frozen" || pos.x >= -28.5) &&
      (activeGreetingZoneRef.current !== "dino" || pos.x <= 28.5) &&
      (activeGreetingZoneRef.current !== "melodyLand" || pos.z <= 29.5) &&
      (activeGreetingZoneRef.current !== "castle" || pos.z >= -26.0) &&
      (activeGreetingZoneRef.current !== "christmas" || !inChristmasLand(pos.x, pos.z))
    ) {
      activeGreetingZoneRef.current = null;
    }

    // Smooth 3rd-person chase camera: sits behind the unicorn and slowly swings round to follow its facing.
    // It only follows while she's moving and not heading back toward the camera (|turn| < ~110°), so walking
    // toward the screen doesn't whip the camera 180° around.
    if (wheelRide) {
      // On the Ferris Wheel the camera swings round to the north, looking at the wheel face-on
      const turn = Math.atan2(Math.sin(0 - camYawRef.current), Math.cos(0 - camYawRef.current));
      camYawRef.current += turn * (1 - Math.exp(-3 * dt));
    } else if (sleighStart !== null) {
      // In the sleigh the camera stays behind it, swinging round the tree with it
      const turn = Math.atan2(
        Math.sin(playerYawRef.current - camYawRef.current),
        Math.cos(playerYawRef.current - camYawRef.current)
      );
      camYawRef.current += turn * (1 - Math.exp(-2.6 * dt));
    } else if (rideStart !== null) {
      // On the slide the camera swings round outside the spiral, looking in at her and the tower
      const rx = FROZEN_SLIDE_POS[0] - pos.x;
      const rz = FROZEN_SLIDE_POS[2] - pos.z;
      if (Math.hypot(rx, rz) > 0.9) {
        const want = Math.atan2(rx, rz);
        const turn = Math.atan2(Math.sin(want - camYawRef.current), Math.cos(want - camYawRef.current));
        camYawRef.current += turn * (1 - Math.exp(-8 * dt));
      }
    } else if (CAMERA_FOLLOWS_FACING && moved) {
      const turn = Math.atan2(
        Math.sin(playerYawRef.current - camYawRef.current),
        Math.cos(playerYawRef.current - camYawRef.current)
      );
      if (Math.abs(turn) < 1.9) camYawRef.current += turn * (1 - Math.exp(-2.2 * dt));
    }
    const camYaw = camYawRef.current;
    const fx = Math.sin(camYaw);
    const fz = Math.cos(camYaw);
    const camOffsetY = isNarrow ? 4.8 : 4.2;
    // Further back on the wheel, and in the sleigh so the reindeer stay in view
    let camBack = (isNarrow ? 6.8 : 5.8) * (wheelRide ? 1.6 : sleighStart !== null ? 1.75 : 1);
    // Like a spring arm: the camera stops short of a blocker behind her instead of going inside it
    for (const blocker of CAMERA_BLOCKERS) {
      const ox = drawX - blocker.x;
      const oz = drawZ - blocker.z;
      const along = -(ox * fx + oz * fz);
      const disc = along * along - (ox * ox + oz * oz - blocker.r * blocker.r);
      if (along < 0 && disc > 0) camBack = Math.min(camBack, Math.max(1.2, -along - Math.sqrt(disc)));
    }
    camTargetRef.current.set(drawX - fx * camBack, camOffsetY + pos.y * 0.9, drawZ - fz * camBack);
    camera.position.lerp(camTargetRef.current, Math.min(1, dt * (riding ? 10 : 4.5)));
    camera.lookAt(drawX + fx * 1.8, 0.8 + pos.y * 0.9, drawZ + fz * 1.8);
  });

  return (
    <>
      <ambientLight intensity={1.05} />
      <hemisphereLight args={["#f5d0fe", "#86efac", 0.72]} />
      <directionalLight position={[14, 22, 14]} intensity={1.25} color="#fff7ed" />

      <CastleWorldTerrain onGroundClick={handleGroundClick} />

      {/* 12 Collectible Magical Birthday Stars */}
      {STAR_SPOTS.map(
        (_, idx) =>
          !collectedStars[idx] && (
            <group key={`star-${idx}`} position={STAR_DRAW_POS[idx]}>
              <Float speed={2.6} rotationIntensity={0} floatIntensity={1} floatingRange={[-0.14, 0.14]}>
                <ExtrudedStar3D
                  position={[0, 0, 0]}
                  scale={1.38}
                  color="#fde047"
                  emissive="#f59e0b"
                  emissiveIntensity={0.68}
                  spin
                />
              </Float>
            </group>
          )
      )}

      {/* Collectible Heart Coin Trails */}
      <HeartCoinBatch3D spots={HEART_DRAW_POS} collected={collectedHearts} />

      {/* Glowing click-to-move destination ring */}
      <TargetRing3D targetRef={targetPosRef} />

      {/* Playable Winged Unicorn! */}
      <group
        ref={playerGroupRef}
        position={[PLAYER_START_POS[0], PLAYER_START_POS[1] + 0.16, PLAYER_START_POS[2]]}
      >
        <UnicornPlayer3D celebrating={won} />
      </group>

      {/* Over the whole garden island (53 × 51) */}
      <Sparkles count={150} position={[0, 0, 2]} scale={[52, 7, 50]} size={4.8} speed={0.4} color="#fef08a" />
      <Sparkles
        count={80}
        position={CASTLE_SPARKLES_POS}
        scale={[44, 8, 46]}
        size={4.8}
        speed={0.4}
        color="#fbcfe8"
      />
    </>
  );
}
