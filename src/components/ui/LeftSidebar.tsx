import React from 'react';
import {
  Bone,
  Dumbbell,
  HeartPulse,
  Brain,
  Wind,
  Utensils,
  Droplets,
  ShieldPlus,
  Scissors,
} from 'lucide-react';
import { ANATOMY_SYSTEMS, AnatomySystem, TOTAL_BONES_COUNT, TOTAL_MUSCLES_COUNT } from '../../data/anatomyData';
import { ClippingAxis, useAnatomyStore } from '../../store/useAnatomyStore';

const SYSTEM_ICONS: Record<AnatomySystem, React.FC<{ className?: string }>> = {
  skeletal: Bone,
  muscular: Dumbbell,
  cardiovascular: HeartPulse,
  nervous: Brain,
  respiratory: Wind,
  digestive: Utensils,
  urinary: Droplets,
  lymphatic: ShieldPlus,
};

const DEPTH_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: 'Level 1 · Pinnallinen / Superficial',
  2: 'Level 2 · Keskitaso / Intermediate',
  3: 'Level 3 · Luusto & Elimet / Skeletal',
  4: 'Level 4 · Syvä ydin / Deep Core',
};

export const LeftSidebar: React.FC = () => {
  const visibleSystems = useAnatomyStore((s) => s.visibleSystems);
  const toggleSystem = useAnatomyStore((s) => s.toggleSystem);
  const setAllSystems = useAnatomyStore((s) => s.setAllSystems);
  const layerOpacity = useAnatomyStore((s) => s.layerOpacity);
  const setLayerOpacity = useAnatomyStore((s) => s.setLayerOpacity);
  const dissectionDepth = useAnatomyStore((s) => s.dissectionDepth);
  const setDissectionDepth = useAnatomyStore((s) => s.setDissectionDepth);
  const clippingAxis = useAnatomyStore((s) => s.clippingAxis);
  const setClippingAxis = useAnatomyStore((s) => s.setClippingAxis);
  const clippingOffset = useAnatomyStore((s) => s.clippingOffset);
  const setClippingOffset = useAnatomyStore((s) => s.setClippingOffset);

  return (
    <aside className="glass-panel pointer-events-auto fixed left-3.5 top-[72px] z-30 flex max-h-[calc(100vh-146px)] w-[252px] flex-col overflow-y-auto rounded-2xl p-3.5">
      {/* Header */}
      <div className="mb-2.5 flex items-center justify-between border-b border-slate-700/60 pb-2">
        <span className="text-[11px] font-bold tracking-widest text-slate-200 uppercase">
          JÄRJESTELMÄT / SYSTEMS
        </span>
        <div className="flex gap-1 text-[10px]">
          <button
            type="button"
            onClick={() => setAllSystems(true)}
            className="rounded px-1.5 py-0.5 text-cyan-300 hover:bg-cyan-500/15"
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setAllSystems(false)}
            className="rounded px-1.5 py-0.5 text-slate-400 hover:bg-slate-700/60 hover:text-slate-200"
          >
            None
          </button>
        </div>
      </div>

      {/* 8 System Toggle Switches */}
      <div className="space-y-1.5">
        {ANATOMY_SYSTEMS.map((sys) => {
          const Icon = SYSTEM_ICONS[sys.id];
          const active = visibleSystems[sys.id];
          return (
            <button
              key={sys.id}
              type="button"
              onClick={() => toggleSystem(sys.id)}
              className="group flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left transition hover:bg-slate-800/65"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <Icon
                  className="h-4 w-4 shrink-0 transition"
                  aria-hidden="true"
                />
                <span
                  className={`truncate text-xs transition ${
                    active ? 'font-medium text-slate-100' : 'text-slate-500'
                  }`}
                >
                  {sys.labelFi} / {sys.labelEn}
                  {sys.id === 'skeletal' && (
                    <span className="ml-1 font-mono text-[10px] text-amber-300/80">
                      ({TOTAL_BONES_COUNT})
                    </span>
                  )}
                  {sys.id === 'muscular' && (
                    <span className="ml-1 font-mono text-[10px] text-rose-300/80">
                      ({TOTAL_MUSCLES_COUNT})
                    </span>
                  )}
                </span>
              </div>

              {/* Glass pill toggle switch matching reference */}
              <span
                className={`relative ml-2 inline-flex h-4 w-8 shrink-0 items-center rounded-full transition ${
                  active
                    ? 'bg-cyan-400/85 shadow-[0_0_10px_rgba(34,211,238,0.45)]'
                    : 'bg-slate-700/90'
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition ${
                    active ? 'translate-x-4' : 'translate-x-0.5'
                  }`}
                />
              </span>
            </button>
          );
        })}
      </div>

      {/* Sliders Section */}
      <div className="mt-3.5 space-y-3.5 border-t border-slate-700/60 pt-3.5">
        {/* Opacity */}
        <div>
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span className="text-slate-300">Läpinäkyvyys / Opacity</span>
            <span className="font-mono font-semibold text-cyan-300">
              {Math.round(layerOpacity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.12}
            max={1}
            step={0.01}
            value={layerOpacity}
            onChange={(e) => setLayerOpacity(parseFloat(e.target.value))}
            className="atlas-slider w-full"
          />
        </div>

        {/* Dissection Depth */}
        <div>
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span className="text-slate-300">Kerrosdissektio / Dissection</span>
            <span className="font-mono font-semibold text-amber-300">L{dissectionDepth}</span>
          </div>
          <input
            type="range"
            min={1}
            max={4}
            step={1}
            value={dissectionDepth}
            onChange={(e) =>
              setDissectionDepth(parseInt(e.target.value, 10) as 1 | 2 | 3 | 4)
            }
            className="atlas-slider w-full"
          />
          <div className="mt-1 text-[10px] text-slate-400">{DEPTH_LABELS[dissectionDepth]}</div>
        </div>

        {/* Cross-Section Clipping Plane */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1.5 text-slate-300">
              <Scissors className="h-3.5 w-3.5 text-cyan-400" />
              Poikkileikkaus / Cross-Section
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1">
            {(
              [
                { id: 'none', label: 'Off' },
                { id: 'y', label: 'Axial' },
                { id: 'x', label: 'Sagittal' },
                { id: 'z', label: 'Coronal' },
              ] as { id: ClippingAxis; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setClippingAxis(opt.id)}
                className={`rounded-md border py-1 text-[10px] font-medium transition ${
                  clippingAxis === opt.id
                    ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-200'
                    : 'border-slate-700/80 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {clippingAxis !== 'none' && (
            <div className="mt-2">
              <div className="mb-1 flex justify-between text-[10px] text-slate-400">
                <span>Leikkaustaso / Slice Plane</span>
                <span className="font-mono text-cyan-300">{clippingOffset.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={clippingAxis === 'y' ? -1.7 : -0.6}
                max={clippingAxis === 'y' ? 1.75 : 0.6}
                step={0.02}
                value={clippingOffset}
                onChange={(e) => setClippingOffset(parseFloat(e.target.value))}
                className="atlas-slider w-full"
              />
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
