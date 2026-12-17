export interface ProjectedAnchor {
  x: number;
  y: number;
  visible: boolean;
}

/**
 * High-frequency 3D->2D projected anchor coordinates store.
 * Kept outside React state so 60fps OrbitControls movement updates SVG leader lines
 * directly via requestAnimationFrame with zero React re-renders.
 */
class AnchorRegistryImpl {
  private screenPositions = new Map<string, ProjectedAnchor>();
  private worldOverrides = new Map<string, [number, number, number]>();

  setScreenPosition(id: string, pos: ProjectedAnchor) {
    this.screenPositions.set(id, pos);
  }

  getScreenPosition(id: string): ProjectedAnchor | undefined {
    return this.screenPositions.get(id);
  }

  setWorldOverride(id: string, worldPos: [number, number, number]) {
    this.worldOverrides.set(id, worldPos);
  }

  clearWorldOverrides() {
    this.worldOverrides.clear();
  }

  getWorldOverride(id: string): [number, number, number] | undefined {
    return this.worldOverrides.get(id);
  }
}

export const anchorRegistry = new AnchorRegistryImpl();
