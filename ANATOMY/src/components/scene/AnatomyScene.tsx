import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Grid, OrbitControls, ContactShadows, Environment, Lightformer } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { ANATOMY_DATA } from '../../data/anatomyData';
import { useAnatomyStore } from '../../store/useAnatomyStore';
import { ProceduralBody } from './ProceduralBody';
import { GltfModelLoader } from './GltfModelLoader';
import { anchorRegistry } from './AnchorRegistry';

/**
 * Fully free-moving 3D anatomical camera rig:
 * - Left-drag: unrestricted 360° orbit around target
 * - Right-drag / Shift+drag / Middle-drag: free screen-space 3D panning (up/down/left/right)
 * - Scroll wheel: deep zoom from full-body overview down to 3mm ear ossicles (minDistance 0.12)
 * - WASD / Arrow keys + Q/E (or C/Space): smooth 6-DOF free-fly navigation (Shift boosts speed)
 */
const CameraRig: React.FC = () => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const cameraRequest = useAnatomyStore((s) => s.cameraRequest);
  const zoomDistance = useAnatomyStore((s) => s.zoomDistance);
  const zoomRequestNonce = useAnatomyStore((s) => s.zoomRequestNonce);
  const syncZoomDistance = useAnatomyStore((s) => s.syncZoomDistance);

  const isLerpingRef = useRef(false);
  const goalPosRef = useRef(new THREE.Vector3(0, 0.12, 4.4));
  const goalTargetRef = useRef(new THREE.Vector3(0, 0.05, 0));
  const isUserDraggingRef = useRef(false);
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const lastSyncRef = useRef(zoomDistance);

  const forwardVec = useMemo(() => new THREE.Vector3(), []);
  const rightVec = useMemo(() => new THREE.Vector3(), []);
  const upVec = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const moveDelta = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (!cameraRequest) return;
    goalPosRef.current.set(...cameraRequest.position);
    goalTargetRef.current.set(...cameraRequest.target);
    isLerpingRef.current = true;
  }, [cameraRequest]);

  // Only zoom-lerp when triggered explicitly by BottomBar zoom slider / +/- buttons
  useEffect(() => {
    if (zoomRequestNonce === 0 || !controlsRef.current) return;
    const target = controlsRef.current.target.clone();
    const dir = camera.position.clone().sub(target);
    if (dir.lengthSq() < 0.0001) dir.set(0, 0, 1);
    dir.normalize().multiplyScalar(zoomDistance);
    goalPosRef.current.copy(target.clone().add(dir));
    goalTargetRef.current.copy(target);
    isLerpingRef.current = true;
  }, [zoomRequestNonce, zoomDistance, camera]);

  // Free-fly WASD / Arrow / Q-E keyboard listener
  useEffect(() => {
    const isTypingTarget = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      const key = e.key.toLowerCase();
      if (
        ['w', 'a', 's', 'd', 'q', 'e', 'c', ' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(
          key
        )
      ) {
        pressedKeysRef.current.add(key);
        if (key !== 'shift') {
          isLerpingRef.current = false;
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeysRef.current.delete(e.key.toLowerCase());
    };

    const onBlur = () => pressedKeysRef.current.clear();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    // 1. Free-fly keyboard navigation (moves both camera and orbit pivot together)
    const keys = pressedKeysRef.current;
    if (keys.size > 0) {
      const distScale = Math.max(0.45, Math.min(3.5, camera.position.distanceTo(controls.target) * 0.6));
      const boost = keys.has('shift') ? 2.2 : 1.0;
      const speed = 2.0 * distScale * boost * Math.min(delta, 0.05);

      camera.getWorldDirection(forwardVec).normalize();
      rightVec.crossVectors(forwardVec, upVec).normalize();
      moveDelta.set(0, 0, 0);

      if (keys.has('w') || keys.has('arrowup')) moveDelta.addScaledVector(forwardVec, speed);
      if (keys.has('s') || keys.has('arrowdown')) moveDelta.addScaledVector(forwardVec, -speed);
      if (keys.has('d') || keys.has('arrowright')) moveDelta.addScaledVector(rightVec, speed);
      if (keys.has('a') || keys.has('arrowleft')) moveDelta.addScaledVector(rightVec, -speed);
      if (keys.has('e') || keys.has(' ')) moveDelta.addScaledVector(upVec, speed);
      if (keys.has('q') || keys.has('c')) moveDelta.addScaledVector(upVec, -speed);

      if (moveDelta.lengthSq() > 0) {
        camera.position.add(moveDelta);
        controls.target.add(moveDelta);
        controls.update();
      }
    }

    // 2. Smooth preset / search-focus lerping
    if (isLerpingRef.current && !isUserDraggingRef.current) {
      const t = 1 - Math.exp(-delta * 6.5);
      camera.position.lerp(goalPosRef.current, t);
      controls.target.lerp(goalTargetRef.current, t);
      controls.update();

      if (
        camera.position.distanceTo(goalPosRef.current) < 0.01 &&
        controls.target.distanceTo(goalTargetRef.current) < 0.01
      ) {
        isLerpingRef.current = false;
      }
    } else if (!isLerpingRef.current) {
      const dist = Number(camera.position.distanceTo(controls.target).toFixed(2));
      if (Math.abs(dist - lastSyncRef.current) > 0.1) {
        lastSyncRef.current = dist;
        syncZoomDistance(Math.min(12, Math.max(0.2, dist)));
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      enablePan
      screenSpacePanning
      enableRotate
      enableZoom
      panSpeed={1.15}
      zoomSpeed={1.25}
      rotateSpeed={0.95}
      minDistance={0.12}
      maxDistance={24}
      minPolarAngle={0}
      maxPolarAngle={Math.PI}
      target={[0, 0.05, 0]}
      onStart={() => {
        isUserDraggingRef.current = true;
        isLerpingRef.current = false;
      }}
      onEnd={() => {
        isUserDraggingRef.current = false;
      }}
    />
  );
};

/**
 * Projects 3D anatomical anchor positions into 2D screen coordinates every frame
 * so floating pop-up cards maintain accurate SVG leader lines during rotation/zoom.
 */
const AnchorProjector: React.FC = () => {
  const { camera, size } = useThree();
  const vec = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    for (let i = 0; i < ANATOMY_DATA.length; i++) {
      const item = ANATOMY_DATA[i];
      const world = anchorRegistry.getWorldOverride(item.id) ?? item.anchor;
      vec.set(world[0], world[1], world[2]);
      vec.project(camera);

      const x = (vec.x * 0.5 + 0.5) * size.width;
      const y = (-vec.y * 0.5 + 0.5) * size.height;
      const visible = vec.z >= -1 && vec.z <= 1;
      anchorRegistry.setScreenPosition(item.id, { x, y, visible });
    }
  });

  return null;
};

const ClippingPlaneGuide: React.FC<{ axis: 'none' | 'y' | 'x' | 'z'; offset: number }> = ({
  axis,
  offset,
}) => {
  if (axis === 'none') return null;

  const position: [number, number, number] =
    axis === 'y' ? [0, offset, 0] : axis === 'x' ? [offset, 0.05, 0] : [0, 0.05, offset];
  const rotation: [number, number, number] =
    axis === 'y' ? [-Math.PI / 2, 0, 0] : axis === 'x' ? [0, Math.PI / 2, 0] : [0, 0, 0];

  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <ringGeometry args={[0.78, 0.81, 48]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.55} side={THREE.DoubleSide} />
      </mesh>
      <mesh>
        <planeGeometry args={[1.6, 1.6]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.05} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

export const AnatomyScene: React.FC = () => {
  const clippingAxis = useAnatomyStore((s) => s.clippingAxis);
  const clippingOffset = useAnatomyStore((s) => s.clippingOffset);
  const modelMode = useAnatomyStore((s) => s.modelMode);
  const customGlbUrl = useAnatomyStore((s) => s.customGlbUrl);

  const clippingPlanes = useMemo(() => {
    if (clippingAxis === 'none') return [];
    const normal =
      clippingAxis === 'y'
        ? new THREE.Vector3(0, -1, 0)
        : clippingAxis === 'x'
        ? new THREE.Vector3(-1, 0, 0)
        : new THREE.Vector3(0, 0, -1);
    return [new THREE.Plane(normal, clippingOffset)];
  }, [clippingAxis, clippingOffset]);

  const activeGlbUrl = customGlbUrl ?? '/models/anatomy.glb';

  return (
    <div className="absolute inset-0 z-0">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 0.12, 4.4], fov: 40, near: 0.02, far: 80 }}
        gl={{
          antialias: true,
          localClippingEnabled: true,
          alpha: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
      >
        {/* Procedural Medical Studio Reflections (100% local, zero external HDRI fetch) */}
        <Environment resolution={256}>
          <Lightformer
            form="rect"
            intensity={2.2}
            color="#fff6ec"
            scale={[5, 8, 1]}
            position={[4, 3, 5]}
            target={[0, 0.2, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.5}
            color="#7dd3fc"
            scale={[6, 8, 1]}
            position={[-5, 2, -2]}
            target={[0, 0.2, 0]}
          />
          <Lightformer
            form="ring"
            intensity={1.2}
            color="#e0f2fe"
            scale={4}
            position={[0, 6, 1]}
            rotation={[Math.PI / 2, 0, 0]}
          />
        </Environment>

        {/* Three-point Medical Atlas Lighting */}
        <hemisphereLight args={['#dbeafe', '#0f172a', 0.45]} />
        <directionalLight position={[4.5, 6.2, 5.5]} intensity={1.55} color="#fff7ed" castShadow />
        <directionalLight position={[-4.8, 3.2, -3.2]} intensity={0.85} color="#38bdf8" />
        <directionalLight position={[0, -2.5, 3.5]} intensity={0.35} color="#93c5fd" />

        {/* 3D Model: Custom GLB with automatic fallback to Procedural Rig */}
        {modelMode === 'glb' ? (
          <GltfModelLoader
            url={activeGlbUrl}
            clippingPlanes={clippingPlanes}
            fallback={<ProceduralBody clippingPlanes={clippingPlanes} />}
          />
        ) : (
          <ProceduralBody clippingPlanes={clippingPlanes} />
        )}

        <ClippingPlaneGuide axis={clippingAxis} offset={clippingOffset} />

        {/* Subtle Dark Medical Atlas Floor Grid & Glow Ring */}
        <group position={[0, -1.76, 0]}>
          <Grid
            args={[18, 18]}
            cellSize={0.45}
            cellThickness={0.65}
            cellColor="#1e3a5f"
            sectionSize={1.8}
            sectionThickness={1.1}
            sectionColor="#22d3ee"
            fadeDistance={12}
            fadeStrength={2.2}
            infiniteGrid
          />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
            <ringGeometry args={[0.58, 0.62, 64]} />
            <meshBasicMaterial color="#22d3ee" transparent opacity={0.28} />
          </mesh>
          <ContactShadows
            position={[0, 0.01, 0]}
            opacity={0.5}
            scale={4.2}
            blur={2.2}
            far={2.6}
            color="#020617"
          />
        </group>

        <CameraRig />
        <AnchorProjector />
      </Canvas>
    </div>
  );
};
