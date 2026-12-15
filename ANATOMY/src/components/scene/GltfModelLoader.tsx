import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ThreeEvent } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { resolveMeshToStructure } from '../../data/anatomyData';
import { useAnatomyStore } from '../../store/useAnatomyStore';
import { anchorRegistry } from './AnchorRegistry';

interface GltfModelContentProps {
  url: string;
  clippingPlanes: THREE.Plane[];
}

/**
 * Loads a custom Z-Anatomy / BodyParts3D / Blender `.glb` model, auto-normalizes scale,
 * raycasts named meshes against `anatomyData.ts`, and supports layer toggling, opacity,
 * dissection depth, clipping planes, and emissive hover/selection highlights.
 */
const GltfModelContent: React.FC<GltfModelContentProps> = ({ url, clippingPlanes }) => {
  const { scene } = useGLTF(url);
  const visibleSystems = useAnatomyStore((s) => s.visibleSystems);
  const dissectionDepth = useAnatomyStore((s) => s.dissectionDepth);
  const layerOpacity = useAnatomyStore((s) => s.layerOpacity);
  const hoveredId = useAnatomyStore((s) => s.hoveredId);
  const selectedId = useAnatomyStore((s) => s.selectedId);
  const openCards = useAnatomyStore((s) => s.openCards);
  const setHoveredId = useAnatomyStore((s) => s.setHoveredId);
  const selectStructure = useAnatomyStore((s) => s.selectStructure);

  const { clonedScene, meshMap } = useMemo(() => {
    const clone = scene.clone(true);
    const map = new Map<THREE.Mesh, string>();

    // Auto-normalize size to ~3.4 units tall centered on floor y = -1.75
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = 3.4 / maxDim;
    clone.scale.setScalar(scale);
    clone.position.set(-center.x * scale, -box.min.y * scale - 1.75, -center.z * scale);
    clone.updateMatrixWorld(true);

    anchorRegistry.clearWorldOverrides();

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        // Clone materials per mesh so emissive highlight and opacity don't bleed across siblings
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) => m.clone());
        } else if (mesh.material) {
          mesh.material = mesh.material.clone();
        }
        const matched = resolveMeshToStructure(mesh.name || mesh.parent?.name || '');
        if (matched) {
          map.set(mesh, matched.id);
          const meshBox = new THREE.Box3().setFromObject(mesh);
          const meshCenter = new THREE.Vector3();
          meshBox.getCenter(meshCenter);
          anchorRegistry.setWorldOverride(matched.id, [meshCenter.x, meshCenter.y, meshCenter.z]);
        }
      }
    });

    return { clonedScene: clone, meshMap: map };
  }, [scene]);

  useEffect(() => {
    const openSet = new Set(openCards.map((c) => c.id));

    clonedScene.traverse((child) => {
      if (!(child as THREE.Mesh).isMesh) return;
      const mesh = child as THREE.Mesh;
      const structureId = meshMap.get(mesh);
      const structure = structureId ? resolveMeshToStructure(structureId) : undefined;

      const isVisible = structure
        ? visibleSystems[structure.system] && structure.layerDepth >= dissectionDepth
        : true;
      mesh.visible = isVisible;

      const isSelected = Boolean(structureId && (selectedId === structureId || openSet.has(structureId)));
      const isHovered = Boolean(structureId && hoveredId === structureId);

      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      materials.forEach((mat) => {
        if (!mat) return;
        mat.clippingPlanes = clippingPlanes;
        mat.clipShadows = true;
        mat.side = clippingPlanes.length > 0 ? THREE.DoubleSide : THREE.FrontSide;

        const isOuter = !structure || structure.system === 'muscular' || structure.layerDepth <= 2;
        const opacity = isOuter ? layerOpacity : 1;
        mat.transparent = opacity < 0.99;
        mat.opacity = opacity;

        if ('emissive' in mat && mat.emissive instanceof THREE.Color) {
          if (isSelected) {
            mat.emissive.set(structure?.accent === 'amber' ? '#f59e0b' : '#22d3ee');
            (mat as THREE.MeshStandardMaterial).emissiveIntensity = 0.45;
          } else if (isHovered) {
            mat.emissive.set('#38bdf8');
            (mat as THREE.MeshStandardMaterial).emissiveIntensity = 0.35;
          } else {
            mat.emissive.set('#000000');
            (mat as THREE.MeshStandardMaterial).emissiveIntensity = 0;
          }
        }
        mat.needsUpdate = true;
      });
    });
  }, [clonedScene, meshMap, visibleSystems, dissectionDepth, layerOpacity, hoveredId, selectedId, openCards, clippingPlanes]);

  useEffect(() => {
    return () => {
      anchorRegistry.clearWorldOverrides();
    };
  }, [url]);

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const id = meshMap.get(e.object as THREE.Mesh);
    if (id) {
      setHoveredId(id);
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
    const id = meshMap.get(e.object as THREE.Mesh);
    if (id) {
      selectStructure(id);
    }
  };

  return (
    <primitive
      object={clonedScene}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    />
  );
};

interface ErrorBoundaryState {
  hasError: boolean;
}

class GlbErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export const GltfModelLoader: React.FC<{
  url: string;
  clippingPlanes: THREE.Plane[];
  fallback: React.ReactNode;
}> = ({ url, clippingPlanes, fallback }) => {
  return (
    <GlbErrorBoundary fallback={fallback}>
      <React.Suspense fallback={fallback}>
        <GltfModelContent url={url} clippingPlanes={clippingPlanes} />
      </React.Suspense>
    </GlbErrorBoundary>
  );
};
