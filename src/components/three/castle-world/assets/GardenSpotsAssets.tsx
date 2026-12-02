"use client";

import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "../landFrame";
import { KawaiiBunnyFriend3D } from "../../MagicalDecor3D";
import { defineProp, part, PropBatch, type PropPlacement } from "./PropBatch";
import type { Vec3 } from "../types";

// Spots in the outer ring of the big garden island: Balloon Garden, Fairy Mushroom House, Bunny Meadow,
// Playground (swings & slide) and Rainbow Hopscotch. Plain meshes, merged by the garden's <StaticMerge>;
// repeated small parts (balloons, carrots) are batched.

const { CylinderGeometry: Cyl, SphereGeometry: Sph, ConeGeometry: Cone } = THREE;

// ---------- Balloons ----------

// One balloon on its string; the origin is where the string is tied, the string runs up +y
const BALLOON_STRING = 2.2;
const BALLOON = defineProp(() => [
  part(new Cyl(0.012, 0.012, BALLOON_STRING, 4), { pos: [0, BALLOON_STRING / 2, 0], color: "#ffffff", roughness: 0.6, bob: 0.08 }),
  part(new Cone(0.07, 0.12, 8), { pos: [0, BALLOON_STRING + 0.05, 0], color: "tint", roughness: 0.3, bob: 0.08 }),
  part(new Sph(0.4, 16, 14), {
    pos: [0, BALLOON_STRING + 0.48, 0],
    scale: [1, 1.18, 1],
    color: "tint",
    roughness: 0.15,
    clearcoat: 0.9,
    bob: 0.08,
  }),
  part(new Sph(0.08, 8, 8), { pos: [0.13, BALLOON_STRING + 0.68, 0.3], color: "#ffffff", roughness: 0.1, bob: 0.08 }),
]);

const BALLOON_COLORS = ["#ff6eb4", "#7dd3fc", "#fde047", "#c084fc", "#86efac", "#fb923c", "#f472b6", "#a5b4fc", "#ff85c0"];

/** Balloons tied at one point, their strings fanning out by `tilt` radians */
function balloonBunch(tie: Vec3, count: number, tilt: number, scale: number, colorOffset: number): PropPlacement[] {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 + colorOffset;
    // Lean the string toward direction a (small-angle tilt about x and z)
    const t = tilt * (0.75 + 0.25 * ((i * 7) % 3));
    return {
      pos: tie,
      rot: [Math.sin(a) * t, 0, -Math.cos(a) * t] as Vec3,
      scale: scale * (0.9 + 0.1 * ((i * 5) % 3)),
      tint: BALLOON_COLORS[(i + colorOffset) % BALLOON_COLORS.length],
    };
  });
}

/** Party platform with a stack of gifts and a big bunch of balloons, plus balloons tied to the gifts round it */
export function BalloonGarden3D({
  position,
  gifts,
}: {
  position: Vec3;
  gifts: { pos: Vec3; scale: number }[];
}) {
  const balloons = useMemo(() => {
    const [cx, , cz] = position;
    return [
      // Centre bunch, tied on top of the gift stack
      ...balloonBunch([cx, 2.05, cz], 9, 0.32, 1.0, 0),
      // Two or three on each gift round it (the batch is drawn in world space)
      ...gifts.flatMap((g, i) => balloonBunch([g.pos[0], 0.66 * g.scale, g.pos[2]], 2 + (i % 2), 0.22, 0.72, i * 3 + 1)),
    ];
  }, [position, gifts]);

  return (
    <>
      <group position={position}>
        {/* Round pastel party platform */}
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[1.05, 1.15, 0.24, 28]} />
          <meshStandardMaterial color="#fff1f7" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.98, 0.98, 0.04, 28]} />
          <meshStandardMaterial color="#ff85c0" roughness={0.35} />
        </mesh>
        {/* Gift stack: a big pink box with a lavender one on top */}
        <mesh position={[0, 0.77, 0]}>
          <boxGeometry args={[1.0, 1.0, 1.0]} />
          <meshPhysicalMaterial color="#ff6eb4" roughness={0.25} clearcoat={0.45} />
        </mesh>
        <mesh position={[0, 0.77, 0]}>
          <boxGeometry args={[1.04, 1.04, 0.2]} />
          <meshStandardMaterial color="#fde047" roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.77, 0]}>
          <boxGeometry args={[0.2, 1.04, 1.04]} />
          <meshStandardMaterial color="#fde047" roughness={0.25} />
        </mesh>
        <group position={[0, 1.6, 0]} rotation={[0, 0.6, 0]}>
          <mesh>
            <boxGeometry args={[0.66, 0.66, 0.66]} />
            <meshPhysicalMaterial color="#c084fc" roughness={0.25} clearcoat={0.45} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.7, 0.7, 0.14]} />
            <meshStandardMaterial color="#ffffff" roughness={0.25} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.14, 0.7, 0.7]} />
            <meshStandardMaterial color="#ffffff" roughness={0.25} />
          </mesh>
          {/* Bow */}
          <mesh position={[-0.13, 0.4, 0]} rotation={[0, 0, 0.5]}>
            <torusGeometry args={[0.12, 0.04, 10, 18]} />
            <meshStandardMaterial color="#ffffff" roughness={0.25} />
          </mesh>
          <mesh position={[0.13, 0.4, 0]} rotation={[0, 0, -0.5]}>
            <torusGeometry args={[0.12, 0.04, 10, 18]} />
            <meshStandardMaterial color="#ffffff" roughness={0.25} />
          </mesh>
        </group>
      </group>
      <PropBatch recipe={BALLOON} items={balloons} />
    </>
  );
}

// ---------- Fairy Mushroom House ----------

// The stem flares from r 1.0 at the top to 1.25 at the ground over 2.2 m; the door leans back with it
const STEM_SLOPE = Math.atan2(0.25, 2.2);

/** Cream mushroom-stem cottage with a spotted pink cap, its door facing `facing` (radians, like rotation.y) */
export function FairyMushroomHouse3D({ position, facing }: { position: Vec3; facing: number }) {
  const spots = useMemo(
    () =>
      [
        [0.3, 0.35], [1.3, 0.3], [2.4, 0.4], [3.5, 0.3], [4.6, 0.35], [5.6, 0.3],
        [0.9, 0.85], [2.9, 0.9], [4.9, 0.85], [0, 1.4],
      ].map(([a, e]) => {
        const r = 2.1 * Math.cos(e);
        return {
          pos: [Math.sin(a) * r, 2.15 + 1.25 * Math.sin(e), Math.cos(a) * r] as Vec3,
          rot: [e === 1.4 ? 0 : -(Math.PI / 2 - e) * Math.cos(a), 0, (Math.PI / 2 - e) * Math.sin(a)] as Vec3,
        };
      }),
    []
  );

  return (
    <group position={position} rotation={[0, facing, 0]}>
      {/* Stem cottage */}
      <mesh position={[0, 1.1, 0]}>
        <cylinderGeometry args={[1.0, 1.25, 2.2, 28]} />
        <meshStandardMaterial color="#fff7ed" roughness={0.55} />
      </mesh>
      {/* Round wooden door with a golden knob, and a step */}
      <mesh position={[0, 0.62, 1.22]} rotation={[-STEM_SLOPE, 0, 0]}>
        <boxGeometry args={[0.72, 1.15, 0.12]} />
        <meshStandardMaterial color="#c2410c" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.2, 1.16]} rotation={[Math.PI / 2 - STEM_SLOPE, 0, 0]}>
        <cylinderGeometry args={[0.36, 0.36, 0.12, 20, 1, false, -Math.PI / 2, Math.PI]} />
        <meshStandardMaterial color="#c2410c" roughness={0.6} />
      </mesh>
      <mesh position={[0.22, 0.65, 1.3]}>
        <sphereGeometry args={[0.06, 10, 10]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.5} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.06, 1.42]}>
        <cylinderGeometry args={[0.5, 0.55, 0.12, 20]} />
        <meshStandardMaterial color="#e7e5e4" roughness={0.7} />
      </mesh>
      {/* Glowing round windows either side of the door */}
      {[-0.85, 0.85].map((a) => (
        <group key={a} rotation={[0, a, 0]}>
          <mesh position={[0, 1.45, 1.1]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.24, 0.24, 0.06, 20]} />
            <meshStandardMaterial color="#fef08a" emissive="#fbbf24" emissiveIntensity={0.8} />
          </mesh>
          <mesh position={[0, 1.45, 1.12]}>
            <torusGeometry args={[0.25, 0.04, 8, 20]} />
            <meshStandardMaterial color="#86efac" roughness={0.4} />
          </mesh>
        </group>
      ))}
      {/* Cap: a big pink dome with a cream rim and white spots */}
      <mesh position={[0, 2.15, 0]} scale={[2.1, 1.25, 2.1]}>
        <sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial color="#ff5fa2" roughness={0.25} clearcoat={0.6} />
      </mesh>
      <mesh position={[0, 2.13, 0]}>
        <cylinderGeometry args={[2.08, 1.9, 0.14, 32]} />
        <meshStandardMaterial color="#fde68a" roughness={0.5} />
      </mesh>
      {spots.map((sp, i) => (
        <mesh key={i} position={sp.pos} rotation={sp.rot} scale={[1, 0.3, 1]}>
          <sphereGeometry args={[0.27, 12, 10]} />
          <meshStandardMaterial color="#ffffff" roughness={0.35} />
        </mesh>
      ))}
      {/* Little chimney */}
      <mesh position={[0.9, 3.15, -0.6]}>
        <cylinderGeometry args={[0.16, 0.2, 0.7, 12]} />
        <meshStandardMaterial color="#a78bfa" roughness={0.5} />
      </mesh>
    </group>
  );
}

// ---------- Bunny Meadow ----------

const CARROT = defineProp(() => [
  // Orange top of the carrot poking out of the soil, and its leafy tuft
  part(new Cone(0.11, 0.34, 10), { pos: [0, 0.06, 0], rot: [Math.PI, 0, 0], color: "#fb923c", roughness: 0.5 }),
  ...[0, 2.1, 4.2].map((a) =>
    part(new Sph(0.07, 8, 8), {
      pos: [Math.cos(a) * 0.06, 0.34, Math.sin(a) * 0.06],
      rot: [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35],
      scale: [0.6, 2.6, 0.6],
      color: "#22c55e",
      roughness: 0.45,
    })
  ),
]);

/** Carrot patch (walkable soil bed), a grassy burrow and bunny friends looking at the carrots */
export function BunnyMeadow3D({
  patch,
  size,
  burrow,
  bunnies,
}: {
  patch: Vec3;
  size: [number, number];
  burrow: Vec3;
  bunnies: { pos: Vec3; variant: "pink" | "purple"; rotY: number }[];
}) {
  const [w, d] = size;
  const carrots = useMemo(() => {
    const out: PropPlacement[] = [];
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 5; i++) {
        out.push({
          pos: [patch[0] - w / 2 + 0.55 + i * ((w - 1.1) / 4), 0.08, patch[2] - d / 2 + 0.55 + row * ((d - 1.1) / 2)],
          rotY: (row * 5 + i) * 1.3,
          scale: 0.9 + ((row + i) % 3) * 0.1,
        });
      }
    }
    return out;
  }, [patch, w, d]);
  // Burrow hole faces the carrot patch
  const burrowYaw = Math.atan2(patch[0] - burrow[0], patch[2] - burrow[2]);

  return (
    <>
      {/* Soil bed with a low wooden frame */}
      <group position={patch}>
        <mesh position={[0, 0.04, 0]}>
          <boxGeometry args={[w, 0.08, d]} />
          <meshStandardMaterial color="#92400e" roughness={0.9} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[0, 0.07, (s * d) / 2]}>
              <boxGeometry args={[w + 0.16, 0.14, 0.16]} />
              <meshStandardMaterial color="#fbbf24" roughness={0.6} />
            </mesh>
            <mesh position={[(s * w) / 2, 0.07, 0]}>
              <boxGeometry args={[0.16, 0.14, d]} />
              <meshStandardMaterial color="#fbbf24" roughness={0.6} />
            </mesh>
          </group>
        ))}
      </group>
      <PropBatch recipe={CARROT} items={carrots} />

      {/* Grassy burrow mound with a dark doorway */}
      <group position={burrow} rotation={[0, burrowYaw, 0]}>
        <mesh scale={[1, 0.62, 1]}>
          <sphereGeometry args={[1.0, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#4ade80" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.24, 0.86]} rotation={[-0.35, 0, 0]} scale={[1, 1, 0.35]}>
          <sphereGeometry args={[0.32, 16, 12]} />
          <meshStandardMaterial color="#3f2a14" roughness={1} />
        </mesh>
        {[-0.7, 0.7].map((x) => (
          <mesh key={x} position={[x, 0.42, 0.55]} scale={[1, 0.6, 1]}>
            <sphereGeometry args={[0.14, 10, 8]} />
            <meshStandardMaterial color="#fde047" roughness={0.4} />
          </mesh>
        ))}
      </group>

      {bunnies.map((b, i) => (
        <KawaiiBunnyFriend3D
          key={i}
          variant={b.variant}
          position={b.pos}
          rotation={[0, b.rotY, 0]}
          scale={1.35}
        />
      ))}
    </>
  );
}

// ---------- Playground ----------

function Swing({ x, phase, seatColor }: { x: number; phase: number; seatColor: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (ref.current) ref.current.rotation.x = Math.sin(state.clock.elapsedTime * 1.8 + phase) * 0.38;
  });
  return (
    <group ref={ref} position={[x, 2.6, 0]} userData={{ mergeAnchor: true }}>
      {[-0.3, 0.3].map((rx) => (
        <mesh key={rx} position={[rx, -0.98, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 1.96, 6]} />
          <meshStandardMaterial color="#ffffff" roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, -2.0, 0]}>
        <boxGeometry args={[0.76, 0.08, 0.34]} />
        <meshPhysicalMaterial color={seatColor} roughness={0.3} clearcoat={0.5} />
      </mesh>
    </group>
  );
}

/** Pastel A-frame swing set along x (legs at ±halfW) with two swings gently swinging */
export function SwingSet3D({ position, halfW }: { position: Vec3; halfW: number }) {
  // Legs splay 0.9 out in z from the top bar at y = 2.6
  const lean = Math.atan2(0.9, 2.6);
  const legLen = Math.hypot(0.9, 2.6);
  return (
    <group position={position}>
      {[-halfW, halfW].map((x) =>
        [-1, 1].map((s) => (
          <mesh key={`${x}-${s}`} position={[x, 1.3, s * 0.45]} rotation={[-s * lean, 0, 0]}>
            <cylinderGeometry args={[0.08, 0.09, legLen, 10]} />
            <meshStandardMaterial color={x < 0 ? "#f472b6" : "#c084fc"} roughness={0.4} />
          </mesh>
        ))
      )}
      <mesh position={[0, 2.6, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.09, 0.09, halfW * 2 + 0.3, 12]} />
        <meshStandardMaterial color="#fde047" roughness={0.35} />
      </mesh>
      {[-halfW, halfW].map((x) => (
        <mesh key={x} position={[x, 2.6, 0]}>
          <sphereGeometry args={[0.16, 12, 12]} />
          <meshStandardMaterial color="#7dd3fc" roughness={0.3} />
        </mesh>
      ))}
      <Swing x={-1.0} phase={0} seatColor="#ff85c0" />
      <Swing x={1.0} phase={1.9} seatColor="#7dd3fc" />
    </group>
  );
}

/** Little slide running north to south: ladder and platform at the north end, chute down to the south */
export function Slide3D({ position }: { position: Vec3 }) {
  const ladderTilt = Math.atan2(0.5, 1.7);
  const chuteDrop = 1.55;
  const chuteRun = 3.0;
  const chuteTilt = Math.atan2(chuteDrop, chuteRun);
  const chuteLen = Math.hypot(chuteDrop, chuteRun);
  return (
    <group position={position}>
      {/* Platform on four posts */}
      <mesh position={[0, 1.7, -1.4]}>
        <boxGeometry args={[1.0, 0.12, 0.8]} />
        <meshStandardMaterial color="#7dd3fc" roughness={0.35} />
      </mesh>
      {[-0.45, 0.45].flatMap((x) =>
        [-1.75, -1.05].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.85, z]}>
            <cylinderGeometry args={[0.06, 0.06, 1.7, 8]} />
            <meshStandardMaterial color="#ffffff" roughness={0.4} />
          </mesh>
        ))
      )}
      {/* Rails round the platform */}
      {[-0.47, 0.47].map((x) => (
        <mesh key={x} position={[x, 2.0, -1.4]}>
          <boxGeometry args={[0.06, 0.5, 0.8]} />
          <meshStandardMaterial color="#c084fc" roughness={0.35} />
        </mesh>
      ))}
      {/* Ladder up the north side */}
      <group position={[0, 0.85, -2.05]} rotation={[ladderTilt, 0, 0]}>
        {[-0.36, 0.36].map((x) => (
          <mesh key={x} position={[x, 0, 0]}>
            <cylinderGeometry args={[0.05, 0.05, Math.hypot(0.5, 1.7), 8]} />
            <meshStandardMaterial color="#f472b6" roughness={0.4} />
          </mesh>
        ))}
        {[-0.5, -0.15, 0.2, 0.55].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.035, 0.035, 0.72, 6]} />
            <meshStandardMaterial color="#fde047" roughness={0.4} />
          </mesh>
        ))}
      </group>
      {/* Chute with raised sides */}
      <group position={[0, 1.7 - chuteDrop / 2 + 0.02, -1.0 + chuteRun / 2]} rotation={[chuteTilt, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.9, 0.08, chuteLen]} />
          <meshPhysicalMaterial color="#fde047" roughness={0.2} clearcoat={0.7} />
        </mesh>
        {[-0.47, 0.47].map((x) => (
          <mesh key={x} position={[x, 0.12, 0]}>
            <boxGeometry args={[0.08, 0.26, chuteLen]} />
            <meshStandardMaterial color="#ff85c0" roughness={0.35} />
          </mesh>
        ))}
      </group>
      {/* Soft landing mat at the foot */}
      <mesh position={[0, 0.03, 2.4]}>
        <cylinderGeometry args={[0.75, 0.75, 0.06, 24]} />
        <meshStandardMaterial color="#c4b5fd" roughness={0.6} />
      </mesh>
    </group>
  );
}

// ---------- Rainbow Hopscotch ----------

const HOPSCOTCH_COLORS = ["#f87171", "#fb923c", "#fde047", "#4ade80", "#60a5fa", "#818cf8", "#c084fc", "#f472b6"];
// Rows from west to east: three single squares, a pair, a single, a pair
const HOPSCOTCH_ROWS = [[0], [0], [0], [-0.46, 0.46], [0], [-0.46, 0.46]];

/** Eight rainbow squares on white edging, running east, with a round pink "home" at the end */
export function RainbowHopscotch3D({ position }: { position: Vec3 }) {
  const tiles = useMemo(() => {
    let k = 0;
    return HOPSCOTCH_ROWS.flatMap((zs, row) =>
      zs.map((z) => ({ x: (row - 2.5) * 0.95, z, color: HOPSCOTCH_COLORS[k++] }))
    );
  }, []);
  return (
    <group position={position}>
      {tiles.map((tl, i) => (
        <group key={i} position={[tl.x, 0, tl.z]}>
          <mesh position={[0, 0.012, 0]}>
            <boxGeometry args={[0.9, 0.024, 0.9]} />
            <meshStandardMaterial color="#ffffff" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.026, 0]}>
            <boxGeometry args={[0.76, 0.02, 0.76]} />
            <meshStandardMaterial color={tl.color} roughness={0.4} />
          </mesh>
        </group>
      ))}
      <mesh position={[3.05, 0.02, 0]}>
        <cylinderGeometry args={[0.55, 0.55, 0.04, 24]} />
        <meshStandardMaterial color="#ff85c0" roughness={0.4} />
      </mesh>
    </group>
  );
}
