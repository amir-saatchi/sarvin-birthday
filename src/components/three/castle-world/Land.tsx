"use client";

import React, { useRef } from "react";
import { useFrame as useR3FFrame } from "@react-three/fiber";
import * as THREE from "three";
import { StaticMerge } from "./assets/StaticMerge";
import { playerWorldPos } from "./playerTracker";
import {
  CHRISTMAS_ISLAND,
  DINO_ISLAND,
  FROZEN_ISLAND,
  MELODY_ISLAND,
  CASTLE_DECK_HALF_W,
  CASTLE_DECK_NORTH_Z,
} from "./worldData";
import { landShift, warpToWorld, type LandId } from "./worldSpace";
import { LandActiveContext } from "./landFrame";

// Each land is drawn in its own group, moved out from the garden (see worldSpace.ts), with its own
// static merge. Only the land the unicorn is near does any work each frame:
// - within ANIMATE_R: everything runs as normal
// - further: its animations (frame callbacks from landFrame's useFrame) and matrix updates stop, and it is
//   still drawn, frozen, which can't be told apart at that distance
// - beyond DRAW_R (the land on the far side of the garden): not drawn either
// Distances are in metres on screen from the unicorn to the nearest edge of the land, with a margin
// so a land doesn't flicker on and off at the threshold.

// 55: from the middle of the garden (and the unicorn's start) the four lands round it, ~44-54 m away, still
// animate (Christmas Land, beyond Frozen Land, wakes up as she walks toward it)
const ANIMATE_R = 55;
const DRAW_R = 95;
const MARGIN = 5;
// A land that starts out of range (Christmas Land) still runs for its first drawn frames: its meshes get placed and
// merged before it may pause
const SETTLE_FRAMES = 240;
// While paused, its matrices are still brought up to date now and then, for anything that mounted meanwhile (a
// model that finished loading)
const CATCH_UP_EVERY = 90;

/** Layout rectangles of the lands (before they are moved out) */
const LAND_RECTS: Record<LandId, { minX: number; maxX: number; minZ: number; maxZ: number }> = {
  castle: { minX: -CASTLE_DECK_HALF_W, maxX: CASTLE_DECK_HALF_W, minZ: CASTLE_DECK_NORTH_Z, maxZ: -24.5 },
  frozen: FROZEN_ISLAND,
  dino: DINO_ISLAND,
  melody: MELODY_ISLAND,
  christmas: CHRISTMAS_ISLAND,
};

const skipMatrixUpdate = () => {};

export function Land({ id, children }: { id: LandId; children: React.ReactNode }) {
  const groupRef = useRef<THREE.Group>(null);
  const active = useRef(true);
  const drawn = useRef(true);
  const settle = useRef({ frames: 0, lastRender: -1, paused: 0 });
  const shift = landShift(id);

  useR3FFrame((state) => {
    const group = groupRef.current;
    // Position not known yet (first frames): keep everything running
    if (!group || Math.abs(playerWorldPos.x) > 1e5) return;
    // Frames only count once the world is being drawn (WorldWarmup holds the first ones back)
    const s = settle.current;
    const rendered = state.gl.info.render.frame;
    if (rendered !== s.lastRender) {
      s.lastRender = rendered;
      s.frames++;
    }
    const [px, pz] = warpToWorld(playerWorldPos.x, playerWorldPos.z);
    const r = LAND_RECTS[id];
    const dx = Math.max(r.minX + shift[0] - px, 0, px - (r.maxX + shift[0]));
    const dz = Math.max(r.minZ + shift[2] - pz, 0, pz - (r.maxZ + shift[2]));
    const dist = Math.hypot(dx, dz);

    const animate = s.frames <= SETTLE_FRAMES || dist < ANIMATE_R + (active.current ? MARGIN : 0);
    const draw = dist < DRAW_R + (drawn.current ? MARGIN : 0);
    if (animate !== active.current) {
      active.current = animate;
      if (animate) {
        // Back to three.js' own update, and catch up on anything that changed meanwhile
        delete (group as Partial<THREE.Group>).updateMatrixWorld;
        group.matrixWorldNeedsUpdate = true;
      } else {
        // Nothing inside moves while paused, so the whole subtree can skip its per-frame matrix work
        group.updateMatrixWorld = skipMatrixUpdate;
      }
    }
    if (!animate && draw && s.paused++ % CATCH_UP_EVERY === 0) {
      THREE.Object3D.prototype.updateMatrixWorld.call(group, true);
    }
    if (draw !== drawn.current) {
      drawn.current = draw;
      group.visible = draw;
    }
  });

  return (
    <LandActiveContext.Provider value={active}>
      {/* noMerge: the garden's merge around it leaves the land to its own */}
      <group ref={groupRef} position={shift} userData={{ noMerge: true }}>
        <StaticMerge activeRef={active}>{children}</StaticMerge>
      </group>
    </LandActiveContext.Provider>
  );
}
