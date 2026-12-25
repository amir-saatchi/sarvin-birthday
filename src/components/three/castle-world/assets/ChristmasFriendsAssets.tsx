"use client";

import React, { useCallback, useRef } from "react";
import { type ThreeEvent } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { useFrame } from "../landFrame";
import { warpToWorld } from "../worldSpace";
import { useStarGeometry } from "../../MagicalDecor3D";
import type { Vec3 } from "../types";
import { playerWorldPos } from "../playerTracker";
import { sleighLoopFraction, sleighRideClock, SLEIGH_RIDE_DURATION } from "../sleighRide";
import {
  CAROLERS_POS,
  CHRISTMAS_BOUNCE_GIFTS,
  ELF_BENCH_POS,
  GINGERBREAD_FRIENDS,
  GINGERBREAD_HOUSE_POS,
  REINDEER_MEADOW_POS,
  SANTA_POS,
  SANTA_WORKSHOP_POS,
  SLEIGH_PAD,
  SLEIGH_POS,
  SNOW_GLOBE_POS,
  sleighLoopPose,
} from "../worldData";
import { LollipopBatch3D } from "./BatchedProps";
import { KawaiiSnowman3D } from "./FrozenLandAssets";

type GroundClick = (e: ThreeEvent<PointerEvent>) => void;

const RED = "#dc2626";
const GREEN = "#16a34a";
const GOLD = "#fbbf24";
const SNOW = "#ffffff";
const SKIN = "#fcd5b5";
const COOKIE = "#b9722d";
const WARM_GLOW = "#f59e0b";

function dampAngle(cur: number, target: number, lambda: number, dt: number) {
  const diff = Math.atan2(Math.sin(target - cur), Math.cos(target - cur));
  return cur + diff * (1 - Math.exp(-lambda * dt));
}

// ---------------------------------------------------------------------------------------------
// Santa, waving beside his sack of presents; he turns to watch the unicorn when she is close
// ---------------------------------------------------------------------------------------------
const SANTA_REST_YAW = -0.78;

export function Santa3D() {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const waveRef = useRef<THREE.Group>(null);
  const yawRef = useRef(SANTA_REST_YAW);
  const [x, , z] = SANTA_POS;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const dx = playerWorldPos.x - x;
    const dz = playerWorldPos.z - z;
    const target = Math.hypot(dx, dz) < 8 ? Math.atan2(dx, dz) : SANTA_REST_YAW;
    yawRef.current = dampAngle(yawRef.current, target, 4, dt);
    if (rootRef.current) rootRef.current.rotation.y = yawRef.current;
    // A jolly "ho ho ho" bounce
    if (bodyRef.current) bodyRef.current.position.y = Math.abs(Math.sin(t * 3.2)) * 0.05;
    if (waveRef.current) waveRef.current.rotation.z = 2.25 + Math.sin(t * 5.5) * 0.35;
  });

  return (
    <group position={SANTA_POS}>
      {/* Sack of presents beside him (it stays put while he turns) */}
      <group position={[0.75, 0, -0.35]}>
        <mesh position={[0, 0.46, 0]} scale={[1, 1.05, 1]}>
          <sphereGeometry args={[0.48, 18, 14]} />
          <meshStandardMaterial color="#b45309" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.2, 0.05, 8, 18]} />
          <meshStandardMaterial color={GOLD} roughness={0.4} />
        </mesh>
        <mesh position={[-0.1, 1.02, 0.04]} rotation={[0.2, 0.5, 0.2]}>
          <boxGeometry args={[0.3, 0.3, 0.3]} />
          <meshPhysicalMaterial color={GREEN} roughness={0.25} clearcoat={0.5} />
        </mesh>
        <mesh position={[0.16, 0.98, -0.06]} rotation={[-0.2, 0.2, -0.3]}>
          <boxGeometry args={[0.24, 0.24, 0.24]} />
          <meshPhysicalMaterial color="#38bdf8" roughness={0.25} clearcoat={0.5} />
        </mesh>
      </group>

      {/* Turns only when the player is near: merge his parts under this group from the start */}
      <group ref={rootRef} rotation={[0, SANTA_REST_YAW, 0]} userData={{ mergeAnchor: true }}>
        <group ref={bodyRef} userData={{ mergeAnchor: true }}>
          {/* Boots */}
          {[-0.2, 0.2].map((bx) => (
            <mesh key={`boot-${bx}`} position={[bx, 0.12, 0.08]} scale={[1, 0.7, 1.45]}>
              <sphereGeometry args={[0.17, 12, 10]} />
              <meshStandardMaterial color="#1f2937" roughness={0.35} />
            </mesh>
          ))}
          {/* Round red coat, white fur hem, black belt & gold buckle */}
          <mesh position={[0, 0.85, 0]} scale={[1, 1.05, 0.95]} castShadow>
            <sphereGeometry args={[0.62, 22, 18]} />
            <meshStandardMaterial color={RED} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.46, 0.11, 10, 26]} />
            <meshStandardMaterial color={SNOW} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.85, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.95, 1]}>
            <torusGeometry args={[0.6, 0.065, 8, 28]} />
            <meshStandardMaterial color="#111827" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.85, 0.6]}>
            <boxGeometry args={[0.22, 0.17, 0.06]} />
            <meshStandardMaterial color={GOLD} metalness={0.5} roughness={0.25} />
          </mesh>
          <mesh position={[0, 1.32, 0]}>
            <sphereGeometry args={[0.45, 20, 16]} />
            <meshStandardMaterial color={RED} roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.57, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.31, 0.1, 10, 22]} />
            <meshStandardMaterial color={SNOW} roughness={0.7} />
          </mesh>

          {/* Head, big white beard & moustache, rosy nose and cheeks */}
          <mesh position={[0, 1.84, 0]}>
            <sphereGeometry args={[0.33, 20, 16]} />
            <meshStandardMaterial color={SKIN} roughness={0.55} />
          </mesh>
          <mesh position={[0, 1.66, 0.16]} scale={[1.08, 1.12, 0.72]}>
            <sphereGeometry args={[0.31, 18, 14]} />
            <meshStandardMaterial color={SNOW} roughness={0.75} />
          </mesh>
          {[-0.1, 0.1].map((mx) => (
            <mesh key={`mo-${mx}`} position={[mx, 1.77, 0.32]} scale={[1.5, 0.7, 0.7]}>
              <sphereGeometry args={[0.095, 10, 8]} />
              <meshStandardMaterial color={SNOW} roughness={0.75} />
            </mesh>
          ))}
          <mesh position={[0, 1.84, 0.33]}>
            <sphereGeometry args={[0.062, 10, 8]} />
            <meshStandardMaterial color="#fb7185" roughness={0.4} />
          </mesh>
          {[-0.12, 0.12].map((ex) => (
            <group key={`eye-${ex}`}>
              <mesh position={[ex, 1.92, 0.29]}>
                <sphereGeometry args={[0.042, 10, 8]} />
                <meshStandardMaterial color="#1e1b4b" roughness={0.2} />
              </mesh>
              <mesh position={[ex * 1.75, 1.8, 0.26]} scale={[1.2, 0.75, 0.5]}>
                <sphereGeometry args={[0.07, 10, 8]} />
                <meshStandardMaterial color="#fda4af" roughness={0.5} />
              </mesh>
            </group>
          ))}

          {/* Hat: fur brim, floppy red cone & pom-pom */}
          <mesh position={[0, 2.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.3, 0.095, 10, 22]} />
            <meshStandardMaterial color={SNOW} roughness={0.7} />
          </mesh>
          <mesh position={[0.07, 2.32, 0]} rotation={[0, 0, -0.35]}>
            <coneGeometry args={[0.3, 0.58, 16]} />
            <meshStandardMaterial color={RED} roughness={0.5} />
          </mesh>
          <mesh position={[0.18, 2.6, 0]}>
            <sphereGeometry args={[0.11, 12, 10]} />
            <meshStandardMaterial color={SNOW} roughness={0.7} />
          </mesh>

          {/* Left arm resting, right arm waving hello */}
          <group position={[-0.5, 1.42, 0]} rotation={[0, 0, -0.45]}>
            <SantaArm />
          </group>
          <group ref={waveRef} position={[0.5, 1.45, 0]} rotation={[0, 0, 2.25]} userData={{ mergeAnchor: true }}>
            <SantaArm />
          </group>
        </group>
      </group>
    </group>
  );
}

/** Sleeve hanging down from the shoulder (origin), with a fur cuff and a green mitten */
function SantaArm() {
  return (
    <>
      <mesh position={[0, -0.27, 0]}>
        <cylinderGeometry args={[0.13, 0.12, 0.54, 12]} />
        <meshStandardMaterial color={RED} roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.52, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.11, 0.055, 8, 16]} />
        <meshStandardMaterial color={SNOW} roughness={0.7} />
      </mesh>
      <mesh position={[0, -0.64, 0]}>
        <sphereGeometry args={[0.12, 12, 10]} />
        <meshStandardMaterial color={GREEN} roughness={0.5} />
      </mesh>
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Santa's elves hammering away at their toy bench
// ---------------------------------------------------------------------------------------------
function Elf3D({ position, tunic, hat, phase }: { position: Vec3; tunic: string; hat: string; phase: number }) {
  const armRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime * 7 + phase;
    // Quick tap down, slower lift
    if (armRef.current) armRef.current.rotation.x = -1.5 + Math.max(0, Math.sin(t)) * 0.9;
    if (bodyRef.current) bodyRef.current.position.y = Math.abs(Math.sin(t * 0.5)) * 0.03;
  });

  return (
    <group position={position}>
      <group ref={bodyRef}>
        {/* Curly red shoes & stripy legs */}
        {[-0.1, 0.1].map((sx) => (
          <group key={`shoe-${sx}`}>
            <mesh position={[sx, 0.06, 0.06]} scale={[1, 0.6, 1.6]}>
              <sphereGeometry args={[0.08, 10, 8]} />
              <meshStandardMaterial color={RED} roughness={0.45} />
            </mesh>
            <mesh position={[sx, 0.12, 0.2]} rotation={[-0.6, 0, 0]}>
              <coneGeometry args={[0.035, 0.12, 8]} />
              <meshStandardMaterial color={RED} roughness={0.45} />
            </mesh>
            <mesh position={[sx, 0.2, 0]}>
              <cylinderGeometry args={[0.05, 0.05, 0.22, 8]} />
              <meshStandardMaterial color={SNOW} roughness={0.5} />
            </mesh>
          </group>
        ))}
        {/* Tunic, belt & jagged red collar */}
        <mesh position={[0, 0.5, 0]}>
          <coneGeometry args={[0.27, 0.52, 14]} />
          <meshStandardMaterial color={tunic} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.2, 0.03, 6, 18]} />
          <meshStandardMaterial color="#111827" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.1, 0.05, 6, 6]} />
          <meshStandardMaterial color={RED} roughness={0.5} />
        </mesh>
        {/* Head with pointy ears, rosy cheeks & a happy face */}
        <mesh position={[0, 0.9, 0]}>
          <sphereGeometry args={[0.2, 16, 14]} />
          <meshStandardMaterial color={SKIN} roughness={0.55} />
        </mesh>
        {[-1, 1].map((side) => (
          <group key={`ear-${side}`}>
            <mesh position={[side * 0.22, 0.92, 0]} rotation={[0, 0, -side * 1.15]}>
              <coneGeometry args={[0.05, 0.17, 8]} />
              <meshStandardMaterial color={SKIN} roughness={0.55} />
            </mesh>
            <mesh position={[side * 0.075, 0.94, 0.18]}>
              <sphereGeometry args={[0.028, 8, 8]} />
              <meshStandardMaterial color="#1e1b4b" roughness={0.2} />
            </mesh>
            <mesh position={[side * 0.12, 0.86, 0.15]} scale={[1.2, 0.75, 0.5]}>
              <sphereGeometry args={[0.04, 8, 8]} />
              <meshStandardMaterial color="#fda4af" roughness={0.5} />
            </mesh>
          </group>
        ))}
        {/* Pointy hat with a jingle bell */}
        <mesh position={[0, 1.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.18, 0.04, 6, 18]} />
          <meshStandardMaterial color={SNOW} roughness={0.7} />
        </mesh>
        <mesh position={[0, 1.27, 0]}>
          <coneGeometry args={[0.18, 0.46, 12]} />
          <meshStandardMaterial color={hat} roughness={0.55} />
        </mesh>
        <mesh position={[0, 1.52, 0]}>
          <sphereGeometry args={[0.05, 10, 8]} />
          <meshStandardMaterial color={GOLD} metalness={0.5} roughness={0.25} />
        </mesh>
        {/* Resting arm & the hammering one */}
        <mesh position={[-0.2, 0.52, 0.06]} rotation={[0.5, 0, 0.35]}>
          <cylinderGeometry args={[0.045, 0.045, 0.28, 8]} />
          <meshStandardMaterial color={tunic} roughness={0.55} />
        </mesh>
        <group ref={armRef} position={[0.21, 0.64, 0.02]} rotation={[-1.5, 0, 0]} userData={{ mergeAnchor: true }}>
          <mesh position={[0, -0.14, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 0.28, 8]} />
            <meshStandardMaterial color={tunic} roughness={0.55} />
          </mesh>
          <mesh position={[0, -0.3, 0]}>
            <sphereGeometry args={[0.055, 8, 8]} />
            <meshStandardMaterial color={SKIN} roughness={0.55} />
          </mesh>
          {/* Toy hammer */}
          <mesh position={[0, -0.3, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.3, 6]} />
            <meshStandardMaterial color="#92400e" roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.3, 0.3]}>
            <boxGeometry args={[0.1, 0.16, 0.09]} />
            <meshStandardMaterial color="#9ca3af" metalness={0.5} roughness={0.3} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export function ElfWorkbench3D() {
  return (
    <group position={ELF_BENCH_POS}>
      {/* Wooden bench */}
      <mesh position={[0, 0.6, 0.22]} castShadow>
        <boxGeometry args={[1.7, 0.1, 0.7]} />
        <meshStandardMaterial color="#b45309" roughness={0.7} />
      </mesh>
      {(
        [
          [-0.75, -0.05],
          [0.75, -0.05],
          [-0.75, 0.49],
          [0.75, 0.49],
        ] as [number, number][]
      ).map(([lx, lz]) => (
        <mesh key={`leg-${lx}-${lz}`} position={[lx, 0.28, lz]}>
          <boxGeometry args={[0.1, 0.56, 0.1]} />
          <meshStandardMaterial color="#92400e" roughness={0.75} />
        </mesh>
      ))}
      {/* Toys in the making: building blocks, a ball, a wrapped present & a little wooden train */}
      <mesh position={[-0.55, 0.76, 0.3]} rotation={[0, 0.4, 0]}>
        <boxGeometry args={[0.22, 0.22, 0.22]} />
        <meshPhysicalMaterial color="#38bdf8" roughness={0.3} clearcoat={0.5} />
      </mesh>
      <mesh position={[-0.52, 0.96, 0.3]} rotation={[0, 0.9, 0]}>
        <boxGeometry args={[0.18, 0.18, 0.18]} />
        <meshPhysicalMaterial color="#fde047" roughness={0.3} clearcoat={0.5} />
      </mesh>
      <mesh position={[-0.18, 0.77, 0.38]}>
        <sphereGeometry args={[0.12, 14, 12]} />
        <meshPhysicalMaterial color="#f472b6" roughness={0.25} clearcoat={0.6} />
      </mesh>
      <mesh position={[0.2, 0.78, 0.3]}>
        <boxGeometry args={[0.28, 0.26, 0.28]} />
        <meshPhysicalMaterial color={RED} roughness={0.25} clearcoat={0.5} />
      </mesh>
      <mesh position={[0.2, 0.78, 0.3]}>
        <boxGeometry args={[0.3, 0.27, 0.07]} />
        <meshPhysicalMaterial color={GOLD} roughness={0.25} clearcoat={0.5} />
      </mesh>
      <mesh position={[0.6, 0.73, 0.32]}>
        <boxGeometry args={[0.36, 0.14, 0.16]} />
        <meshPhysicalMaterial color={GREEN} roughness={0.3} clearcoat={0.5} />
      </mesh>
      <mesh position={[0.7, 0.86, 0.32]}>
        <boxGeometry args={[0.14, 0.14, 0.15]} />
        <meshPhysicalMaterial color={RED} roughness={0.3} clearcoat={0.5} />
      </mesh>
      {/* Two elves behind the bench, looking south along the lane */}
      <Elf3D position={[-0.42, 0, -0.42]} tunic={GREEN} hat={RED} phase={0} />
      <Elf3D position={[0.46, 0, -0.42]} tunic={RED} hat={GREEN} phase={1.9} />
    </group>
  );
}

// ---------------------------------------------------------------------------------------------
// Reindeer (faces +z). `gallop` is how hard it runs (0 = standing); `grazing` nods its head instead.
// ---------------------------------------------------------------------------------------------
const FUR = "#a16207";
const FUR_DARK = "#854d0e";
const ANTLER = "#e7cfa0";

function Reindeer3D({
  rudolph = false,
  gallop,
  grazing = false,
  phase = 0,
  scale = 1,
}: {
  rudolph?: boolean;
  gallop?: { current: number };
  grazing?: boolean;
  phase?: number;
  scale?: number;
}) {
  const legRefs = useRef<(THREE.Group | null)[]>([]);
  const headRef = useRef<THREE.Group>(null);
  // Parts that only move some of the time are merged under their own group from the start
  const moves = gallop !== undefined;

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const amp = gallop?.current ?? 0;
    if (moves) {
      legRefs.current.forEach((leg, i) => {
        // Front pair and back pair swing against each other
        if (leg) leg.rotation.x = Math.sin(t * 11 + phase + (i < 2 ? 0 : Math.PI)) * 0.75 * amp;
      });
    }
    if (headRef.current) {
      headRef.current.rotation.x = grazing
        ? 0.3 + Math.sin(t * 1.3 + phase) * 0.22
        : Math.sin(t * 2 + phase) * 0.05 - amp * 0.12;
    }
  });

  const legs: [number, number][] = [
    [-0.17, 0.36],
    [0.17, 0.36],
    [-0.17, -0.36],
    [0.17, -0.36],
  ];

  return (
    <group scale={scale}>
      {/* Body, cream chest & fluffy white tail */}
      <mesh position={[0, 0.88, 0]} scale={[0.9, 0.85, 1.55]} castShadow>
        <sphereGeometry args={[0.36, 18, 14]} />
        <meshStandardMaterial color={FUR} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.84, 0.4]} scale={[0.85, 0.9, 0.7]}>
        <sphereGeometry args={[0.27, 14, 12]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.98, -0.56]}>
        <sphereGeometry args={[0.09, 10, 8]} />
        <meshStandardMaterial color={SNOW} roughness={0.7} />
      </mesh>
      {/* Neck, red harness collar & a gold bell */}
      <mesh position={[0, 1.22, 0.47]} rotation={[0.5, 0, 0]}>
        <cylinderGeometry args={[0.14, 0.18, 0.56, 12]} />
        <meshStandardMaterial color={FUR} roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.12, 0.42]} rotation={[Math.PI / 2 + 0.5, 0, 0]}>
        <torusGeometry args={[0.18, 0.05, 8, 18]} />
        <meshStandardMaterial color={RED} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.98, 0.56]}>
        <sphereGeometry args={[0.065, 10, 8]} />
        <meshStandardMaterial color={GOLD} metalness={0.5} roughness={0.25} />
      </mesh>

      {/* Legs (pivot at the hip) */}
      {legs.map(([lx, lz], i) => (
        <group
          key={`leg-${i}`}
          ref={(el) => {
            legRefs.current[i] = el;
          }}
          position={[lx, 0.72, lz]}
          userData={moves ? { mergeAnchor: true } : undefined}
        >
          <mesh position={[0, -0.31, 0]}>
            <cylinderGeometry args={[0.065, 0.055, 0.62, 8]} />
            <meshStandardMaterial color={FUR_DARK} roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.66, 0]}>
            <cylinderGeometry args={[0.075, 0.08, 0.1, 8]} />
            <meshStandardMaterial color="#1f2937" roughness={0.4} />
          </mesh>
        </group>
      ))}

      {/* Head (pivot at the top of the neck) */}
      <group ref={headRef} position={[0, 1.5, 0.64]} userData={{ mergeAnchor: true }}>
        <mesh scale={[0.9, 0.9, 1.05]}>
          <sphereGeometry args={[0.22, 16, 14]} />
          <meshStandardMaterial color={FUR} roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.07, 0.22]} scale={[0.9, 0.8, 1.2]}>
          <sphereGeometry args={[0.14, 14, 12]} />
          <meshStandardMaterial color="#d9a55b" roughness={0.6} />
        </mesh>
        {/* Rudolph's nose glows red */}
        <mesh position={[0, -0.04, 0.4]}>
          <sphereGeometry args={[rudolph ? 0.085 : 0.065, 12, 10]} />
          <meshStandardMaterial
            color={rudolph ? "#ef4444" : "#1f2937"}
            emissive={rudolph ? "#ef4444" : "#000000"}
            emissiveIntensity={rudolph ? 1.8 : 0}
            roughness={0.3}
          />
        </mesh>
        {[-1, 1].map((side) => (
          <group key={`face-${side}`}>
            <mesh position={[side * 0.1, 0.06, 0.18]}>
              <sphereGeometry args={[0.04, 10, 8]} />
              <meshStandardMaterial color="#1e1b4b" roughness={0.2} />
            </mesh>
            <mesh position={[side * 0.2, 0.13, -0.05]} rotation={[0, 0, -side * 0.7]} scale={[0.45, 1, 0.7]}>
              <sphereGeometry args={[0.1, 10, 8]} />
              <meshStandardMaterial color={FUR_DARK} roughness={0.6} />
            </mesh>
            {/* Antler: a main beam and two tines */}
            <mesh position={[side * 0.13, 0.36, -0.06]} rotation={[0, 0, -side * 0.35]}>
              <cylinderGeometry args={[0.025, 0.035, 0.44, 6]} />
              <meshStandardMaterial color={ANTLER} roughness={0.6} />
            </mesh>
            <mesh position={[side * 0.25, 0.44, -0.06]} rotation={[0, 0, -side * 1.05]}>
              <cylinderGeometry args={[0.02, 0.025, 0.2, 6]} />
              <meshStandardMaterial color={ANTLER} roughness={0.6} />
            </mesh>
            <mesh position={[side * 0.15, 0.56, -0.06]} rotation={[0, 0, side * 0.45]}>
              <cylinderGeometry args={[0.018, 0.022, 0.18, 6]} />
              <meshStandardMaterial color={ANTLER} roughness={0.6} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/** Two reindeer resting by a hay trough (north-west corner). */
export function ReindeerMeadow3D() {
  return (
    <group position={REINDEER_MEADOW_POS}>
      {/* Trough of hay & carrots */}
      <mesh position={[0, 0.34, 0]} castShadow>
        <boxGeometry args={[0.56, 0.3, 1.2]} />
        <meshStandardMaterial color="#92400e" roughness={0.75} />
      </mesh>
      {[-0.45, 0.45].map((lz) => (
        <mesh key={`tleg-${lz}`} position={[0, 0.1, lz]}>
          <boxGeometry args={[0.5, 0.2, 0.1]} />
          <meshStandardMaterial color="#78350f" roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 0.52, 0]} scale={[1, 0.45, 1]}>
        <sphereGeometry args={[0.32, 12, 8]} />
        <meshStandardMaterial color="#fde68a" roughness={0.85} />
      </mesh>
      {[-0.32, 0, 0.32].map((cz, i) => (
        <mesh key={`carrot-${i}`} position={[0.08 - i * 0.07, 0.62, cz]} rotation={[0.4, i, 1.9]}>
          <coneGeometry args={[0.06, 0.26, 8]} />
          <meshStandardMaterial color="#f97316" roughness={0.45} />
        </mesh>
      ))}
      <group position={[-1.05, 0, 0.1]} rotation={[0, Math.PI / 2, 0]}>
        <Reindeer3D grazing phase={0.4} />
      </group>
      <group position={[0.95, 0, -0.1]} rotation={[0, -Math.PI / 2, 0]}>
        <Reindeer3D grazing phase={2.6} scale={0.72} />
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------------------------
// Santa's Sleigh with Rudolph and a friend harnessed in front. Parked beside the tree until a ride starts
// (sleighRideClock), then it flies sleighLoopPose's loop round the tree, in step with the unicorn's ride.
// ---------------------------------------------------------------------------------------------
const SLEIGH_PARK_YAW = Math.PI;

export function SantaSleigh3D({ onGroundClick }: { onGroundClick: GroundClick }) {
  const teamRef = useRef<THREE.Group>(null);
  const padMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const arrowsRef = useRef<THREE.Group>(null);
  const gallop = useRef(0);
  const starGeo = useStarGeometry(0.36, 0.16, 0.09);
  const [px, , pz] = SLEIGH_PAD;

  // Tapping the sleigh walks the unicorn to the boarding pad
  const toPad = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      // onGroundClick expects where the pad is drawn (the land is moved out, see worldSpace.ts)
      const [wx, wz] = warpToWorld(px, pz);
      e.point.set(wx, 0, wz);
      onGroundClick(e);
    },
    [onGroundClick, px, pz]
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    if (padMatRef.current) padMatRef.current.emissiveIntensity = 0.7 + Math.sin(t * 3) * 0.35;
    if (arrowsRef.current) arrowsRef.current.position.y = 0.5 + ((t * 0.8) % 1) * 0.9;

    const team = teamRef.current;
    if (!team) return;
    const elapsed = sleighRideClock.start >= 0 ? t - sleighRideClock.start : -1;
    const f = elapsed >= 0 && elapsed < SLEIGH_RIDE_DURATION ? sleighLoopFraction(elapsed) : 0;
    const flying = f > 0 && f < 1;
    gallop.current += ((flying ? 1 : 0) - gallop.current) * (1 - Math.exp(-6 * dt));
    if (!flying) {
      team.position.set(SLEIGH_POS[0], 0, SLEIGH_POS[2]);
      team.rotation.set(0, SLEIGH_PARK_YAW, 0);
      return;
    }
    const { pos, yaw } = sleighLoopPose(f);
    const ahead = sleighLoopPose(Math.min(1, f + 0.004)).pos;
    const run = Math.hypot(ahead[0] - pos[0], ahead[2] - pos[2]);
    // Nose up on the way up, down on the way back to the snow
    const pitch = run > 1e-4 ? Math.atan2(ahead[1] - pos[1], run) : 0;
    team.position.set(pos[0], pos[1], pos[2]);
    team.rotation.set(-pitch * 0.85, yaw, Math.sin(t * 2.4) * 0.04);
  });

  return (
    <group>
      <group
        ref={teamRef}
        position={[SLEIGH_POS[0], 0, SLEIGH_POS[2]]}
        rotation={[0, SLEIGH_PARK_YAW, 0, "YXZ"]}
        userData={{ mergeAnchor: true }}
      >
        {/* Golden runners with upturned tips, and their struts */}
        {[-0.62, 0.62].map((rx) => (
          <group key={`runner-${rx}`}>
            <mesh position={[rx, 0.05, -0.05]} onPointerDown={toPad}>
              <boxGeometry args={[0.09, 0.08, 2.7]} />
              <meshStandardMaterial color={GOLD} metalness={0.55} roughness={0.25} />
            </mesh>
            <mesh position={[rx, 0.2, 1.52]} rotation={[-0.62, 0, 0]}>
              <boxGeometry args={[0.09, 0.08, 0.62]} />
              <meshStandardMaterial color={GOLD} metalness={0.55} roughness={0.25} />
            </mesh>
            {[-0.75, 0.75].map((sz) => (
              <mesh key={`strut-${sz}`} position={[rx, 0.2, sz]}>
                <boxGeometry args={[0.07, 0.3, 0.07]} />
                <meshStandardMaterial color={GOLD} metalness={0.55} roughness={0.25} />
              </mesh>
            ))}
          </group>
        ))}
        {/* Floor (its top is SLEIGH_SEAT_Y), side walls, tall back & curled front */}
        <mesh position={[0, 0.38, 0]} onPointerDown={toPad}>
          <boxGeometry args={[1.32, 0.08, 2.1]} />
          <meshStandardMaterial color="#991b1b" roughness={0.5} />
        </mesh>
        {[-0.66, 0.66].map((wx) => (
          <group key={`wall-${wx}`}>
            <mesh position={[wx, 0.66, 0]} onPointerDown={toPad} castShadow>
              <boxGeometry args={[0.1, 0.5, 2.1]} />
              <meshPhysicalMaterial color={RED} roughness={0.3} clearcoat={0.6} />
            </mesh>
            <mesh position={[wx, 0.93, 0]}>
              <boxGeometry args={[0.13, 0.06, 2.16]} />
              <meshStandardMaterial color={GOLD} metalness={0.55} roughness={0.25} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.9, -1.05]} onPointerDown={toPad}>
          <boxGeometry args={[1.42, 1.0, 0.1]} />
          <meshPhysicalMaterial color={RED} roughness={0.3} clearcoat={0.6} />
        </mesh>
        <mesh position={[0, 1.42, -1.05]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.08, 0.08, 1.5, 10]} />
          <meshStandardMaterial color={GOLD} metalness={0.55} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.7, 1.05]} onPointerDown={toPad}>
          <boxGeometry args={[1.42, 0.58, 0.1]} />
          <meshPhysicalMaterial color={RED} roughness={0.3} clearcoat={0.6} />
        </mesh>
        <mesh position={[0, 0.98, 1.12]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.16, 0.16, 1.42, 14]} />
          <meshPhysicalMaterial color={RED} roughness={0.3} clearcoat={0.6} />
        </mesh>
        {/* Jingle bells along the front, presents strapped on the back */}
        {[-0.45, 0, 0.45].map((bx) => (
          <mesh key={`bell-${bx}`} position={[bx, 0.98, 1.3]}>
            <sphereGeometry args={[0.075, 10, 8]} />
            <meshStandardMaterial color={GOLD} metalness={0.55} roughness={0.2} />
          </mesh>
        ))}
        <mesh position={[-0.28, 0.72, -1.36]} rotation={[0, 0.3, 0]}>
          <boxGeometry args={[0.46, 0.46, 0.46]} />
          <meshPhysicalMaterial color={GREEN} roughness={0.25} clearcoat={0.5} />
        </mesh>
        <mesh position={[0.3, 0.66, -1.32]} rotation={[0, -0.25, 0]}>
          <boxGeometry args={[0.38, 0.36, 0.38]} />
          <meshPhysicalMaterial color="#fde047" roughness={0.25} clearcoat={0.5} />
        </mesh>
        <mesh position={[0, 0.44, -1.32]}>
          <boxGeometry args={[1.1, 0.07, 0.56]} />
          <meshStandardMaterial color={GOLD} metalness={0.55} roughness={0.25} />
        </mesh>
        {/* Harness pole out to the reindeer */}
        <mesh position={[0, 0.48, 3.3]}>
          <boxGeometry args={[0.07, 0.07, 4.4]} />
          <meshStandardMaterial color="#92400e" roughness={0.7} />
        </mesh>
        <group position={[0, 0, 2.7]}>
          <Reindeer3D gallop={gallop} phase={1.4} />
        </group>
        <group position={[0, 0, 4.7]}>
          <Reindeer3D rudolph gallop={gallop} />
        </group>
      </group>

      {/* Glowing star pad: step on it to hop in and fly */}
      <group position={[px, 0, pz]}>
        <mesh position={[0, 0.03, 0]} onPointerDown={onGroundClick}>
          <cylinderGeometry args={[0.85, 0.9, 0.06, 20]} />
          <meshStandardMaterial ref={padMatRef} color="#fef3c7" emissive={WARM_GLOW} emissiveIntensity={0.8} roughness={0.2} />
        </mesh>
        <mesh geometry={starGeo} dispose={null} position={[0, 0.09, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={1.7}>
          <meshStandardMaterial color="#ffffff" emissive="#fde047" emissiveIntensity={0.7} />
        </mesh>
        <group ref={arrowsRef}>
          {[0, 0.38].map((y) => (
            <mesh key={`arrow-${y}`} position={[0, y, 0]}>
              <coneGeometry args={[0.22, 0.26, 4]} />
              <meshStandardMaterial color="#fca5a5" emissive="#ef4444" emissiveIntensity={0.6} transparent opacity={0.85} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------------------------
// Santa's Workshop: a snowy red cottage (door on its south side) with glowing windows and a smoking chimney
// ---------------------------------------------------------------------------------------------
const WS_W = 6.4;
const WS_D = 4.2;
const WS_H = 2.8;

/** Fairy-light bulbs under the workshop's front eave (drawn by the land's bulb batch) */
export const WORKSHOP_BULBS: Vec3[] = Array.from({ length: 9 }, (_, i): Vec3 => [
  SANTA_WORKSHOP_POS[0] - 3.2 + i * 0.8,
  2.42,
  SANTA_WORKSHOP_POS[2] + WS_D / 2 + 0.42,
]);

export function SantaWorkshop3D() {
  const smokeRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    smokeRefs.current.forEach((puff, i) => {
      if (!puff) return;
      const f = (t * 0.32 + i / 3) % 1;
      puff.position.set(1.9 + Math.sin(f * 4 + i) * 0.18, 5.6 + f * 1.9, -0.5);
      // Puffs grow as they rise, then thin out to nothing
      puff.scale.setScalar((0.22 + f * 0.38) * Math.min(1, (1 - f) * 3.5));
    });
  });

  const slabLen = (WS_D / 2) * Math.SQRT2 + 0.45;
  const gable = WS_D / Math.SQRT2;

  return (
    <group position={SANTA_WORKSHOP_POS}>
      {/* Red walls on a snowy footing */}
      <mesh position={[0, WS_H / 2, 0]} castShadow>
        <boxGeometry args={[WS_W, WS_H, WS_D]} />
        <meshStandardMaterial color={RED} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.14, 0]}>
        <boxGeometry args={[WS_W + 0.3, 0.28, WS_D + 0.3]} />
        <meshStandardMaterial color={SNOW} roughness={0.6} />
      </mesh>
      {/* Gable ends: a square turned on its corner fills the triangle under the roof */}
      <mesh position={[0, WS_H, 0]} rotation={[Math.PI / 4, 0, 0]}>
        <boxGeometry args={[WS_W, gable, gable]} />
        <meshStandardMaterial color={RED} roughness={0.6} />
      </mesh>
      {/* Snow-covered roof (ridge along x) */}
      {[1, -1].map((side) => (
        <mesh key={`roof-${side}`} position={[0, 3.8, side * 1.315]} rotation={[(side * Math.PI) / 4, 0, 0]} castShadow>
          <boxGeometry args={[WS_W + 0.6, 0.3, slabLen]} />
          <meshStandardMaterial color={SNOW} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, WS_H + WS_D / 2 + 0.12, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.2, 0.2, WS_W + 0.6, 10]} />
        <meshStandardMaterial color={SNOW} roughness={0.5} />
      </mesh>
      {/* White corner posts */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`post-${sx}-${sz}`} position={[sx * (WS_W / 2), WS_H / 2, sz * (WS_D / 2)]}>
            <boxGeometry args={[0.22, WS_H, 0.22]} />
            <meshStandardMaterial color={SNOW} roughness={0.5} />
          </mesh>
        ))
      )}

      {/* Green door with a gold knob and a holly wreath */}
      <mesh position={[0, 1.0, WS_D / 2 + 0.02]}>
        <boxGeometry args={[1.34, 2.04, 0.08]} />
        <meshStandardMaterial color={SNOW} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.96, WS_D / 2 + 0.06]}>
        <boxGeometry args={[1.1, 1.9, 0.08]} />
        <meshStandardMaterial color="#15803d" roughness={0.5} />
      </mesh>
      <mesh position={[0.4, 0.95, WS_D / 2 + 0.13]}>
        <sphereGeometry args={[0.07, 10, 8]} />
        <meshStandardMaterial color={GOLD} metalness={0.55} roughness={0.2} />
      </mesh>
      <mesh position={[0, 1.5, WS_D / 2 + 0.14]}>
        <torusGeometry args={[0.26, 0.085, 8, 20]} />
        <meshStandardMaterial color="#22c55e" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.26, WS_D / 2 + 0.2]}>
        <sphereGeometry args={[0.08, 10, 8]} />
        <meshStandardMaterial color={RED} roughness={0.4} />
      </mesh>
      {/* Warm glowing windows with white frames and snowy sills */}
      {[-2.05, 2.05].map((wx) => (
        <group key={`win-${wx}`} position={[wx, 1.55, WS_D / 2 + 0.02]}>
          <mesh>
            <boxGeometry args={[1.16, 1.06, 0.06]} />
            <meshStandardMaterial color={SNOW} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.03]}>
            <boxGeometry args={[0.96, 0.86, 0.06]} />
            <meshStandardMaterial color="#fde68a" emissive={WARM_GLOW} emissiveIntensity={0.9} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.07]}>
            <boxGeometry args={[0.07, 0.86, 0.04]} />
            <meshStandardMaterial color={SNOW} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.07]}>
            <boxGeometry args={[0.96, 0.07, 0.04]} />
            <meshStandardMaterial color={SNOW} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.58, 0.12]}>
            <boxGeometry args={[1.3, 0.14, 0.3]} />
            <meshStandardMaterial color={SNOW} roughness={0.6} />
          </mesh>
        </group>
      ))}
      {/* Golden sign over the door */}
      <mesh position={[0, 2.42, WS_D / 2 + 0.06]}>
        <boxGeometry args={[1.7, 0.42, 0.08]} />
        <meshStandardMaterial color={GOLD} metalness={0.4} roughness={0.3} />
      </mesh>
      {[-0.5, 0, 0.5].map((sx, i) => (
        <mesh key={`sign-${i}`} position={[sx, 2.42, WS_D / 2 + 0.11]}>
          <sphereGeometry args={[0.11, 10, 8]} />
          <meshPhysicalMaterial color={[RED, "#22c55e", RED][i]} roughness={0.25} clearcoat={0.6} />
        </mesh>
      ))}

      {/* Brick chimney with a snow cap, puffing smoke */}
      <mesh position={[1.9, 4.65, -0.5]} castShadow>
        <boxGeometry args={[0.72, 1.7, 0.72]} />
        <meshStandardMaterial color="#9a3412" roughness={0.8} />
      </mesh>
      <mesh position={[1.9, 5.55, -0.5]}>
        <boxGeometry args={[0.9, 0.16, 0.9]} />
        <meshStandardMaterial color={SNOW} roughness={0.5} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh
          key={`smoke-${i}`}
          ref={(el) => {
            smokeRefs.current[i] = el;
          }}
          position={[1.9, 5.8 + i * 0.6, -0.5]}
        >
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.9} transparent opacity={0.8} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------------------------
// Gingerbread House (its candy door faces east: local +z) & the gingerbread friends
// ---------------------------------------------------------------------------------------------
const GH_W = 3.0;
const GH_D = 3.4;
const GH_H = 2.2;
const GUMDROPS = ["#ef4444", "#22c55e", "#fde047", "#38bdf8", "#f472b6"];
const HOUSE_LOLLIPOPS = [
  { pos: [-1.2, 0, 2.05] as Vec3, color: "#ef4444", scale: 0.72 },
  { pos: [1.2, 0, 2.05] as Vec3, color: "#22c55e", scale: 0.72 },
];

/** Fairy lights up both edges of the house's front gable, in layout coordinates (the house is turned to face east) */
export const GINGERBREAD_BULBS: Vec3[] = [-1, 1].flatMap((side) =>
  [0.1, 0.36, 0.62, 0.88].map((f): Vec3 => [
    GINGERBREAD_HOUSE_POS[0] + GH_D / 2 + 0.34,
    GH_H - 0.12 + f * (GH_W / 2 + 0.2),
    GINGERBREAD_HOUSE_POS[2] - side * (GH_W / 2 + 0.3) * (1 - f),
  ])
);

export function GingerbreadHouse3D() {
  const slabLen = (GH_W / 2) * Math.SQRT2 + 0.4;
  const gable = GH_W / Math.SQRT2;
  const front = GH_D / 2;

  return (
    <group position={GINGERBREAD_HOUSE_POS} rotation={[0, Math.PI / 2, 0]}>
      {/* Gingerbread walls with icing along the bottom and under the roof */}
      <mesh position={[0, GH_H / 2, 0]} castShadow>
        <boxGeometry args={[GH_W, GH_H, GH_D]} />
        <meshStandardMaterial color={COOKIE} roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.09, 0]}>
        <boxGeometry args={[GH_W + 0.14, 0.18, GH_D + 0.14]} />
        <meshStandardMaterial color={SNOW} roughness={0.5} />
      </mesh>
      <mesh position={[0, GH_H - 0.06, 0]}>
        <boxGeometry args={[GH_W + 0.1, 0.14, GH_D + 0.1]} />
        <meshStandardMaterial color={SNOW} roughness={0.5} />
      </mesh>
      {/* Gable ends (ridge along local z) */}
      <mesh position={[0, GH_H, 0]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[gable, gable, GH_D]} />
        <meshStandardMaterial color={COOKIE} roughness={0.75} />
      </mesh>
      {/* Thick white icing roof with a row of gumdrops on each side and along the ridge */}
      {[1, -1].map((side) => (
        <group key={`roof-${side}`} position={[side * 0.983, 2.9, 0]} rotation={[0, 0, (-side * Math.PI) / 4]}>
          <mesh castShadow>
            <boxGeometry args={[slabLen, 0.26, GH_D + 0.5]} />
            <meshStandardMaterial color="#fff7ed" roughness={0.45} />
          </mesh>
          {[-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map((gz, i) => (
            <mesh key={`drop-${i}`} position={[0.25 * side, 0.2, gz]} scale={[1, 0.8, 1]}>
              <sphereGeometry args={[0.15, 10, 8]} />
              <meshPhysicalMaterial color={GUMDROPS[(i + (side > 0 ? 0 : 2)) % 5]} roughness={0.2} clearcoat={0.8} />
            </mesh>
          ))}
        </group>
      ))}
      {[-1.6, -0.8, 0, 0.8, 1.6].map((gz, i) => (
        <mesh key={`ridge-${i}`} position={[0, GH_H + GH_W / 2 + 0.22, gz]}>
          <sphereGeometry args={[0.19, 12, 10]} />
          <meshPhysicalMaterial color={GUMDROPS[(i + 1) % 5]} roughness={0.2} clearcoat={0.8} />
        </mesh>
      ))}

      {/* Pink candy door with an arched top, round sugar windows & a peppermint over the door */}
      <mesh position={[0, 0.65, front + 0.02]}>
        <boxGeometry args={[0.8, 1.3, 0.08]} />
        <meshPhysicalMaterial color="#f472b6" roughness={0.3} clearcoat={0.6} />
      </mesh>
      <mesh position={[0, 1.3, front + 0.02]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.4, 0.4, 0.08, 20]} />
        <meshPhysicalMaterial color="#f472b6" roughness={0.3} clearcoat={0.6} />
      </mesh>
      <mesh position={[0.26, 0.7, front + 0.08]}>
        <sphereGeometry args={[0.055, 10, 8]} />
        <meshStandardMaterial color={GOLD} metalness={0.5} roughness={0.2} />
      </mesh>
      {[-1.0, 1.0].map((wx) => (
        <group key={`gwin-${wx}`} position={[wx, 1.3, front + 0.02]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.27, 0.27, 0.06, 18]} />
            <meshStandardMaterial color="#fde68a" emissive={WARM_GLOW} emissiveIntensity={0.9} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <torusGeometry args={[0.29, 0.055, 8, 20]} />
            <meshStandardMaterial color={SNOW} roughness={0.5} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 2.75, front + 0.04]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.08, 20]} />
        <meshPhysicalMaterial color={SNOW} roughness={0.25} clearcoat={0.7} />
      </mesh>
      {[0, Math.PI / 3, (2 * Math.PI) / 3].map((a, i) => (
        <mesh key={`mint-${i}`} position={[0, 2.75, front + 0.09]} rotation={[0, 0, a]}>
          <boxGeometry args={[0.56, 0.09, 0.02]} />
          <meshPhysicalMaterial color="#ef4444" roughness={0.25} clearcoat={0.7} />
        </mesh>
      ))}
      {/* Peppermint buttons on the side walls */}
      {[-1, 1].map((sx) =>
        [-0.85, 0.85].map((pz) => (
          <mesh key={`pep-${sx}-${pz}`} position={[sx * (GH_W / 2 + 0.03), 1.15, pz]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.26, 0.26, 0.07, 18]} />
            <meshPhysicalMaterial color={pz > 0 ? "#ef4444" : "#22c55e"} roughness={0.25} clearcoat={0.7} />
          </mesh>
        ))
      )}
      {/* Lollipops either side of the door */}
      <LollipopBatch3D spots={HOUSE_LOLLIPOPS} />
    </group>
  );
}

function GingerbreadFriend3D({ position, bow, phase }: { position: Vec3; bow: string; phase: number }) {
  const hopRef = useRef<THREE.Group>(null);
  const waveRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime + phase;
    if (hopRef.current) {
      hopRef.current.position.y = Math.abs(Math.sin(t * 3)) * 0.12;
      hopRef.current.rotation.z = Math.sin(t * 3) * 0.08;
    }
    if (waveRef.current) waveRef.current.rotation.z = 0.7 + Math.sin(t * 6) * 0.45;
  });

  const cookie = <meshStandardMaterial color={COOKIE} roughness={0.75} />;
  const icing = <meshStandardMaterial color={SNOW} roughness={0.5} />;

  return (
    // Facing east, toward the tree
    <group position={position} rotation={[0, Math.PI / 2, 0]}>
      <group ref={hopRef}>
        {/* A flat, chunky cookie: legs, tummy & head */}
        {[-0.16, 0.16].map((lx) => (
          <group key={`gleg-${lx}`}>
            <mesh position={[lx, 0.24, 0]} scale={[0.9, 1.6, 0.6]}>
              <sphereGeometry args={[0.14, 12, 10]} />
              {cookie}
            </mesh>
            <mesh position={[lx, 0.1, 0.03]} scale={[1.15, 0.3, 0.75]}>
              <sphereGeometry args={[0.12, 10, 8]} />
              {icing}
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.64, 0]} scale={[1, 1.1, 0.58]} castShadow>
          <sphereGeometry args={[0.3, 16, 14]} />
          {cookie}
        </mesh>
        <mesh position={[0, 1.13, 0]} scale={[1, 1, 0.62]}>
          <sphereGeometry args={[0.27, 16, 14]} />
          {cookie}
        </mesh>
        {/* Gumdrop buttons, bow tie & an icing smile */}
        {[0.72, 0.54].map((by, i) => (
          <mesh key={`gbtn-${i}`} position={[0, by, 0.17]}>
            <sphereGeometry args={[0.05, 10, 8]} />
            <meshPhysicalMaterial color={i === 0 ? "#ef4444" : "#22c55e"} roughness={0.2} clearcoat={0.8} />
          </mesh>
        ))}
        {[-1, 1].map((side) => (
          <group key={`gface-${side}`}>
            <mesh position={[side * 0.09, 0.88, 0.16]} rotation={[0, 0, (side * Math.PI) / 2]} scale={[1, 1, 0.5]}>
              <coneGeometry args={[0.07, 0.14, 8]} />
              <meshStandardMaterial color={bow} roughness={0.4} />
            </mesh>
            <mesh position={[side * 0.1, 1.19, 0.15]}>
              <sphereGeometry args={[0.035, 8, 8]} />
              <meshStandardMaterial color="#1e1b4b" roughness={0.2} />
            </mesh>
            <mesh position={[side * 0.16, 1.08, 0.13]} scale={[1.2, 0.75, 0.5]}>
              <sphereGeometry args={[0.045, 8, 8]} />
              <meshStandardMaterial color="#fda4af" roughness={0.5} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 1.09, 0.165]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.075, 0.016, 6, 14, Math.PI]} />
          {icing}
        </mesh>
        {/* One arm out, the other waving */}
        <group position={[-0.26, 0.74, 0]} rotation={[0, 0, -0.35]}>
          <GingerbreadArm side={-1} />
        </group>
        <group ref={waveRef} position={[0.26, 0.74, 0]} rotation={[0, 0, 0.7]} userData={{ mergeAnchor: true }}>
          <GingerbreadArm side={1} />
        </group>
      </group>
    </group>
  );
}

/** Stubby cookie arm reaching out sideways from the shoulder (origin), with an icing cuff */
function GingerbreadArm({ side }: { side: number }) {
  return (
    <>
      <mesh position={[side * 0.18, 0, 0]} scale={[1.7, 0.85, 0.6]}>
        <sphereGeometry args={[0.12, 12, 10]} />
        <meshStandardMaterial color={COOKIE} roughness={0.75} />
      </mesh>
      <mesh position={[side * 0.3, 0, 0.03]} scale={[0.35, 1, 0.75]}>
        <sphereGeometry args={[0.1, 10, 8]} />
        <meshStandardMaterial color={SNOW} roughness={0.5} />
      </mesh>
    </>
  );
}

export function GingerbreadFriends3D() {
  return (
    <>
      {GINGERBREAD_FRIENDS.map((g, i) => (
        <GingerbreadFriend3D key={`ginger-${i}`} position={g.pos} bow={g.bow} phase={i * 1.7} />
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Snowman carolers, the snow globe & the bouncy presents
// ---------------------------------------------------------------------------------------------
export function SnowmanCarolers3D() {
  const notesRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (notesRef.current) {
      notesRef.current.position.y = 2.7 + Math.sin(t * 2) * 0.18;
      notesRef.current.rotation.y = Math.sin(t * 0.9) * 0.5;
    }
  });

  return (
    <group position={CAROLERS_POS}>
      {/* Big, middle & little snowman singing toward the lane (east) */}
      <KawaiiSnowman3D position={[-0.55, 0, -0.45]} rotation={[0, 1.35, 0]} scale={0.82} />
      <KawaiiSnowman3D position={[0.1, 0, 0.7]} rotation={[0, 1.7, 0]} scale={0.62} />
      <KawaiiSnowman3D position={[0.85, 0, -0.25]} rotation={[0, 1.5, 0]} scale={0.44} />
      {/* Music notes drifting above them */}
      <group ref={notesRef} position={[0, 2.7, 0]}>
        {(
          [
            [-0.5, 0, 0.2, "#ef4444"],
            [0.25, 0.35, -0.1, "#22c55e"],
            [0.75, -0.1, 0.4, GOLD],
          ] as [number, number, number, string][]
        ).map(([nx, ny, nz, color], i) => (
          <group key={`note-${i}`} position={[nx, ny, nz]} rotation={[0, 0, -0.2]}>
            <mesh scale={[1.2, 0.85, 0.7]}>
              <sphereGeometry args={[0.1, 10, 8]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} roughness={0.3} />
            </mesh>
            <mesh position={[0.09, 0.2, 0]}>
              <boxGeometry args={[0.03, 0.42, 0.03]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} roughness={0.3} />
            </mesh>
            <mesh position={[0.15, 0.36, 0]} rotation={[0, 0, -0.5]}>
              <boxGeometry args={[0.16, 0.07, 0.03]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} roughness={0.3} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

export function SnowGlobe3D() {
  return (
    <group position={SNOW_GLOBE_POS}>
      {/* Red stand with gold bands */}
      <mesh position={[0, 0.26, 0]} castShadow>
        <cylinderGeometry args={[1.25, 1.5, 0.52, 28]} />
        <meshPhysicalMaterial color={RED} roughness={0.3} clearcoat={0.6} />
      </mesh>
      {[0.06, 0.52].map((y) => (
        <mesh key={`band-${y}`} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[y < 0.3 ? 1.48 : 1.27, 0.07, 8, 32]} />
          <meshStandardMaterial color={GOLD} metalness={0.55} roughness={0.25} />
        </mesh>
      ))}
      {/* The little winter scene inside: a snowy hill, a cottage, a tree & a tiny snowman */}
      <mesh position={[0, 0.62, 0]} scale={[1, 0.34, 1]}>
        <sphereGeometry args={[1.18, 20, 12]} />
        <meshStandardMaterial color={SNOW} roughness={0.6} />
      </mesh>
      <mesh position={[-0.3, 1.14, -0.1]}>
        <boxGeometry args={[0.56, 0.44, 0.5]} />
        <meshStandardMaterial color={RED} roughness={0.6} />
      </mesh>
      <mesh position={[-0.3, 1.52, -0.1]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.5, 0.36, 4]} />
        <meshStandardMaterial color={SNOW} roughness={0.5} />
      </mesh>
      <mesh position={[-0.3, 1.08, 0.16]}>
        <boxGeometry args={[0.14, 0.2, 0.03]} />
        <meshStandardMaterial color="#fde68a" emissive={WARM_GLOW} emissiveIntensity={1} />
      </mesh>
      <mesh position={[0.42, 1.3, 0.05]}>
        <coneGeometry args={[0.28, 0.8, 10]} />
        <meshStandardMaterial color="#22c55e" roughness={0.5} />
      </mesh>
      <mesh position={[0.42, 1.74, 0.05]}>
        <sphereGeometry args={[0.07, 8, 8]} />
        <meshStandardMaterial color="#fde047" emissive="#fde047" emissiveIntensity={1} />
      </mesh>
      {(
        [
          [1.1, 0.14],
          [1.3, 0.11],
          [1.45, 0.08],
        ] as [number, number][]
      ).map(([y, r], i) => (
        <mesh key={`tiny-${i}`} position={[0.05, y, 0.52]}>
          <sphereGeometry args={[r, 10, 8]} />
          <meshStandardMaterial color={SNOW} roughness={0.5} />
        </mesh>
      ))}
      {/* Glass */}
      <mesh position={[0, 1.78, 0]}>
        <sphereGeometry args={[1.45, 28, 20]} />
        <meshPhysicalMaterial
          color="#e0f2fe"
          roughness={0.04}
          clearcoat={1}
          transparent
          opacity={0.2}
          depthWrite={false}
        />
      </mesh>
      <Sparkles count={36} position={[0, 1.9, 0]} scale={[1.9, 1.8, 1.9]} size={3.2} speed={0.7} color="#ffffff" />
    </group>
  );
}

const BOUNCE_GIFT_COLORS: [string, string][] = [
  [RED, "#fde047"],
  ["#22c55e", "#ef4444"],
  ["#38bdf8", "#ffffff"],
];

/** Giant squishy presents: walk onto one to bounce (see CHRISTMAS_BOUNCE_GIFTS in the scene). */
export function BouncyGifts3D({ onGroundClick }: { onGroundClick: GroundClick }) {
  return (
    <>
      {CHRISTMAS_BOUNCE_GIFTS.map((pos, i) => {
        const [box, ribbon] = BOUNCE_GIFT_COLORS[i % BOUNCE_GIFT_COLORS.length];
        return (
          <group key={`bgift-${i}`} position={pos} rotation={[0, i * 0.5, 0]}>
            <mesh position={[0, 0.25, 0]} onPointerDown={onGroundClick} castShadow>
              <boxGeometry args={[1.7, 0.5, 1.7]} />
              <meshPhysicalMaterial color={box} roughness={0.25} clearcoat={0.55} />
            </mesh>
            <mesh position={[0, 0.26, 0]}>
              <boxGeometry args={[1.74, 0.52, 0.32]} />
              <meshPhysicalMaterial color={ribbon} roughness={0.2} clearcoat={0.6} />
            </mesh>
            <mesh position={[0, 0.26, 0]}>
              <boxGeometry args={[0.32, 0.52, 1.74]} />
              <meshPhysicalMaterial color={ribbon} roughness={0.2} clearcoat={0.6} />
            </mesh>
            {[-1, 1].map((side) => (
              <mesh key={`bow-${side}`} position={[side * 0.22, 0.62, 0]} rotation={[0, 0, side * -0.5]}>
                <torusGeometry args={[0.2, 0.07, 10, 18]} />
                <meshPhysicalMaterial color={ribbon} roughness={0.2} clearcoat={0.6} />
              </mesh>
            ))}
            <mesh position={[0, 0.58, 0]}>
              <sphereGeometry args={[0.12, 12, 10]} />
              <meshPhysicalMaterial color={ribbon} roughness={0.2} clearcoat={0.6} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}
