import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ThreeEvent } from '@react-three/fiber';
import {
  MUSCLES_600_RENDER_SPECS,
  MuscleRenderSpec,
  MuscleShape,
} from '../../data/muscles600';
import { useAnatomyStore } from '../../store/useAnatomyStore';
import { AnatomyPart } from './AnatomyPart';
import { getAnatomyTextures } from './anatomyTextures';
import { createLoftedAnatomyGeometry, muscleBellProfile } from './anatomyGeometry';

interface Muscles600Props {
  clippingPlanes: THREE.Plane[];
}

type Side = 'r' | 'l';
const SIDES: Side[] = ['r', 'l'];

interface InstancedBatchProps {
  specs: MuscleRenderSpec[];
  geometry: THREE.BufferGeometry;
  layerDepth: 1 | 2 | 3;
  clippingPlanes: THREE.Plane[];
}

const InstancedMuscleBatch: React.FC<InstancedBatchProps> = ({
  specs,
  geometry,
  layerDepth,
  clippingPlanes,
}) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const visibleMuscular = useAnatomyStore((s) => s.visibleSystems.muscular);
  const dissectionDepth = useAnatomyStore((s) => s.dissectionDepth);
  const layerOpacity = useAnatomyStore((s) => s.layerOpacity);
  const hoveredId = useAnatomyStore((s) => s.hoveredId);
  const selectedId = useAnatomyStore((s) => s.selectedId);
  const openCards = useAnatomyStore((s) => s.openCards);
  const quiz = useAnatomyStore((s) => s.quiz);
  const setHoveredId = useAnatomyStore((s) => s.setHoveredId);
  const selectStructure = useAnatomyStore((s) => s.selectStructure);

  const muscleTex = useMemo(() => getAnatomyTextures('muscle'), []);

  const isVisible = visibleMuscular && layerDepth >= dissectionDepth;

  // Populate static instance matrices once
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    specs.forEach((spec, idx) => {
      dummy.position.set(...spec.pos);
      dummy.rotation.set(...spec.rot);
      dummy.scale.set(...spec.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [specs]);

  // Update per-instance highlight colors whenever hover/selection/quiz hint changes
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const openSet = new Set(openCards.map((c) => c.id));
    const baseHex =
      layerDepth === 1 ? '#e2cdca' : layerDepth === 2 ? '#d1b5b2' : '#be9d99';
    const baseColor = new THREE.Color(baseHex);
    const hoverColor = new THREE.Color(1.3, 2.5, 2.8);
    const selectColor = new THREE.Color(2.7, 1.85, 0.55);
    const hintColor = new THREE.Color(1.2, 2.6, 2.9);

    specs.forEach((spec, idx) => {
      const isHinted = quiz.active && quiz.showHint && quiz.targetId === spec.id;
      const isSelected = selectedId === spec.id || openSet.has(spec.id);
      const isHovered = hoveredId === spec.id;

      if (isHinted) mesh.setColorAt(idx, hintColor);
      else if (isSelected) mesh.setColorAt(idx, selectColor);
      else if (isHovered) mesh.setColorAt(idx, hoverColor);
      else mesh.setColorAt(idx, baseColor);
    });

    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
  }, [specs, layerDepth, hoveredId, selectedId, openCards, quiz]);

  if (!isVisible || specs.length === 0) return null;

  // Outer superficial muscles respond directly to the Opacity slider; deep layers stay slightly clearer when unveiled
  const effectiveOpacity =
    layerDepth === 1 ? layerOpacity : Math.min(1, layerOpacity + 0.14);
  const transparent = effectiveOpacity < 0.99;

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (typeof e.instanceId === 'number' && specs[e.instanceId]) {
      setHoveredId(specs[e.instanceId].id);
      document.body.style.cursor = 'pointer';
    }
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHoveredId(null);
    document.body.style.cursor = 'auto';
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (typeof e.instanceId === 'number' && specs[e.instanceId]) {
      selectStructure(specs[e.instanceId].id);
    }
  };

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, undefined, specs.length]}
      frustumCulled={false}
      onPointerMove={handlePointerMove}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      <meshPhysicalMaterial
        color="#ffffff"
        map={muscleTex.map}
        bumpMap={muscleTex.bumpMap}
        bumpScale={muscleTex.bumpScale}
        roughness={0.48}
        metalness={0.03}
        clearcoat={0.16}
        clearcoatRoughness={0.35}
        transparent={transparent}
        opacity={effectiveOpacity}
        depthWrite={!transparent || effectiveOpacity > 0.65}
        clippingPlanes={clippingPlanes}
        clipShadows
        side={clippingPlanes.length > 0 ? THREE.DoubleSide : THREE.FrontSide}
      />
    </instancedMesh>
  );
};

/**
 * Renders all 600 adult human skeletal muscles:
 * - 34 sculpted multi-head Gigachad hero muscles via bespoke lofted BufferGeometries
 * - 566 deep, facial, cervical, spinal, intercostal, pelvic, forearm, hand & foot muscles
 *   via depth-layered InstancedMesh batches (60fps, 100% individually raycasted & clickable).
 */
export const Muscles600: React.FC<Muscles600Props> = ({ clippingPlanes }) => {
  const tendonTex = useMemo(() => getAnatomyTextures('tendon'), []);

  // Shared unit geometries for the 566 instanced muscles
  const sharedGeos = useMemo(() => {
    const fusiform = createLoftedAnatomyGeometry(
      [
        [0, 0.5, 0],
        [0, 0, 0],
        [0, -0.5, 0],
      ],
      muscleBellProfile(1, 1, 0.45, 0.24),
      10,
      10
    );
    const sheet = new THREE.SphereGeometry(0.5, 10, 8);
    const ring = new THREE.TorusGeometry(0.5, 0.18, 8, 16);
    return { fusiform, sheet, ring };
  }, []);

  // Group non-hero muscles into batches by (layerDepth, shape)
  const batches = useMemo(() => {
    const nonHero = MUSCLES_600_RENDER_SPECS.filter((m) => !m.isHero);
    const groups: {
      key: string;
      layerDepth: 1 | 2 | 3;
      shape: MuscleShape;
      specs: MuscleRenderSpec[];
    }[] = [];

    ([1, 2, 3] as const).forEach((depth) => {
      (['fusiform', 'sheet', 'ring'] as MuscleShape[]).forEach((shape) => {
        const specs = nonHero.filter(
          (m) => m.layerDepth === depth && m.shape === shape
        );
        if (specs.length > 0) {
          groups.push({ key: `d${depth}-${shape}`, layerDepth: depth, shape, specs });
        }
      });
    });

    return groups;
  }, []);

  // Bespoke sculpted Gigachad hero muscle geometries per side
  const heroGeos = useMemo(() => {
    return SIDES.map((side) => {
      const sign = side === 'r' ? -1 : 1;
      return {
        side,
        sign,
        pecClavicular: createLoftedAnatomyGeometry(
          [
            [sign * 0.042, 1.05, 0.168],
            [sign * 0.175, 1.02, 0.205],
            [sign * 0.355, 0.965, 0.085],
          ],
          muscleBellProfile(0.048, 0.034, 0.44, 0.32),
          16,
          12
        ),
        pecSternoUpper: createLoftedAnatomyGeometry(
          [
            [sign * 0.02, 0.965, 0.185],
            [sign * 0.165, 0.935, 0.226],
            [sign * 0.355, 0.93, 0.08],
          ],
          muscleBellProfile(0.068, 0.044, 0.42, 0.26),
          18,
          12
        ),
        pecSternoLower: createLoftedAnatomyGeometry(
          [
            [sign * 0.03, 0.84, 0.184],
            [sign * 0.18, 0.835, 0.214],
            [sign * 0.355, 0.905, 0.075],
          ],
          muscleBellProfile(0.066, 0.040, 0.45, 0.25),
          18,
          12
        ),
        scm: createLoftedAnatomyGeometry(
          [
            [sign * 0.02, 1.08, 0.148],
            [sign * 0.066, 1.22, 0.078],
            [sign * 0.098, 1.385, -0.02],
          ],
          muscleBellProfile(0.033, 0.024, 0.5, 0.4),
          14,
          10
        ),
        deltAnt: createLoftedAnatomyGeometry(
          [
            [sign * 0.27, 1.10, 0.095],
            [sign * 0.39, 1.005, 0.095],
            [sign * 0.425, 0.83, 0.028],
          ],
          muscleBellProfile(0.060, 0.045, 0.42, 0.26),
          16,
          12
        ),
        deltLat: createLoftedAnatomyGeometry(
          [
            [sign * 0.355, 1.09, 0.015],
            [sign * 0.462, 0.99, 0.005],
            [sign * 0.435, 0.815, 0.005],
          ],
          muscleBellProfile(0.065, 0.052, 0.44, 0.28),
          16,
          12
        ),
        deltPost: createLoftedAnatomyGeometry(
          [
            [sign * 0.285, 1.06, -0.095],
            [sign * 0.405, 0.99, -0.082],
            [sign * 0.425, 0.83, -0.022],
          ],
          muscleBellProfile(0.056, 0.042, 0.44, 0.26),
          16,
          12
        ),
        trapeziusUpper: createLoftedAnatomyGeometry(
          [
            [sign * 0.028, 1.365, -0.085],
            [sign * 0.155, 1.18, -0.072],
            [sign * 0.345, 1.085, -0.025],
          ],
          muscleBellProfile(0.064, 0.038, 0.52, 0.34),
          16,
          10
        ),
        trapeziusMidLower: createLoftedAnatomyGeometry(
          [
            [sign * 0.022, 0.72, -0.145],
            [sign * 0.11, 0.96, -0.142],
            [sign * 0.28, 1.04, -0.08],
          ],
          muscleBellProfile(0.068, 0.022, 0.48, 0.28),
          16,
          10
        ),
        bicepsLong: createLoftedAnatomyGeometry(
          [
            [sign * 0.388, 0.94, 0.035],
            [sign * 0.432, 0.74, 0.064],
            [sign * 0.448, 0.52, 0.028],
          ],
          muscleBellProfile(0.048, 0.044, 0.48, 0.25),
          18,
          12
        ),
        bicepsShort: createLoftedAnatomyGeometry(
          [
            [sign * 0.348, 0.94, 0.044],
            [sign * 0.398, 0.74, 0.058],
            [sign * 0.436, 0.52, 0.024],
          ],
          muscleBellProfile(0.042, 0.038, 0.46, 0.25),
          18,
          12
        ),
        triceps: createLoftedAnatomyGeometry(
          [
            [sign * 0.37, 0.935, -0.062],
            [sign * 0.422, 0.74, -0.082],
            [sign * 0.438, 0.52, -0.038],
          ],
          muscleBellProfile(0.054, 0.046, 0.38, 0.26),
          18,
          12
        ),
        brachioradialis: createLoftedAnatomyGeometry(
          [
            [sign * 0.448, 0.58, 0.018],
            [sign * 0.506, 0.41, 0.046],
            [sign * 0.518, 0.17, 0.048],
          ],
          muscleBellProfile(0.044, 0.037, 0.34, 0.24),
          18,
          12
        ),
        externalOblique: createLoftedAnatomyGeometry(
          [
            [sign * 0.25, 0.65, 0.052],
            [sign * 0.215, 0.38, 0.092],
            [sign * 0.175, 0.09, 0.108],
          ],
          muscleBellProfile(0.056, 0.042, 0.44, 0.42),
          16,
          10
        ),
        latUpper: createLoftedAnatomyGeometry(
          [
            [sign * 0.04, 0.72, -0.155],
            [sign * 0.245, 0.78, -0.148],
            [sign * 0.375, 0.89, -0.038],
          ],
          muscleBellProfile(0.094, 0.034, 0.48, 0.28),
          16,
          10
        ),
        latLower: createLoftedAnatomyGeometry(
          [
            [sign * 0.058, 0.36, -0.142],
            [sign * 0.22, 0.62, -0.148],
            [sign * 0.365, 0.87, -0.028],
          ],
          muscleBellProfile(0.088, 0.032, 0.5, 0.26),
          16,
          10
        ),
        gluteMax: createLoftedAnatomyGeometry(
          [
            [sign * 0.06, 0.08, -0.128],
            [sign * 0.175, -0.06, -0.156],
            [sign * 0.245, -0.20, -0.068],
          ],
          muscleBellProfile(0.095, 0.068, 0.5, 0.34),
          16,
          12
        ),
        rectusFemoris: createLoftedAnatomyGeometry(
          [
            [sign * 0.185, -0.05, 0.098],
            [sign * 0.198, -0.44, 0.132],
            [sign * 0.19, -0.84, 0.082],
          ],
          muscleBellProfile(0.062, 0.054, 0.44, 0.24),
          18,
          12
        ),
        vastusLateralis: createLoftedAnatomyGeometry(
          [
            [sign * 0.258, -0.14, 0.022],
            [sign * 0.285, -0.48, 0.048],
            [sign * 0.228, -0.85, 0.054],
          ],
          muscleBellProfile(0.072, 0.065, 0.42, 0.26),
          18,
          12
        ),
        vastusMedialis: createLoftedAnatomyGeometry(
          [
            [sign * 0.148, -0.26, 0.048],
            [sign * 0.132, -0.58, 0.076],
            [sign * 0.156, -0.85, 0.068],
          ],
          muscleBellProfile(0.058, 0.052, 0.62, 0.28),
          18,
          12
        ),
        gastrocMedial: createLoftedAnatomyGeometry(
          [
            [sign * 0.162, -0.90, -0.028],
            [sign * 0.154, -1.14, -0.084],
            [sign * 0.184, -1.42, -0.054],
          ],
          muscleBellProfile(0.050, 0.046, 0.42, 0.24),
          18,
          12
        ),
        gastrocLateral: createLoftedAnatomyGeometry(
          [
            [sign * 0.214, -0.90, -0.028],
            [sign * 0.232, -1.12, -0.076],
            [sign * 0.194, -1.42, -0.054],
          ],
          muscleBellProfile(0.046, 0.044, 0.4, 0.24),
          18,
          12
        ),
        achillesTendon: createLoftedAnatomyGeometry(
          [
            [sign * 0.188, -1.34, -0.054],
            [sign * 0.188, -1.52, -0.048],
            [sign * 0.188, -1.68, -0.038],
          ],
          (t) => [0.018 * (1 - t * 0.22), 0.014 * (1 - t * 0.15)],
          12,
          8
        ),
        tibialisAnterior: createLoftedAnatomyGeometry(
          [
            [sign * 0.214, -0.98, 0.036],
            [sign * 0.218, -1.24, 0.058],
            [sign * 0.198, -1.56, 0.044],
          ],
          muscleBellProfile(0.035, 0.032, 0.36, 0.22),
          16,
          10
        ),
      };
    });
  }, []);

  return (
    <group name="muscles_600_system">
      {/* 1. 34 Sculpted Gigachad Hero Muscles (Bilateral) */}
      {heroGeos.map((h) => (
        <React.Fragment key={`hero-musc-${h.side}`}>
          <AnatomyPart
            id={`pectoralis_major_${h.side}`}
            baseColor="#c45047"
            textureKind="muscle"
            roughness={0.48}
            clearcoat={0.18}
            clippingPlanes={clippingPlanes}
          >
            {(mat) => (
              <group>
                <mesh geometry={h.pecClavicular}>
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                <mesh geometry={h.pecSternoUpper}>
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                <mesh geometry={h.pecSternoLower}>
                  <meshPhysicalMaterial {...mat} />
                </mesh>
              </group>
            )}
          </AnatomyPart>

          <AnatomyPart
            id={`sternocleidomastoid_${h.side}`}
            baseColor="#ba4840"
            textureKind="muscle"
            roughness={0.48}
            clearcoat={0.18}
            clippingPlanes={clippingPlanes}
          >
            {(mat) => (
              <mesh geometry={h.scm}>
                <meshPhysicalMaterial {...mat} />
              </mesh>
            )}
          </AnatomyPart>

          <AnatomyPart
            id={`deltoid_${h.side}`}
            baseColor="#bc473f"
            textureKind="muscle"
            roughness={0.48}
            clearcoat={0.18}
            clippingPlanes={clippingPlanes}
          >
            {(mat) => (
              <group>
                <mesh geometry={h.deltAnt}>
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                <mesh geometry={h.deltLat}>
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                <mesh geometry={h.deltPost}>
                  <meshPhysicalMaterial {...mat} />
                </mesh>
              </group>
            )}
          </AnatomyPart>

          <AnatomyPart
            id={`trapezius_${h.side}`}
            baseColor="#b2423a"
            textureKind="muscle"
            roughness={0.5}
            clearcoat={0.16}
            clippingPlanes={clippingPlanes}
          >
            {(mat) => (
              <group>
                <mesh geometry={h.trapeziusUpper}>
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                <mesh geometry={h.trapeziusMidLower}>
                  <meshPhysicalMaterial {...mat} />
                </mesh>
              </group>
            )}
          </AnatomyPart>

          <AnatomyPart
            id={`biceps_brachii_${h.side}`}
            baseColor="#c14d45"
            textureKind="muscle"
            roughness={0.48}
            clearcoat={0.18}
            clippingPlanes={clippingPlanes}
          >
            {(mat) => (
              <group>
                <mesh geometry={h.bicepsLong}>
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                <mesh geometry={h.bicepsShort}>
                  <meshPhysicalMaterial {...mat} />
                </mesh>
              </group>
            )}
          </AnatomyPart>

          <AnatomyPart
            id={`triceps_brachii_${h.side}`}
            baseColor="#ae413a"
            textureKind="muscle"
            roughness={0.5}
            clearcoat={0.16}
            clippingPlanes={clippingPlanes}
          >
            {(mat) => (
              <mesh geometry={h.triceps}>
                <meshPhysicalMaterial {...mat} />
              </mesh>
            )}
          </AnatomyPart>

          <AnatomyPart
            id={`brachioradialis_${h.side}`}
            baseColor="#b6463e"
            textureKind="muscle"
            roughness={0.48}
            clearcoat={0.18}
            clippingPlanes={clippingPlanes}
          >
            {(mat) => (
              <mesh geometry={h.brachioradialis}>
                <meshPhysicalMaterial {...mat} />
              </mesh>
            )}
          </AnatomyPart>

          <AnatomyPart
            id={`rectus_abdominis_${h.side}`}
            baseColor="#bd4a42"
            textureKind="muscle"
            roughness={0.5}
            clearcoat={0.16}
            clippingPlanes={clippingPlanes}
          >
            {(mat) => (
              <group>
                {h.side === 'l' && (
                  <mesh position={[0, 0.34, 0.172]}>
                    <boxGeometry args={[0.016, 0.56, 0.014]} />
                    <meshPhysicalMaterial
                      {...mat}
                      color="#e5ded3"
                      map={tendonTex.map}
                      bumpMap={tendonTex.bumpMap}
                      roughness={0.38}
                    />
                  </mesh>
                )}
                {[0.55, 0.43, 0.31, 0.17].map((y, row) => (
                  <mesh
                    key={row}
                    position={[h.sign * 0.064, y, 0.174 - row * 0.005]}
                    scale={[1.05, row === 3 ? 1.32 : 0.92, 0.50]}
                  >
                    <sphereGeometry args={[0.058, 16, 14]} />
                    <meshPhysicalMaterial {...mat} />
                  </mesh>
                ))}
              </group>
            )}
          </AnatomyPart>

          <AnatomyPart
            id={`external_oblique_${h.side}`}
            baseColor="#ae423b"
            textureKind="muscle"
            roughness={0.5}
            clearcoat={0.16}
            clippingPlanes={clippingPlanes}
          >
            {(mat) => (
              <mesh geometry={h.externalOblique}>
                <meshPhysicalMaterial {...mat} />
              </mesh>
            )}
          </AnatomyPart>

          <AnatomyPart
            id={`serratus_anterior_${h.side}`}
            baseColor="#b4463f"
            textureKind="muscle"
            roughness={0.5}
            clearcoat={0.16}
            clippingPlanes={clippingPlanes}
          >
            {(mat) => (
              <group>
                {[0.72, 0.66, 0.60].map((sy, si) => (
                  <mesh
                    key={si}
                    position={[h.sign * 0.255, sy, 0.045 + si * 0.012]}
                    rotation={[0.25, h.sign * -0.4, h.sign * 0.42]}
                    scale={[1.4, 0.45, 0.65]}
                  >
                    <capsuleGeometry args={[0.016, 0.055, 6, 8]} />
                    <meshPhysicalMaterial {...mat} />
                  </mesh>
                ))}
              </group>
            )}
          </AnatomyPart>

          <AnatomyPart
            id={`latissimus_dorsi_${h.side}`}
            baseColor="#ae413a"
            textureKind="muscle"
            roughness={0.52}
            clearcoat={0.14}
            clippingPlanes={clippingPlanes}
          >
            {(mat) => (
              <group>
                <mesh geometry={h.latUpper}>
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                <mesh geometry={h.latLower}>
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                {h.side === 'l' && (
                  <mesh position={[0, 0.24, -0.132]} rotation={[0.06, 0, Math.PI / 4]} scale={[1, 1.4, 0.2]}>
                    <boxGeometry args={[0.14, 0.14, 0.04]} />
                    <meshPhysicalMaterial
                      {...mat}
                      color="#e5dfd5"
                      map={tendonTex.map}
                      roughness={0.4}
                    />
                  </mesh>
                )}
              </group>
            )}
          </AnatomyPart>

          <AnatomyPart
            id={`gluteus_maximus_${h.side}`}
            baseColor="#b7473f"
            textureKind="muscle"
            roughness={0.5}
            clearcoat={0.16}
            clippingPlanes={clippingPlanes}
          >
            {(mat) => (
              <mesh geometry={h.gluteMax}>
                <meshPhysicalMaterial {...mat} />
              </mesh>
            )}
          </AnatomyPart>

          <AnatomyPart
            id={`rectus_femoris_${h.side}`}
            baseColor="#c24d45"
            textureKind="muscle"
            roughness={0.48}
            clearcoat={0.18}
            clippingPlanes={clippingPlanes}
          >
            {(mat) => (
              <mesh geometry={h.rectusFemoris}>
                <meshPhysicalMaterial {...mat} />
              </mesh>
            )}
          </AnatomyPart>

          <AnatomyPart
            id={`vastus_lateralis_${h.side}`}
            baseColor="#ba4840"
            textureKind="muscle"
            roughness={0.48}
            clearcoat={0.18}
            clippingPlanes={clippingPlanes}
          >
            {(mat) => (
              <mesh geometry={h.vastusLateralis}>
                <meshPhysicalMaterial {...mat} />
              </mesh>
            )}
          </AnatomyPart>

          <AnatomyPart
            id={`vastus_medialis_${h.side}`}
            baseColor="#c24d45"
            textureKind="muscle"
            roughness={0.48}
            clearcoat={0.18}
            clippingPlanes={clippingPlanes}
          >
            {(mat) => (
              <mesh geometry={h.vastusMedialis}>
                <meshPhysicalMaterial {...mat} />
              </mesh>
            )}
          </AnatomyPart>

          <AnatomyPart
            id={`gastrocnemius_${h.side}`}
            baseColor="#b9473f"
            textureKind="muscle"
            roughness={0.48}
            clearcoat={0.18}
            clippingPlanes={clippingPlanes}
          >
            {(mat) => (
              <group>
                <mesh geometry={h.gastrocMedial}>
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                <mesh geometry={h.gastrocLateral}>
                  <meshPhysicalMaterial {...mat} />
                </mesh>
                <mesh geometry={h.achillesTendon}>
                  <meshPhysicalMaterial
                    {...mat}
                    color="#ebe5da"
                    map={tendonTex.map}
                    bumpMap={tendonTex.bumpMap}
                    roughness={0.32}
                    clearcoat={0.3}
                  />
                </mesh>
              </group>
            )}
          </AnatomyPart>

          <AnatomyPart
            id={`tibialis_anterior_${h.side}`}
            baseColor="#ad4039"
            textureKind="muscle"
            roughness={0.48}
            clearcoat={0.18}
            clippingPlanes={clippingPlanes}
          >
            {(mat) => (
              <mesh geometry={h.tibialisAnterior}>
                <meshPhysicalMaterial {...mat} />
              </mesh>
            )}
          </AnatomyPart>
        </React.Fragment>
      ))}

      {/* 2. Remaining 566 Muscles via Depth-Layered InstancedMesh Batches */}
      {batches.map((b) => (
        <InstancedMuscleBatch
          key={b.key}
          specs={b.specs}
          geometry={sharedGeos[b.shape]}
          layerDepth={b.layerDepth}
          clippingPlanes={clippingPlanes}
        />
      ))}
    </group>
  );
};
