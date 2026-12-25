"use client";

import React, { Suspense, useEffect, useMemo, useRef } from "react";
import { type ThreeEvent } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { useFrame } from "../landFrame";
import { bridgeSpan, landShift } from "../worldSpace";
import { ExtrudedStar3D } from "../../MagicalDecor3D";
import type { GiftSpot, Vec3 } from "../types";
import {
  CANDY_CANE_SPOTS,
  CHRISTMAS_BRIDGE_CENTER_X,
  CHRISTMAS_GIFT_SPOTS,
  CHRISTMAS_LAMP_SPOTS,
  CHRISTMAS_PINE_SPOTS,
  CHRISTMAS_PROP_SPOTS,
  CHRISTMAS_TRAIN_R,
  CHRISTMAS_TREE_GIFTS,
  CHRISTMAS_TREE_POS,
  SLEIGH_PAD,
} from "../worldData";
import { GiftBoxBatch3D } from "./BatchedProps";
import { defineProp, part, PropBatch, type PropPart, type PropPlacement } from "./PropBatch";
import { FenceRows3D, type FencePalette, type FenceRow } from "./FrozenLandAssets";
import { WinterPack3D, type WinterPineVariant } from "./FrozenFriendsAssets";
import {
  BouncyGifts3D,
  ElfWorkbench3D,
  GINGERBREAD_BULBS,
  GingerbreadFriends3D,
  GingerbreadHouse3D,
  ReindeerMeadow3D,
  Santa3D,
  SantaSleigh3D,
  SantaWorkshop3D,
  SnowGlobe3D,
  SnowmanCarolers3D,
  WORKSHOP_BULBS,
} from "./ChristmasFriendsAssets";

type GroundClick = (e: ThreeEvent<PointerEvent>) => void;

const { CylinderGeometry: Cyl, SphereGeometry: Sph, ConeGeometry: Cone, TorusGeometry: Torus } = THREE;

const RED = "#ef4444";
const WHITE = "#ffffff";
const GREEN = "#16a34a";
const GOLD = "#fbbf24";
const SNOW = "#f8fafc";
const LIGHT_COLORS = ["#ff4d4d", "#ffd54a", "#4ade80", "#60a5fa", "#f9a8d4"];

// ---------------------------------------------------------------------------------------------
// Batched candy props (one draw call per kind, see PropBatch.tsx)
// ---------------------------------------------------------------------------------------------

/** Red & white candy stripes stacked up a pole, starting at y0 */
function stripedShaft(r: number, height: number, stripes: number, y0 = 0): PropPart[] {
  const h = height / stripes;
  return Array.from({ length: stripes }, (_, i) =>
    part(new Cyl(r, r, h, 10), {
      pos: [0, y0 + h * (i + 0.5), 0],
      color: i % 2 === 0 ? RED : WHITE,
      roughness: 0.22,
      clearcoat: 0.8,
    })
  );
}

/** Giant candy cane: a 2.4 m striped stick whose hook curls over toward +x, standing in a little snow mound */
const CANDY_CANE = defineProp(() => {
  const hookR = 0.42;
  const tube = 0.13;
  return [
    part(new Sph(0.3, 12, 8), { pos: [0, 0.03, 0], scale: [1.25, 0.4, 1.25], color: SNOW, roughness: 0.6 }),
    ...stripedShaft(tube, 2.4, 8),
    ...Array.from({ length: 4 }, (_, i) =>
      part(new Torus(hookR, tube, 10, 8, Math.PI / 4), {
        pos: [hookR, 2.4, 0],
        rot: [0, 0, (i * Math.PI) / 4],
        color: i % 2 === 0 ? WHITE : RED,
        roughness: 0.22,
        clearcoat: 0.8,
      })
    ),
    part(new Sph(tube, 10, 8), { pos: [hookR * 2, 2.4, 0], color: RED, roughness: 0.22, clearcoat: 0.8 }),
  ];
});

/** Candy-striped lamp post with a warm lantern, a holly-green cap and a little wreath */
const CANDY_LAMP = defineProp(() => [
  part(new Cyl(0.2, 0.27, 0.22, 12), { pos: [0, 0.11, 0], color: WHITE, roughness: 0.4 }),
  ...stripedShaft(0.07, 1.9, 8, 0.22),
  part(new Cyl(0.2, 0.1, 0.12, 10), { pos: [0, 2.18, 0], color: GOLD, metalness: 0.5, roughness: 0.25 }),
  part(new Sph(0.25, 16, 14), {
    pos: [0, 2.46, 0],
    color: "#fef3c7",
    emissive: "#f59e0b",
    emissiveIntensity: 1.3,
    roughness: 0.2,
    clearcoat: 0.8,
    pulse: 0.07,
  }),
  part(new Cone(0.3, 0.26, 10), { pos: [0, 2.8, 0], color: GREEN, roughness: 0.5 }),
  part(new Sph(0.065, 8, 8), { pos: [0, 2.96, 0], color: RED, roughness: 0.3 }),
  part(new Torus(0.13, 0.045, 8, 14), { pos: [0, 1.5, 0.1], color: "#22c55e", roughness: 0.6 }),
  part(new Sph(0.04, 8, 8), { pos: [0, 1.38, 0.14], color: RED, roughness: 0.3 }),
]);

/** Bridge railing post: a short candy stick with a fairy light on top (the light takes the copy's tint) */
const CANDY_POST = defineProp(() => [
  ...stripedShaft(0.11, 0.9, 4),
  part(new Sph(0.17, 12, 10), { pos: [0, 1.02, 0], color: "tint", roughness: 0.25, glowTint: 1.3, pulse: 0.1 }),
]);

/** Shiny tree bauble with a gold cap (tinted per copy) */
const BAUBLE = defineProp(() => [
  part(new Sph(0.2, 14, 12), { color: "tint", roughness: 0.12, metalness: 0.25, clearcoat: 1 }),
  part(new Cyl(0.05, 0.05, 0.08, 8), { pos: [0, 0.21, 0], color: GOLD, metalness: 0.5, roughness: 0.25 }),
]);

/** Twinkling fairy light (tinted per copy; each copy pulses on its own beat) */
const FAIRY_BULB = defineProp(() => [
  part(new Sph(0.1, 10, 8), { color: "tint", roughness: 0.3, glowTint: 1.6, pulse: 0.24 }),
]);

// ---------------------------------------------------------------------------------------------
// Candy Cane Archway over the gate in Frozen Land's north fence
// ---------------------------------------------------------------------------------------------
export function CandyCaneArchway3D({ position, rotation = [0, 0, 0] }: { position: Vec3; rotation?: Vec3 }) {
  const crestRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (crestRef.current) crestRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.4) * 0.14;
  });

  const ARCH_SEGMENTS = 10;

  return (
    <group position={position} rotation={rotation}>
      {/* Left & right candy cane pillars (local x = ±2.65 -> clear 5.3 opening) */}
      {[-2.65, 2.65].map((px) => (
        <group key={`cane-pillar-${px}`} position={[px, 0, 0]}>
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.44, 0.54, 0.5, 14]} />
            <meshStandardMaterial color={SNOW} roughness={0.5} />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={`stripe-${i}`} position={[0, 0.7 + i * 0.4, 0]}>
              <cylinderGeometry args={[0.3, 0.3, 0.4, 14]} />
              <meshPhysicalMaterial color={i % 2 === 0 ? RED : WHITE} roughness={0.2} clearcoat={0.85} />
            </mesh>
          ))}
          {/* Gold collar & a glowing bauble on the outside */}
          <mesh position={[0, 2.95, 0]}>
            <cylinderGeometry args={[0.4, 0.34, 0.16, 14]} />
            <meshStandardMaterial color={GOLD} metalness={0.55} roughness={0.22} />
          </mesh>
          <mesh position={[px < 0 ? -0.42 : 0.42, 1.2, 0]}>
            <sphereGeometry args={[0.2, 14, 12]} />
            <meshPhysicalMaterial
              color={px < 0 ? "#22c55e" : "#fde047"}
              emissive={px < 0 ? "#22c55e" : "#f59e0b"}
              emissiveIntensity={0.5}
              roughness={0.15}
              clearcoat={1}
            />
          </mesh>
        </group>
      ))}

      {/* Candy-striped arch */}
      {Array.from({ length: ARCH_SEGMENTS }, (_, i) => (
        <mesh key={`arch-${i}`} position={[0, 3.03, 0]} rotation={[0, 0, (i * Math.PI) / ARCH_SEGMENTS]}>
          <torusGeometry args={[2.65, 0.28, 12, 6, Math.PI / ARCH_SEGMENTS]} />
          <meshPhysicalMaterial color={i % 2 === 0 ? WHITE : RED} roughness={0.2} clearcoat={0.85} />
        </mesh>
      ))}

      {/* Holly wreath with a gold star and a red bow at the peak */}
      <group ref={crestRef} position={[0, 6.2, 0]}>
        <mesh>
          <torusGeometry args={[0.58, 0.2, 12, 26]} />
          <meshStandardMaterial color="#22c55e" roughness={0.6} />
        </mesh>
        {[0.5, 1.6, 2.7, 3.8, 4.9, 6.0].map((a, i) => (
          <mesh key={`berry-${i}`} position={[Math.cos(a) * 0.58, Math.sin(a) * 0.58, 0.19]}>
            <sphereGeometry args={[0.075, 10, 8]} />
            <meshStandardMaterial color={RED} roughness={0.35} />
          </mesh>
        ))}
        <ExtrudedStar3D position={[0, 0, 0]} scale={1.05} emissiveIntensity={0.9} />
        {[-1, 1].map((side) => (
          <mesh key={`bow-${side}`} position={[side * 0.24, -0.66, 0.16]} rotation={[0, 0, (side * Math.PI) / 2]}>
            <coneGeometry args={[0.17, 0.36, 10]} />
            <meshPhysicalMaterial color={RED} roughness={0.3} clearcoat={0.6} />
          </mesh>
        ))}
        <mesh position={[0, -0.66, 0.16]}>
          <sphereGeometry args={[0.1, 10, 8]} />
          <meshPhysicalMaterial color={RED} roughness={0.3} clearcoat={0.6} />
        </mesh>
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------------------------
// Candy Cane Bridge: from the gate in Frozen Land's north fence out to Christmas Land (see worldSpace.ts).
// Frozen Land is drawn moved west, so the bridge is too.
// ---------------------------------------------------------------------------------------------
export function CandyCaneBridge3D({ onGroundClick }: { onGroundClick: GroundClick }) {
  const { mid, len, posts: postZs } = bridgeSpan("christmas");
  const x = CHRISTMAS_BRIDGE_CENTER_X + landShift("frozen")[0];

  const stripes = useMemo(() => {
    const count = Math.floor((len - 1) / 1.5);
    return Array.from({ length: count }, (_, i) => mid - ((count - 1) * 1.5) / 2 + i * 1.5);
  }, [mid, len]);
  const posts = useMemo(
    () =>
      [-2.52, 2.52].flatMap((dx, side) =>
        postZs.map(
          (z, i): PropPlacement => ({
            pos: [x + dx, 0, z],
            tint: LIGHT_COLORS[(i + side * 2) % LIGHT_COLORS.length],
          })
        )
      ),
    [postZs, x]
  );

  return (
    <group>
      {/* Clickable snowy bridge deck (top at y = 0) */}
      <mesh position={[x, -0.18, mid]} onPointerDown={onGroundClick} receiveShadow>
        <boxGeometry args={[5.4, 0.36, len]} />
        <meshPhysicalMaterial color="#fff7f7" roughness={0.3} clearcoat={0.5} />
      </mesh>
      {/* Red & green underside beams */}
      <mesh position={[x, -0.56, mid]}>
        <boxGeometry args={[4.9, 0.44, len - 0.1]} />
        <meshStandardMaterial color="#dc2626" roughness={0.5} />
      </mesh>
      <mesh position={[x, -0.38, mid]}>
        <boxGeometry args={[5.55, 0.14, len - 0.02]} />
        <meshStandardMaterial color={GREEN} roughness={0.45} />
      </mesh>

      {/* Red runner with white candy stripes across it */}
      <mesh position={[x, 0.02, mid]}>
        <boxGeometry args={[2.95, 0.01, len]} />
        <meshStandardMaterial color={GOLD} metalness={0.4} roughness={0.3} />
      </mesh>
      <mesh position={[x, 0.026, mid]} onPointerDown={onGroundClick}>
        <boxGeometry args={[2.6, 0.014, len]} />
        <meshPhysicalMaterial color={RED} roughness={0.3} clearcoat={0.6} />
      </mesh>
      {stripes.map((z, i) => (
        <mesh key={`stripe-${i}`} position={[x, 0.036, z]} rotation={[0, 0.5, 0]}>
          <boxGeometry args={[2.5, 0.008, 0.42]} />
          <meshPhysicalMaterial color={WHITE} roughness={0.3} clearcoat={0.6} />
        </mesh>
      ))}

      {/* Railings: red handrail, white mid rail and candy-stick posts with fairy lights */}
      {[-2.52, 2.52].map((dx) => (
        <group key={`cane-rail-${dx}`}>
          <mesh position={[x + dx, 0.72, mid]}>
            <boxGeometry args={[0.18, 0.12, len]} />
            <meshPhysicalMaterial color={RED} roughness={0.22} clearcoat={0.8} />
          </mesh>
          <mesh position={[x + dx, 0.38, mid]}>
            <boxGeometry args={[0.12, 0.1, len]} />
            <meshPhysicalMaterial color={WHITE} roughness={0.25} clearcoat={0.7} />
          </mesh>
        </group>
      ))}
      <PropBatch recipe={CANDY_POST} items={posts} />
    </group>
  );
}

// ---------------------------------------------------------------------------------------------
// The giant Christmas tree in the middle of the land, with a toy train running round it
// ---------------------------------------------------------------------------------------------
/** Tiers from the bottom up: [height of the tier's base, its radius there, how tall its cone is] */
const TREE_TIERS: [number, number, number][] = [
  [1.2, 3.3, 3.4],
  [3.2, 2.75, 3.0],
  [5.0, 2.2, 2.7],
  [6.6, 1.65, 2.4],
  [8.0, 1.1, 2.1],
];
const TREE_TOP_Y = 10.1;
const BAUBLE_COLORS = [RED, GOLD, "#38bdf8", "#f472b6", WHITE];

/** `count` points round the tree, `out` from the trunk at height `y` */
function ringRound(count: number, out: number, y: number, turn: number): Vec3[] {
  return Array.from({ length: count }, (_, k): Vec3 => {
    const a = turn + (k / count) * Math.PI * 2;
    return [CHRISTMAS_TREE_POS[0] + Math.cos(a) * out, y, CHRISTMAS_TREE_POS[2] + Math.sin(a) * out];
  });
}

// Baubles hang under each tier's rim; fairy lights sit in two rings on the part of each tier you can see
const TREE_BAUBLES: PropPlacement[] = TREE_TIERS.flatMap(([y, r], tier) =>
  ringRound(Math.round(r * 4), r * 0.96, y - 0.04, tier * 0.4).map((pos, k) => ({
    pos,
    scale: 1.1 - tier * 0.08,
    tint: BAUBLE_COLORS[(k + tier) % BAUBLE_COLORS.length],
  }))
);
const TREE_BULB_SPOTS: Vec3[] = TREE_TIERS.flatMap(([y, r, h], tier) =>
  [0.2, 0.44].flatMap((f, ring) =>
    ringRound(Math.round(r * (1 - f) * 5), r * (1 - f) + 0.07, y + h * f, tier * 0.7 + ring * 0.35)
  )
);
const ALL_BULBS: PropPlacement[] = [...TREE_BULB_SPOTS, ...WORKSHOP_BULBS, ...GINGERBREAD_BULBS].map((pos, i) => ({
  pos,
  tint: LIGHT_COLORS[i % LIGHT_COLORS.length],
}));

function GiantChristmasTree3D() {
  return (
    <group position={CHRISTMAS_TREE_POS}>
      <mesh position={[0, 0.65, 0]}>
        <cylinderGeometry args={[0.5, 0.62, 1.3, 14]} />
        <meshStandardMaterial color="#92400e" roughness={0.8} />
      </mesh>
      {TREE_TIERS.map(([y, r, h], i) => (
        <group key={`tier-${i}`}>
          <mesh position={[0, y + h / 2, 0]} castShadow>
            <coneGeometry args={[r, h, 22]} />
            <meshPhysicalMaterial color={i % 2 === 0 ? GREEN : "#22c55e"} roughness={0.45} clearcoat={0.3} />
          </mesh>
          {/* Gold garland hugging the tier */}
          <mesh position={[0, y + h * 0.32, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[r * 0.68 + 0.02, 0.06, 8, 36]} />
            <meshStandardMaterial color={GOLD} metalness={0.6} roughness={0.25} />
          </mesh>
        </group>
      ))}
      {/* A dusting of snow on the very top, under the star */}
      <mesh position={[0, TREE_TOP_Y - 0.42, 0]}>
        <coneGeometry args={[0.5, 0.9, 16]} />
        <meshStandardMaterial color={WHITE} roughness={0.45} />
      </mesh>
      <ExtrudedStar3D position={[0, TREE_TOP_Y + 0.62, 0]} scale={2.3} emissiveIntensity={1.1} spin />
    </group>
  );
}

const TRAIN_CARS = [0, 0.36, 0.66, 0.96];
const WAGON_COLORS = ["#22c55e", "#38bdf8", "#f472b6"];

function TrainWheels({ z }: { z: number }) {
  return (
    <>
      {[-0.27, 0.27].map((wx) => (
        <mesh key={`wheel-${wx}`} position={[wx, 0.13, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.13, 0.13, 0.06, 12]} />
          <meshStandardMaterial color={GOLD} metalness={0.5} roughness={0.3} />
        </mesh>
      ))}
    </>
  );
}

/** Little toy train chugging round the tree (its cars face along local +z) */
function ToyTrain3D() {
  const ref = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (ref.current) ref.current.rotation.y = state.clock.elapsedTime * 0.45;
  });

  return (
    <group ref={ref} position={CHRISTMAS_TREE_POS}>
      {TRAIN_CARS.map((a, i) => (
        <group
          key={`car-${i}`}
          position={[Math.cos(a) * CHRISTMAS_TRAIN_R, 0, Math.sin(a) * CHRISTMAS_TRAIN_R]}
          // Turning the train's group by +θ carries a car at angle a toward a - θ: it heads along (sin a, -cos a)
          rotation={[0, Math.atan2(Math.sin(a), -Math.cos(a)), 0]}
        >
          <mesh position={[0, 0.2, 0]}>
            <boxGeometry args={[0.5, 0.12, i === 0 ? 1.0 : 0.82]} />
            <meshStandardMaterial color="#1f2937" roughness={0.5} />
          </mesh>
          <TrainWheels z={0.28} />
          <TrainWheels z={-0.28} />
          {i === 0 ? (
            <>
              {/* Engine: red boiler, green cab with a gold roof, chimney & headlamp */}
              <mesh position={[0, 0.46, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.2, 0.2, 0.6, 14]} />
                <meshPhysicalMaterial color={RED} roughness={0.25} clearcoat={0.6} />
              </mesh>
              <mesh position={[0, 0.52, -0.3]}>
                <boxGeometry args={[0.46, 0.5, 0.34]} />
                <meshPhysicalMaterial color={GREEN} roughness={0.3} clearcoat={0.5} />
              </mesh>
              <mesh position={[0, 0.8, -0.3]}>
                <boxGeometry args={[0.56, 0.07, 0.44]} />
                <meshStandardMaterial color={GOLD} metalness={0.5} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.76, 0.3]}>
                <cylinderGeometry args={[0.09, 0.06, 0.24, 10]} />
                <meshStandardMaterial color="#1f2937" roughness={0.5} />
              </mesh>
              <mesh position={[0, 0.46, 0.48]}>
                <sphereGeometry args={[0.07, 10, 8]} />
                <meshStandardMaterial color="#fef08a" emissive="#fde047" emissiveIntensity={1.4} />
              </mesh>
            </>
          ) : (
            <>
              {/* Wagon full of toys */}
              <mesh position={[0, 0.39, 0]}>
                <boxGeometry args={[0.46, 0.26, 0.74]} />
                <meshPhysicalMaterial color={WAGON_COLORS[(i - 1) % 3]} roughness={0.3} clearcoat={0.5} />
              </mesh>
              <mesh position={[0, 0.6, 0.16]} rotation={[0, 0.5, 0]}>
                <boxGeometry args={[0.24, 0.24, 0.24]} />
                <meshPhysicalMaterial color={i % 2 === 0 ? RED : "#fde047"} roughness={0.25} clearcoat={0.5} />
              </mesh>
              <mesh position={[0, 0.62, -0.16]}>
                <sphereGeometry args={[0.13, 12, 10]} />
                <meshPhysicalMaterial color={i % 2 === 0 ? "#a78bfa" : RED} roughness={0.25} clearcoat={0.6} />
              </mesh>
            </>
          )}
        </group>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------------------------
// Falling snow over the whole land
// ---------------------------------------------------------------------------------------------
const SNOW_COUNT = 280;
const SNOW_TOP = 13;

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function FallingSnow3D() {
  const ref = useRef<THREE.Points>(null);

  const { geometry, flakes, texture } = useMemo(() => {
    const rand = mulberry32(24);
    const positions = new Float32Array(SNOW_COUNT * 3);
    const flakes = Array.from({ length: SNOW_COUNT }, (_, i) => {
      const x = -66.5 + rand() * 38;
      positions.set([x, rand() * SNOW_TOP, -61 + rand() * 38], i * 3);
      return { x, speed: 0.7 + rand() * 0.9, phase: rand() * Math.PI * 2 };
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    // Soft round flake
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 32;
    const ctx = canvas.getContext("2d")!;
    const glow = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, "rgba(255,255,255,1)");
    glow.addColorStop(0.5, "rgba(255,255,255,0.85)");
    glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 32, 32);
    return { geometry, flakes, texture: new THREE.CanvasTexture(canvas) };
  }, []);

  useEffect(
    () => () => {
      geometry.dispose();
      texture.dispose();
    },
    [geometry, texture]
  );

  useFrame((state, delta) => {
    const points = ref.current;
    if (!points) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const attr = points.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < SNOW_COUNT; i++) {
      const flake = flakes[i];
      let y = attr.getY(i) - flake.speed * dt;
      if (y < 0) y += SNOW_TOP;
      attr.setXY(i, flake.x + Math.sin(t * 0.7 + flake.phase) * 0.45, y);
    }
    attr.needsUpdate = true;
  });

  return (
    // The flakes drift all over the land, so skip the (stale) bounds check
    <points ref={ref} geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        map={texture}
        color={WHITE}
        size={0.26}
        sizeAttenuation
        transparent
        opacity={0.95}
        depthWrite={false}
      />
    </points>
  );
}

// ---------------------------------------------------------------------------------------------
// Floating 40 × 40 Christmas Land island (x ∈ [-67.5, -27.5], z ∈ [-62.0, -22.0], centred on [-47.5, 0, -42.0])
// ---------------------------------------------------------------------------------------------
const CANDY_FENCE: FencePalette = {
  railHi: RED,
  railLo: WHITE,
  railLoMetalness: 0,
  post: WHITE,
  cap: "#22c55e",
  capGlow: GREEN,
};
const CHRISTMAS_FENCE_ROWS: FenceRow[] = [
  { from: [-66.9, -22.6], to: [-50.3, -22.6] }, // south, west of the bridge gate
  { from: [-44.7, -22.6], to: [-28.1, -22.6] }, // south, east of the gate
  { from: [-66.9, -61.4], to: [-28.1, -61.4] }, // north
  { from: [-66.9, -61.4], to: [-66.9, -22.6] }, // west
  { from: [-28.1, -61.4], to: [-28.1, -22.6] }, // east
];
const CHRISTMAS_GIFTS: GiftSpot[] = [...CHRISTMAS_TREE_GIFTS, ...CHRISTMAS_GIFT_SPOTS];
const CANDY_CANES: PropPlacement[] = CANDY_CANE_SPOTS.map((c) => ({ pos: c.pos, scale: c.scale, rotY: c.rotY }));
const CANDY_LAMPS: PropPlacement[] = CHRISTMAS_LAMP_SPOTS.map((pos) => ({ pos }));
const christmasPineVariant = (idx: number): WinterPineVariant => (idx % 3 === 2 ? "tree_chr_small" : "tree_chr_big");

// Candy Cane Lane from the bridge to the tree, then on to the workshop door, the sleigh and the Gingerbread House
const LANE_TILES: [number, number][] = [
  ...[-24.4, -27.0, -29.6, -32.2, -34.8].map((z): [number, number] => [-47.5, z]),
  ...[-46.4, -48.8, -51.2].map((z): [number, number] => [-47.5, z]),
  ...[-42.2, -40.0].map((x): [number, number] => [x, -41.0]),
  ...[-52.8, -55.2].map((x): [number, number] => [x, -41.0]),
];

const CLOUD_PUFFS: [number, number, number, number][] = [
  [-66.5, -2.5, -60.5, 2.8],
  [-28.5, -2.5, -60.5, 2.6],
  [-66.5, -2.5, -23.5, 2.8],
  [-28.5, -2.5, -23.5, 2.6],
  [-47.5, -3.0, -61.8, 3.4],
  [-47.5, -3.0, -22.2, 3.4],
  [-37.0, -2.9, -61.4, 2.8],
  [-58.0, -2.9, -61.4, 2.8],
  [-37.0, -2.9, -22.6, 2.8],
  [-58.0, -2.9, -22.6, 2.8],
  [-28.4, -2.8, -35.0, 2.6],
  [-28.4, -2.8, -49.0, 2.6],
  [-66.8, -2.8, -35.0, 2.7],
  [-66.8, -2.8, -49.0, 2.7],
];

export function ChristmasLandPlatform3D({ onGroundClick }: { onGroundClick: GroundClick }) {
  const [tx, , tz] = CHRISTMAS_TREE_POS;

  return (
    <group>
      {/* === SNOWY TOP DECK (40 × 40, exact x ∈ [-67.5, -27.5], z ∈ [-62.0, -22.0], top at y = 0) === */}
      <mesh position={[-47.5, -0.25, -42.0]} onPointerDown={onGroundClick} receiveShadow>
        <boxGeometry args={[40, 0.5, 40]} />
        <meshPhysicalMaterial color={SNOW} roughness={0.45} clearcoat={0.25} />
      </mesh>
      {/* Chunky red & green floating cliff underside */}
      <mesh position={[-47.5, -1.55, -42.0]}>
        <boxGeometry args={[39.2, 2.1, 39.2]} />
        <meshStandardMaterial color="#dc2626" roughness={0.62} />
      </mesh>
      <mesh position={[-47.5, -3.05, -42.0]}>
        <boxGeometry args={[37.8, 0.9, 37.8]} />
        <meshStandardMaterial color="#15803d" roughness={0.72} />
      </mesh>
      {CLOUD_PUFFS.map(([cx, cy, cz, cr], idx) => (
        <mesh key={`xcloud-${idx}`} position={[cx, cy, cz]} scale={[1.35, 0.62, 1.25]}>
          <sphereGeometry args={[cr, 16, 16]} />
          <meshStandardMaterial color={idx % 2 === 0 ? WHITE : "#fee2e2"} roughness={0.55} />
        </mesh>
      ))}

      {/* Candy Cane Lane: red & green peppermint tiles */}
      {LANE_TILES.map(([lx, lz], idx) => (
        <mesh key={`lane-${idx}`} position={[lx, 0.02, lz]} onPointerDown={onGroundClick}>
          <cylinderGeometry args={[0.92, 0.98, 0.05, 20]} />
          <meshPhysicalMaterial color={idx % 2 === 0 ? "#f87171" : "#4ade80"} roughness={0.25} clearcoat={0.7} />
        </mesh>
      ))}

      {/* Red tree skirt with a white trim, and the toy train's track */}
      <mesh position={[tx, 0.012, tz]} onPointerDown={onGroundClick}>
        <cylinderGeometry args={[4.25, 4.25, 0.02, 40]} />
        <meshStandardMaterial color={WHITE} roughness={0.5} />
      </mesh>
      <mesh position={[tx, 0.022, tz]} onPointerDown={onGroundClick}>
        <cylinderGeometry args={[4.0, 4.0, 0.022, 40]} />
        <meshStandardMaterial color="#dc2626" roughness={0.55} />
      </mesh>
      {[-0.2, 0.2].map((dr) => (
        <mesh key={`rail-${dr}`} position={[tx, 0.05, tz]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[CHRISTMAS_TRAIN_R + dr, 0.03, 6, 48]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.3} />
        </mesh>
      ))}
      {/* Snowy landing strip under the sleigh's star pad */}
      <mesh position={[SLEIGH_PAD[0], 0.012, SLEIGH_PAD[2]]} onPointerDown={onGroundClick}>
        <cylinderGeometry args={[1.2, 1.2, 0.02, 24]} />
        <meshStandardMaterial color="#fecaca" roughness={0.5} />
      </mesh>

      <FenceRows3D rows={CHRISTMAS_FENCE_ROWS} palette={CANDY_FENCE} />

      {/* === THE GIANT TREE, ITS PRESENTS & THE TOY TRAIN === */}
      <GiantChristmasTree3D />
      <ToyTrain3D />
      <PropBatch recipe={BAUBLE} items={TREE_BAUBLES} />
      <PropBatch recipe={FAIRY_BULB} items={ALL_BULBS} />
      <GiftBoxBatch3D spots={CHRISTMAS_GIFTS} />

      {/* === SANTA'S WORKSHOP, SANTA & THE ELVES === */}
      <SantaWorkshop3D />
      <Santa3D />
      <ElfWorkbench3D />

      {/* === SLEIGH RIDE, GINGERBREAD HOUSE & THE CORNER SPOTS === */}
      <SantaSleigh3D onGroundClick={onGroundClick} />
      <GingerbreadHouse3D />
      <GingerbreadFriends3D />
      <SnowmanCarolers3D />
      <BouncyGifts3D onGroundClick={onGroundClick} />
      <SnowGlobe3D />
      <ReindeerMeadow3D />

      {/* === CANDY CANES, LAMPS, SNOWY CHRISTMAS TREES & WINTER PROPS === */}
      <PropBatch recipe={CANDY_CANE} items={CANDY_CANES} />
      <PropBatch recipe={CANDY_LAMP} items={CANDY_LAMPS} />
      <Suspense fallback={null}>
        <WinterPack3D pines={CHRISTMAS_PINE_SPOTS} pineVariant={christmasPineVariant} props={CHRISTMAS_PROP_SPOTS} />
      </Suspense>

      {/* === FALLING SNOW & GOLDEN TWINKLES ROUND THE TREE === */}
      <FallingSnow3D />
      <Sparkles count={50} position={[tx, 5.4, tz]} scale={[9, 10, 9]} size={5} speed={0.35} color="#fde68a" />
    </group>
  );
}
