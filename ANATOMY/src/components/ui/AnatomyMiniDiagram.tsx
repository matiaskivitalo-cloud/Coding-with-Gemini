import React from 'react';
import { AnatomyStructure } from '../../data/anatomyData';

/**
 * Compact medical-atlas SVG diagrams for featured structures inside pop-up cards,
 * echoing the labeled anatomical illustrations & live ECG waveform from the UI mockup.
 */
export const AnatomyMiniDiagram: React.FC<{ structure: AnatomyStructure }> = ({ structure }) => {
  if (structure.id === 'heart') {
    return (
      <div className="mb-2.5 grid grid-cols-[1fr_1.1fr] items-center gap-2 rounded-xl border border-slate-700/60 bg-slate-950/60 p-2.5">
        <svg viewBox="0 0 110 95" className="h-20 w-full">
          {/* Aorta arch */}
          <path
            d="M46 32 C46 12, 70 12, 70 30"
            fill="none"
            stroke="#ef4444"
            strokeWidth="7"
            strokeLinecap="round"
          />
          {/* Superior Vena Cava */}
          <path d="M34 15 L34 38" stroke="#3b82f6" strokeWidth="7" strokeLinecap="round" />
          {/* Heart chambers silhouette */}
          <path
            d="M55 82 C30 68, 22 48, 30 34 C38 22, 52 28, 55 37 C60 27, 78 24, 83 38 C88 53, 76 70, 55 82 Z"
            fill="#b91c1c"
            stroke="#fca5a5"
            strokeWidth="1.5"
          />
          {/* Pulmonary artery */}
          <path d="M54 44 L76 30" stroke="#60a5fa" strokeWidth="5" strokeLinecap="round" />
          {/* Coronary vessels */}
          <path d="M52 44 C50 56, 56 64, 62 72" fill="none" stroke="#f59e0b" strokeWidth="1.4" />
        </svg>
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-[9px] font-mono text-rose-300">
            <span>ECG · SINUS</span>
            <span>72 BPM</span>
          </div>
          <svg viewBox="0 0 120 38" className="h-10 w-full rounded bg-slate-900/90 p-1">
            <path
              d="M2 22 L20 22 L25 18 L30 22 L38 22 L42 26 L47 5 L52 32 L57 22 L66 22 L73 16 L80 22 L95 22 L100 18 L105 22 L118 22"
              fill="none"
              stroke="#f87171"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div className="text-[9px] text-slate-400">Valva aortae · A. coronaria</div>
        </div>
      </div>
    );
  }

  if (structure.id === 'brain') {
    return (
      <div className="mb-2.5 flex items-center gap-3 rounded-xl border border-cyan-500/25 bg-slate-950/60 p-2.5">
        <svg viewBox="0 0 120 84" className="h-16 w-24 shrink-0">
          <path
            d="M24 52 C14 48, 12 30, 24 21 C34 11, 58 8, 76 14 C94 19, 102 35, 95 49 C90 59, 76 62, 66 57"
            fill="#e6b0a2"
            stroke="#f8d5cb"
            strokeWidth="1.4"
          />
          <path
            d="M35 28 C44 22, 56 26, 62 22 M30 40 C42 36, 56 42, 74 36 M68 24 C78 28, 84 36, 82 46"
            fill="none"
            stroke="#9a5b4f"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          {/* Cerebellum */}
          <ellipse cx="78" cy="61" rx="16" ry="10" fill="#c98577" stroke="#f3c5ba" strokeWidth="1" />
          {/* Brainstem */}
          <path d="M56 54 L61 78 L51 78 L47 55 Z" fill="#f0c7b4" />
        </svg>
        <div className="space-y-1 text-[10px] text-slate-300">
          <div className="font-semibold text-cyan-300">Cortex cerebri</div>
          <div>Corpus callosum</div>
          <div>Cerebellum · Aivorunko</div>
          <div className="text-slate-400">CN I–XII · Circle of Willis</div>
        </div>
      </div>
    );
  }

  if (structure.id === 'lungs') {
    return (
      <div className="mb-2.5 flex items-center gap-3 rounded-xl border border-cyan-500/25 bg-slate-950/60 p-2.5">
        <svg viewBox="0 0 110 86" className="h-16 w-24 shrink-0">
          <path d="M55 6 L55 34 M55 32 L38 42 M55 32 L72 42" stroke="#94a3b8" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M47 26 C26 24, 16 46, 18 72 C24 78, 42 74, 47 64 Z" fill="#e598a8" stroke="#fbcfe8" strokeWidth="1.2" />
          <path d="M63 26 C84 24, 94 46, 92 72 C86 78, 70 74, 65 62 C62 56, 67 52, 63 46 Z" fill="#e598a8" stroke="#fbcfe8" strokeWidth="1.2" />
        </svg>
        <div className="space-y-1 text-[10px] text-slate-300">
          <div className="font-semibold text-cyan-300">Trachea & Bronchi</div>
          <div>Right: 3 lobes (Sup/Med/Inf)</div>
          <div>Left: 2 lobes + Cardiac notch</div>
          <div className="text-slate-400">Alveoli · Gas Exchange</div>
        </div>
      </div>
    );
  }

  if (structure.id === 'liver') {
    return (
      <div className="mb-2.5 flex items-center gap-3 rounded-xl border border-amber-500/25 bg-slate-950/60 p-2.5">
        <svg viewBox="0 0 120 76" className="h-16 w-24 shrink-0">
          <path
            d="M16 52 C14 26, 36 14, 64 16 C86 18, 102 26, 106 34 C94 44, 72 46, 56 54 C42 60, 22 62, 16 52 Z"
            fill="#8a352c"
            stroke="#e0897c"
            strokeWidth="1.3"
          />
          <ellipse cx="48" cy="57" rx="9" ry="5.5" fill="#22c55e" stroke="#86efac" strokeWidth="1.1" />
        </svg>
        <div className="space-y-1 text-[10px] text-slate-300">
          <div className="font-semibold text-amber-300">Lobus dexter & sinister</div>
          <div>Vesica biliaris (Sappirakko)</div>
          <div>Vena portae hepatis</div>
          <div className="text-slate-400">Ductus choledochus</div>
        </div>
      </div>
    );
  }

  if (structure.id === 'kidneys') {
    return (
      <div className="mb-2.5 flex items-center gap-3 rounded-xl border border-amber-500/25 bg-slate-950/60 p-2.5">
        <svg viewBox="0 0 96 84" className="h-16 w-20 shrink-0">
          <path
            d="M52 12 C28 10, 16 28, 18 46 C20 66, 34 76, 54 72 C64 70, 66 60, 58 54 C52 48, 52 38, 58 32 C66 26, 64 14, 52 12 Z"
            fill="#9e3d3a"
            stroke="#f5a39e"
            strokeWidth="1.3"
          />
          <path d="M56 42 L84 42 M56 46 L76 76" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <div className="space-y-1 text-[10px] text-slate-300">
          <div className="font-semibold text-amber-300">Cortex & Medulla renalis</div>
          <div>Pelvis renalis · Calyces</div>
          <div>A. & V. renalis</div>
          <div className="text-slate-400">Nefroni / Nephron (~1M)</div>
        </div>
      </div>
    );
  }

  if (structure.id === 'knee_joint') {
    return (
      <div className="mb-2.5 flex items-center gap-3 rounded-xl border border-cyan-500/25 bg-slate-950/60 p-2.5">
        <svg viewBox="0 0 96 86" className="h-16 w-20 shrink-0">
          <path d="M32 6 L34 34 C34 40, 62 40, 62 34 L64 6" fill="#e6dfcc" />
          <path d="M32 80 L34 52 C34 46, 62 46, 62 52 L64 80" fill="#e6dfcc" />
          <ellipse cx="48" cy="43" rx="18" ry="4" fill="#93c5fd" opacity="0.8" />
          <line x1="42" y1="36" x2="54" y2="50" stroke="#22d3ee" strokeWidth="2.5" />
          <line x1="54" y1="36" x2="42" y2="50" stroke="#60a5fa" strokeWidth="2" />
        </svg>
        <div className="space-y-1 text-[10px] text-slate-300">
          <div className="font-semibold text-cyan-300">Lig. cruciatum anterius (ACL)</div>
          <div>Meniscus medialis & lateralis</div>
          <div>Lig. collaterale (MCL/LCL)</div>
        </div>
      </div>
    );
  }

  return null;
};
