import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeEvent } from '@react-three/fiber';
import { ANATOMY_BY_ID } from '../../data/anatomyData';
import { SHELL_BONE_IDS } from '../../data/bones206';
import { useAnatomyStore } from '../../store/useAnatomyStore';
import { AnatomyTextureKind, getAnatomyTextures } from './anatomyTextures';

export interface AnatomyMaterialProps {
  color: string;
  map?: THREE.Texture;
  bumpMap?: THREE.Texture;
  bumpScale?: number;
  emissive: string;
  emissiveIntensity: number;
  transparent: boolean;
  opacity: number;
  depthWrite: boolean;
  clippingPlanes: THREE.Plane[];
  clipShadows: boolean;
  side: THREE.Side;
  roughness: number;
  metalness: number;
  clearcoat: number;
  clearcoatRoughness: number;
}

interface AnatomyPartProps {
  id: string;
  clippingPlanes: THREE.Plane[];
  children: (matProps: AnatomyMaterialProps) => React.ReactNode;
  baseColor: string;
  textureKind?: AnatomyTextureKind;
  roughness?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  forceOpaque?: boolean;
}

export const AnatomyPart: React.FC<AnatomyPartProps> = ({
  id,
  clippingPlanes,
  children,
  baseColor,
  textureKind,
  roughness = 0.45,
  clearcoat = 0.12,
  clearcoatRoughness = 0.35,
  forceOpaque = false,
}) => {
  const structure = ANATOMY_BY_ID[id];
  const visible = useAnatomyStore((s) => (structure ? s.visibleSystems[structure.system] : false));
  const dissectionDepth = useAnatomyStore((s) => s.dissectionDepth);
  const layerOpacity = useAnatomyStore((s) => s.layerOpacity);
  const hoveredId = useAnatomyStore((s) => s.hoveredId);
  const selectedId = useAnatomyStore((s) => s.selectedId);
  const openCards = useAnatomyStore((s) => s.openCards);
  const setHoveredId = useAnatomyStore((s) => s.setHoveredId);
  const selectStructure = useAnatomyStore((s) => s.selectStructure);
  const quiz = useAnatomyStore((s) => s.quiz);

  const textures = useMemo(() => {
    if (!textureKind) return null;
    return getAnatomyTextures(textureKind);
  }, [textureKind]);

  const isOpen = openCards.some((c) => c.id === id);
  const isHovered = hoveredId === id;
  const isSelected = selectedId === id || isOpen;
  const isQuizHinted = quiz.active && quiz.showHint && quiz.targetId === id;

  const isVisible = Boolean(structure && visible && structure.layerDepth >= dissectionDepth);

  // Outer layers (muscular / depth 1-2) respond directly to the Opacity slider so deeper bones & organs show through.
  const computedOpacity = useMemo(() => {
    if (!structure) return 1;
    if (forceOpaque) return 1;
    if (structure.system === 'muscular' || structure.layerDepth <= 2) {
      return isHovered || isSelected ? Math.min(1, layerOpacity + 0.24) : layerOpacity;
    }
    if (SHELL_BONE_IDS.has(id) && layerOpacity < 0.55) {
      return isHovered || isSelected ? 1 : Math.max(0.24, layerOpacity + 0.18);
    }
    return 1;
  }, [structure, forceOpaque, layerOpacity, isHovered, isSelected, id]);

  if (!isVisible || !structure) return null;

  const accentHex = structure.accent === 'amber' ? '#f59e0b' : '#22d3ee';
  const emissive = isQuizHinted
    ? '#22d3ee'
    : isSelected
    ? accentHex
    : isHovered
    ? '#38bdf8'
    : '#000000';
  const emissiveIntensity = isQuizHinted ? 0.72 : isSelected ? 0.36 : isHovered ? 0.28 : 0;

  const transparent = computedOpacity < 0.99;

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHoveredId(id);
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (useAnatomyStore.getState().hoveredId === id) {
      setHoveredId(null);
    }
    document.body.style.cursor = 'auto';
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    selectStructure(id);
  };

  return (
    <group
      name={structure.meshName}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      {children({
        color: baseColor,
        map: textures?.map,
        bumpMap: textures?.bumpMap,
        bumpScale: textures?.bumpScale,
        emissive,
        emissiveIntensity,
        transparent,
        opacity: computedOpacity,
        depthWrite: !transparent || computedOpacity > 0.65,
        clippingPlanes,
        clipShadows: true,
        side: clippingPlanes.length > 0 ? THREE.DoubleSide : THREE.FrontSide,
        roughness,
        metalness: 0.03,
        clearcoat,
        clearcoatRoughness,
      })}
    </group>
  );
};
