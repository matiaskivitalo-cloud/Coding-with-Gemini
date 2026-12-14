import React from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Layers2 } from 'lucide-react';
import { CameraPreset, useAnatomyStore } from '../../store/useAnatomyStore';

const PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'anterior', label: 'Anterior' },
  { id: 'posterior', label: 'Posterior' },
  { id: 'lateral', label: 'Lateral' },
  { id: 'superior', label: 'Superior' },
];

export const BottomBar: React.FC = () => {
  const cameraPreset = useAnatomyStore((s) => s.cameraPreset);
  const setCameraPreset = useAnatomyStore((s) => s.setCameraPreset);
  const zoomDistance = useAnatomyStore((s) => s.zoomDistance);
  const setZoomDistance = useAnatomyStore((s) => s.setZoomDistance);
  const resetView = useAnatomyStore((s) => s.resetView);
  const openCardsCount = useAnatomyStore((s) => s.openCards.length);
  const closeAllCards = useAnatomyStore((s) => s.closeAllCards);

  const minDist = 0.25;
  const maxDist = 10.0;
  const clamped = Math.min(maxDist, Math.max(minDist, zoomDistance));
  const zoomPercent = Math.round(((maxDist - clamped) / (maxDist - minDist)) * 100);

  return (
    <footer className="pointer-events-none fixed bottom-3.5 left-0 right-0 z-30 flex flex-col items-center gap-1.5 px-4">
      <div className="glass-panel pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl px-3 py-2">
        {/* Camera View Presets */}
        <div className="flex items-center gap-1">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setCameraPreset(preset.id)}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                cameraPreset === preset.id
                  ? 'border border-cyan-400/60 bg-cyan-500/20 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.2)]'
                  : 'border border-transparent text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="hidden h-5 w-px bg-slate-700/70 sm:block" />

        {/* Zoom Slider */}
        <div className="flex items-center gap-2 px-1">
          <button
            type="button"
            onClick={() => setZoomDistance(Math.min(maxDist, zoomDistance + 0.6))}
            className="text-slate-400 hover:text-cyan-300"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <input
            type="range"
            min={minDist}
            max={maxDist}
            step={0.05}
            value={maxDist + minDist - clamped}
            onChange={(e) => setZoomDistance(maxDist + minDist - parseFloat(e.target.value))}
            className="atlas-slider w-24 sm:w-32"
            aria-label="Zoom level"
          />
          <button
            type="button"
            onClick={() => setZoomDistance(Math.max(minDist, zoomDistance - 0.5))}
            className="text-slate-400 hover:text-cyan-300"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <span className="hidden w-9 text-right font-mono text-[10px] text-slate-400 sm:inline">
            {Math.max(0, Math.min(100, zoomPercent))}%
          </span>
        </div>

        <div className="h-5 w-px bg-slate-700/70" />

        {/* Reset View */}
        <button
          type="button"
          onClick={resetView}
          className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/70 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-200"
          title="Reset camera and clipping plane"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Reset</span>
        </button>

        {openCardsCount > 0 && (
          <button
            type="button"
            onClick={closeAllCards}
            className="flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-800/70 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-rose-400/50 hover:text-rose-200"
            title="Close all open pop-up cards"
          >
            <Layers2 className="h-3.5 w-3.5" />
            <span>Close ({openCardsCount})</span>
          </button>
        )}
      </div>

      <div className="hidden rounded-full bg-slate-950/60 px-3 py-0.5 text-[10px] text-slate-400 backdrop-blur sm:block">
        Kierto / Orbit: Left-Drag · Liuku / Pan: Right-Drag / Shift+Drag · Zoom: Scroll · Vapaa lento / Free Fly: W A S D / Q E
      </div>
    </footer>
  );
};
