"use client";

import React from "react";
import { GrassDeck3D, GrassTufts3D } from "./assets/GrassAssets";
import { StaticMerge } from "./assets/StaticMerge";
import {
  BounceMushroomBatch3D,
  CrystalClusterBatch3D,
  FairyLampBatch3D,
  GiantFlowerBatch3D,
  GiftBoxBatch3D,
  LollipopBatch3D,
  PalmTreeBatch3D,
  PastelTreeBatch3D,
} from "./assets/BatchedProps";
import type { Vec3 } from "./types";
import { Land } from "./Land";
import { landShift, toWorld, type LandId } from "./worldSpace";
import type { ThreeEvent } from "@react-three/fiber";
import {
  FluffyCloud3D,
  MagicWand3D,
  RainbowArch3D,
} from "../MagicalDecor3D";
import {
  Butterfly3D,
  CandyCaneArchway3D,
  CandyCaneBridge3D,
  ChristmasLandPlatform3D,
  CrystalIceBridge3D,
  DinoLandPlatform3D,
  DinoLogBridge3D,
  FenceRow3D,
  FrozenLandPlatform3D,
  FrozenPineTree3D,
  IceArchway3D,
  JungleArchway3D,
  MelodyKuromiArchway3D,
  MelodyKuromiPlatform3D,
  PastelRibbonBridge3D,
  RoyalBridge3D,
  RoyalCastlePlatform3D,
  WishingFountain3D,
  BalloonGarden3D,
  FairyMushroomHouse3D,
  BunnyMeadow3D,
  SwingSet3D,
  Slide3D,
  RainbowHopscotch3D,
} from "./assets";
import {
  BOUNCE_MUSHROOMS,
  BUTTERFLY_SPOTS,
  CHRISTMAS_BRIDGE_CENTER_X,
  CLOUD_SPOTS,
  CIRCLE_OBSTACLES,
  CRYSTAL_SPOTS,
  FENCE_SPOTS,
  FLOWER_SPOTS,
  GARDEN_BALLOON_GIFTS,
  GARDEN_BALLOON_POS,
  GARDEN_BUNNY_SPOTS,
  GARDEN_BURROW_POS,
  GARDEN_CARROT_PATCH_POS,
  GARDEN_CARROT_PATCH_SIZE,
  GARDEN_HOPSCOTCH_POS,
  GARDEN_MUSHROOM_HOUSE_POS,
  GARDEN_SLIDE_POS,
  GARDEN_SWING_HALF_W,
  GARDEN_SWING_POS,
  GIFT_SPOTS,
  LAMP_SPOTS,
  LILY_PAD_SPOTS,
  LOLLIPOP_SPOTS,
  RAISED_TERRACES,
  SKY_MINI_ISLANDS,
  STEPPING_STONES,
  TREE_SPOTS,
} from "./worldData";

// Spots the garden's grass tufts stay off: paths, carpet, pond, picnic meadow and everything solid
const GARDEN_TUFT_CLEAR = [
  ...CIRCLE_OBSTACLES.map((o) => ({ x: o.x, z: o.z, r: o.r + 0.3 })),
  ...STEPPING_STONES.map(([x, z]) => ({ x, z, r: 1.0 })),
  ...Array.from({ length: 17 }, (_, i) => ({ x: 0, z: -6 - i * 1.1, r: 1.7 })),
  { x: 11.6, z: 11.4, r: 3.9 },
  { x: -11.5, z: 11.6, r: 3.7 },
  // New garden spots: carrot bed, playground and hopscotch
  { x: GARDEN_CARROT_PATCH_POS[0], z: GARDEN_CARROT_PATCH_POS[2], r: 2.7 },
  ...[-2.2, 0, 2.2].map((dx) => ({ x: GARDEN_SWING_POS[0] + dx, z: GARDEN_SWING_POS[2], r: 1.4 })),
  ...[-1.8, 0.4, 2.4].map((dz) => ({ x: GARDEN_SLIDE_POS[0], z: GARDEN_SLIDE_POS[2] + dz, r: 1.1 })),
  ...[-2.4, -0.5, 1.4, 3.1].map((dx) => ({ x: GARDEN_HOPSCOTCH_POS[0] + dx, z: GARDEN_HOPSCOTCH_POS[2], r: 0.95 })),
];
// The mushroom house's door looks toward the fountain
const MUSHROOM_HOUSE_FACING = Math.atan2(-GARDEN_MUSHROOM_HOUSE_POS[0], 3.6 - GARDEN_MUSHROOM_HOUSE_POS[2]);

// Lands are drawn moved out from the garden (worldSpace.ts). Things outside the <Land> groups are placed
// where they are drawn: the sky islands move with their land, the rest goes through toWorld.
const shiftBy = (pos: Vec3, land: LandId | null): Vec3 => {
  if (!land) return pos;
  const s = landShift(land);
  return [pos[0] + s[0], pos[1] + s[1], pos[2] + s[2]];
};
const SKY_ISLANDS = SKY_MINI_ISLANDS.map((isl) => ({
  ...isl,
  pos: shiftBy(isl.pos, isl.theme === "grass" ? null : isl.theme),
}));
const withPos = <T extends { pos: Vec3 }>(spots: T[]) => spots.map((s) => ({ ...s, pos: toWorld(s.pos) }));
const LAMPS = LAMP_SPOTS.map(toWorld);
const FLOWERS = withPos(FLOWER_SPOTS);
const GIFTS = withPos(GIFT_SPOTS);
const MUSHROOMS = BOUNCE_MUSHROOMS.map(toWorld);
const BUTTERFLIES = BUTTERFLY_SPOTS.map((b) => ({ ...b, center: toWorld(b.center) }));
// Sky clouds over the castle move north with it
const CLOUDS = CLOUD_SPOTS.map((c) => ({ ...c, pos: shiftBy(c.pos, c.pos[2] < -24 ? "castle" : null) }));

// Props standing on the distant sky mini-islands, gathered so each kind is one batched draw
const islandAt = (pos: Vec3, dx: number, dy: number, dz: number): Vec3 => [pos[0] + dx, pos[1] + dy, pos[2] + dz];
const SKY_TREES = SKY_ISLANDS.flatMap((isl) =>
  isl.theme === "castle"
    ? [{ pos: islandAt(isl.pos, -0.4, 0.42, 0), color: isl.treeColor, scale: 0.95 }]
    : isl.theme === "melody"
      ? [{ pos: islandAt(isl.pos, -0.55, 0.42, -0.2), color: isl.treeColor, scale: 0.95 }]
      : isl.theme === "grass"
        ? [{ pos: islandAt(isl.pos, 0, 0.4, 0), color: isl.treeColor, scale: 1.0 }]
        : []
);
const SKY_PALMS = SKY_ISLANDS.filter((isl) => isl.theme === "dino").map((isl) => ({
  pos: islandAt(isl.pos, -0.3, 0.42, 0),
  color: isl.treeColor,
  scale: 0.95,
}));
const SKY_LOLLIPOPS = SKY_ISLANDS.filter((isl) => isl.theme === "melody").map((isl) => ({
  pos: islandAt(isl.pos, 1.05, 0.42, 0.55),
  color: isl.pos[0] < 0 ? "#ff6eb4" : "#c084fc",
  scale: 0.85,
}));
const SKY_MAGIC_CRYSTALS = SKY_ISLANDS.filter((isl) => isl.theme === "castle").map((isl) =>
  islandAt(isl.pos, 1.05, 0.42, 0.5)
);
const SKY_ICE_CRYSTALS = SKY_ISLANDS.filter((isl) => isl.theme === "frozen").map((isl) =>
  islandAt(isl.pos, 1.1, 0.42, 0.6)
);
const GARDEN_TREES = [...withPos(TREE_SPOTS), ...SKY_TREES];
const GARDEN_LOLLIPOPS = [...withPos(LOLLIPOP_SPOTS), ...SKY_LOLLIPOPS];
const GARDEN_MAGIC_CRYSTALS = [...CRYSTAL_SPOTS.map(toWorld), ...SKY_MAGIC_CRYSTALS];

function CastleWorldTerrainImpl({
  onGroundClick,
}: {
  onGroundClick: (e: ThreeEvent<PointerEvent>) => void;
}) {
  return (
    <StaticMerge>
      {/* HUGE Chunky Layered Super-Mario-3D-World Grass Island (53×51, GARDEN_DECK in worldData.ts) */}
      <group>
        <GrassDeck3D position={[0, -0.25, 2.0]} size={[53, 0.5, 51]} color="#4ade80" onPointerDown={onGroundClick} />
        <GrassTufts3D minX={-25.9} maxX={25.9} minZ={-23.1} maxZ={26.9} count={1250} keepClear={GARDEN_TUFT_CLEAR} seed={11} />
        <mesh position={[0, -1.6, 2.0]}>
          <boxGeometry args={[52.4, 2.2, 50.4]} />
          <meshStandardMaterial color="#d97706" roughness={0.85} />
        </mesh>
        <mesh position={[0, -3.1, 2.0]}>
          <boxGeometry args={[51.4, 0.9, 49.4]} />
          <meshStandardMaterial color="#b45309" roughness={0.9} />
        </mesh>

        {/* Distant Floating Sky Mini-Islands — themed to match their neighboring world! */}
        {SKY_ISLANDS.map((isl, idx) => {
          const isFrozen = isl.theme === "frozen";
          const isCastle = isl.theme === "castle";
          const isDino = isl.theme === "dino";
          const isMelody = isl.theme === "melody";
          const isChristmas = isl.theme === "christmas";
          const isWestMelody = isMelody && isl.pos[0] < 0;
          const topColor = isFrozen
            ? "#f0f9ff"
            : isChristmas
              ? "#f8fafc"
              : isCastle
              ? "#fff5fa"
              : isDino
                ? "#65d46e"
                : isMelody
                  ? isWestMelody
                    ? "#ffe4f1"
                    : "#f3e8ff"
                  : "#4ade80";
          const cliffColor = isFrozen
            ? "#38bdf8"
            : isChristmas
              ? "#dc2626"
              : isCastle
              ? "#c084fc"
              : isDino
                ? "#d97706"
                : isMelody
                  ? isWestMelody
                    ? "#f472b6"
                    : "#a855f7"
                  : "#c26512";

          return (
            <group key={`sky-isl-${idx}`} position={isl.pos}>
              <mesh position={[0, 0.2, 0]}>
                <boxGeometry args={[isl.size, 0.45, isl.size]} />
                <meshStandardMaterial color={topColor} roughness={isFrozen ? 0.35 : 0.65} />
              </mesh>
              <mesh position={[0, -0.7, 0]}>
                <boxGeometry args={[isl.size - 0.3, 1.4, isl.size - 0.3]} />
                <meshStandardMaterial color={cliffColor} roughness={isFrozen ? 0.35 : 0.85} />
              </mesh>
              {/* Trees, palms, lollipops & crystals on the islands are drawn by the batches below */}
              {(isFrozen || isChristmas) && (
                <FrozenPineTree3D position={[-0.4, 0.42, 0]} color={isl.treeColor} scale={1.05} />
              )}
            </group>
          );
        })}

        {/* Raised Corner Terraces (Super Mario 3D World stepped hills — clickable & jumpable!) */}
        {RAISED_TERRACES.map((ter, i) => (
          <group key={`ter-${i}`} position={[ter.x, ter.y, ter.z]}>
            <mesh position={[0, 0.2, 0]} onPointerDown={onGroundClick}>
              <boxGeometry args={[ter.halfW * 2, 0.35, ter.halfD * 2]} />
              <meshStandardMaterial color="#22c55e" roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.3, 0]}>
              <boxGeometry args={[ter.halfW * 2 - 0.3, 0.75, ter.halfD * 2 - 0.3]} />
              <meshStandardMaterial color="#c26512" roughness={0.85} />
            </mesh>
          </group>
        ))}

        {/* Royal Pink Carpet leading up through the Rainbow Arch to the bridge edge (z = -23.5) */}
        <mesh position={[0, 0.026, -14.7]} onPointerDown={onGroundClick}>
          <boxGeometry args={[2.6, 0.014, 17.6]} />
          <meshStandardMaterial color="#ff6eb4" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.02, -14.7]}>
          <boxGeometry args={[2.95, 0.01, 17.6]} />
          <meshStandardMaterial color="#fde047" roughness={0.4} />
        </mesh>

        {/* Pastel Stepping Stones */}
        {STEPPING_STONES.map(([sx, sz], idx) => (
          <mesh key={`st-${idx}`} position={[sx, 0.03, sz]} onPointerDown={onGroundClick}>
            <cylinderGeometry args={[0.66, 0.72, 0.07, 16]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? "#fde68a" : "#fbcfe8"}
              roughness={0.45}
            />
          </mesh>
        ))}

        {/* Southeast Shimmering Fairy Pond with Lily Pads & Lotus Blossoms */}
        <group position={[11.6, 0.03, 11.4]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} onPointerDown={onGroundClick}>
            <circleGeometry args={[3.6, 32]} />
            <meshPhysicalMaterial
              color="#7dd3fc"
              emissive="#38bdf8"
              emissiveIntensity={0.22}
              roughness={0.08}
              clearcoat={1}
            />
          </mesh>
          {/* Lily pads */}
          {LILY_PAD_SPOTS.map(([lx, ly, lz], i) => (
            <group key={`lily-${i}`} position={[lx, ly, lz]}>
              <mesh onPointerDown={onGroundClick}>
                <cylinderGeometry args={[0.55, 0.55, 0.05, 16]} />
                <meshStandardMaterial color="#22c55e" roughness={0.45} />
              </mesh>
              {i % 2 === 0 && (
                <mesh position={[0, 0.1, 0]}>
                  <sphereGeometry args={[0.18, 12, 12]} />
                  <meshPhysicalMaterial color="#ff85c0" roughness={0.25} clearcoat={0.5} />
                </mesh>
              )}
            </group>
          ))}
        </group>

        {/* Southwest Pastel Candy & Picnic Meadow */}
        <mesh
          position={[-11.5, 0.03, 11.6]}
          rotation={[-Math.PI / 2, 0, 0]}
          onPointerDown={onGroundClick}
        >
          <circleGeometry args={[3.4, 28]} />
          <meshStandardMaterial color="#fbcfe8" roughness={0.6} />
        </mesh>
      </group>

      {/* Outer-ring garden spots: Balloon Garden (NW), Fairy Mushroom House (NE), Bunny Meadow (SW),
          Playground (SE) and Rainbow Hopscotch by the south path */}
      <BalloonGarden3D position={GARDEN_BALLOON_POS} gifts={GARDEN_BALLOON_GIFTS} />
      <FairyMushroomHouse3D position={GARDEN_MUSHROOM_HOUSE_POS} facing={MUSHROOM_HOUSE_FACING} />
      <BunnyMeadow3D
        patch={GARDEN_CARROT_PATCH_POS}
        size={GARDEN_CARROT_PATCH_SIZE}
        burrow={GARDEN_BURROW_POS}
        bunnies={GARDEN_BUNNY_SPOTS}
      />
      <SwingSet3D position={GARDEN_SWING_POS} halfW={GARDEN_SWING_HALF_W} />
      <Slide3D position={GARDEN_SLIDE_POS} />
      <RainbowHopscotch3D position={GARDEN_HOPSCOTCH_POS} />

      {/* Perimeter Pastel Fences */}
      {FENCE_SPOTS.map((fence, i) => (
        <FenceRow3D
          key={`fence-${i}`}
          position={fence.pos}
          rotation={fence.rotation}
          count={fence.count}
        />
      ))}

      {/* Giant Rainbow Arch framing the entrance to the Royal Bridge */}
      <RainbowArch3D position={[0, 0, -23.1]} scale={1.85} />

      {/* Walkable Royal Bridge & Floating Royal Castle Platform */}
      <RoyalBridge3D onGroundClick={onGroundClick} />
      <Land id="castle">
        <RoyalCastlePlatform3D onGroundClick={onGroundClick} />
      </Land>

      {/* West Frozen Land Gateway: Ice Archway, Crystal Ice Bridge & Floating Frozen Land */}
      <IceArchway3D position={[-26.1, 0, 2.0]} rotation={[0, Math.PI / 2, 0]} />
      <CrystalIceBridge3D onGroundClick={onGroundClick} />
      <Land id="frozen">
        <FrozenLandPlatform3D onGroundClick={onGroundClick} />
        {/* The gate in Frozen Land's north fence, where the Candy Cane Bridge starts */}
        <CandyCaneArchway3D position={[CHRISTMAS_BRIDGE_CENTER_X, 0, -20.6]} />
      </Land>

      {/* North-West Christmas Land, beyond Frozen Land: Candy Cane Bridge & Floating Christmas Land */}
      <CandyCaneBridge3D onGroundClick={onGroundClick} />
      <Land id="christmas">
        <ChristmasLandPlatform3D onGroundClick={onGroundClick} />
      </Land>

      {/* East Dinosaur Land Gateway: Jungle Archway, Dino Log Bridge & Floating Dinosaur Land */}
      <JungleArchway3D position={[26.1, 0, 2.0]} rotation={[0, Math.PI / 2, 0]} />
      <DinoLogBridge3D onGroundClick={onGroundClick} />
      <Land id="dino">
        <DinoLandPlatform3D onGroundClick={onGroundClick} />
      </Land>

      {/* South My Melody & Kuromi Land Gateway: Dual-Theme Ribbon Archway, Pastel Ribbon Bridge & Floating Island */}
      <MelodyKuromiArchway3D position={[0, 0, 26.9]} />
      <PastelRibbonBridge3D onGroundClick={onGroundClick} />
      <Land id="melody">
        <MelodyKuromiPlatform3D onGroundClick={onGroundClick} />
      </Land>

      {/* Royal Lamp Posts (main avenue + castle courtyard) */}
      <FairyLampBatch3D spots={LAMPS} />

      {/* Central Wishing Fountain */}
      <WishingFountain3D position={[0, 0, 3.6]} />

      {/* Cotton-Candy Trees */}
      <PastelTreeBatch3D spots={GARDEN_TREES} />
      <PalmTreeBatch3D spots={SKY_PALMS} />
      <CrystalClusterBatch3D spots={SKY_ICE_CRYSTALS} palette="ice" />

      {/* Giant Kawaii Flowers (Melody's Meadow & Castle Courtyard planters) */}
      <GiantFlowerBatch3D spots={FLOWERS} />

      {/* Giant Swirled Lollipops (Southwest Candy Forest!) */}
      <LollipopBatch3D spots={GARDEN_LOLLIPOPS} />

      {/* Glowing Magic Crystal Clusters (East Kuromi Plaza!) */}
      <CrystalClusterBatch3D spots={GARDEN_MAGIC_CRYSTALS} />

      {/* Fluttering 3D Butterflies */}
      {BUTTERFLIES.map((bf, i) => (
        <Butterfly3D key={`bf-${i}`} center={bf.center} color={bf.color} speed={bf.speed} />
      ))}

      {/* Bouncy Pink Mushrooms */}
      <BounceMushroomBatch3D spots={MUSHROOMS} />

      {/* Gift Boxes & Magic Wands around the Kingdom & Castle Courtyard */}
      <GiftBoxBatch3D spots={GIFTS} />
      <MagicWand3D position={[-13.0, 1.5, 0.8]} scale={1.1} />

      {/* Fluffy Sky Clouds */}
      {CLOUDS.map((cloud, i) => (
        <FluffyCloud3D
          key={`cloud-${i}`}
          position={cloud.pos}
          scale={cloud.scale}
          tint={cloud.tint}
        />
      ))}
    </StaticMerge>
  );
}

// Static world geometry: only redraw if the (stable) click handler changes, not on every pickup/message
export const CastleWorldTerrain = React.memo(CastleWorldTerrainImpl);
