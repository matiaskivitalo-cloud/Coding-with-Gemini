import React, { useMemo, useRef, useState } from 'react';
import {
  Search,
  GraduationCap,
  Layers,
  StickyNote,
  ChevronRight,
  Upload,
  Box,
  X,
} from 'lucide-react';
import { ANATOMY_BY_ID, ANATOMY_DATA, getSystemMeta } from '../../data/anatomyData';
import { useAnatomyStore } from '../../store/useAnatomyStore';

export const TopNav: React.FC = () => {
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedId = useAnatomyStore((s) => s.selectedId);
  const selectStructure = useAnatomyStore((s) => s.selectStructure);
  const activeDrawer = useAnatomyStore((s) => s.activeDrawer);
  const setActiveDrawer = useAnatomyStore((s) => s.setActiveDrawer);
  const startQuiz = useAnatomyStore((s) => s.startQuiz);
  const stopQuiz = useAnatomyStore((s) => s.stopQuiz);
  const quiz = useAnatomyStore((s) => s.quiz);
  const modelMode = useAnatomyStore((s) => s.modelMode);
  const setModelMode = useAnatomyStore((s) => s.setModelMode);
  const setCustomGlb = useAnatomyStore((s) => s.setCustomGlb);
  const customGlbName = useAnatomyStore((s) => s.customGlbName);
  const notesCount = useAnatomyStore((s) => Object.keys(s.notes).length);

  const selected = selectedId ? ANATOMY_BY_ID[selectedId] : null;
  const activeSystemMeta = selected ? getSystemMeta(selected.system) : null;

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ANATOMY_DATA.slice(0, 8);
    const terms = q.split(/\s+/);
    return ANATOMY_DATA.filter((item) => {
      const sys = getSystemMeta(item.system);
      const haystack =
        `${item.name} ${item.finnishName} ${item.latinName} ${sys.labelEn} ${sys.labelFi} ${item.region}`.toLowerCase();
      return terms.every((t) => haystack.includes(t));
    }).slice(0, 16);
  }, [query]);

  const handleGlbUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setCustomGlb(objectUrl, file.name);
    e.target.value = '';
  };

  return (
    <header className="pointer-events-auto fixed top-0 left-0 right-0 z-40 border-b border-slate-700/50 bg-[#0b1324]/85 backdrop-blur-md">
      {/* Main Title Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2">
        {/* Left: Brand & Breadcrumbs */}
        <div className="flex min-w-0 flex-col">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
            <h1 className="truncate text-sm font-bold tracking-wider text-slate-100 md:text-[15px]">
              3D ANATOMIA <span className="text-cyan-400">·</span> INTERAKTIIVINEN LÄÄKISOPAS{' '}
              <span className="hidden font-medium text-slate-400 xl:inline">
                (MEDICAL STUDENT EDITION)
              </span>
            </h1>
          </div>
          <nav className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
            <span className="text-slate-300">Anatomia / Anatomy</span>
            <ChevronRight className="h-3 w-3 text-slate-500" />
            <span>Koko vartalo / Full Body</span>
            {activeSystemMeta && (
              <>
                <ChevronRight className="h-3 w-3 text-slate-500" />
                <span className="text-cyan-300">
                  {activeSystemMeta.labelFi} / {activeSystemMeta.labelEn}
                </span>
              </>
            )}
            {selected && (
              <>
                <ChevronRight className="h-3 w-3 text-slate-500" />
                <span className="truncate font-medium text-amber-300">
                  {selected.finnishName} / {selected.name}
                </span>
              </>
            )}
          </nav>
        </div>

        {/* Center: Live Fuzzy Search */}
        <div className="relative w-full max-w-sm flex-1 md:w-72 lg:max-w-md">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Etsi elintä tai rakennetta... / Search (EN, FI, Latin)"
              className="w-full rounded-lg border border-slate-600/60 bg-slate-900/80 py-1.5 pl-9 pr-8 text-xs text-slate-100 placeholder-slate-400 outline-none transition focus:border-cyan-400/70 focus:ring-1 focus:ring-cyan-400/40"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 text-slate-400 hover:text-slate-200"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {searchOpen && (
            <div className="glass-panel absolute left-0 right-0 top-full mt-1.5 max-h-72 overflow-y-auto rounded-xl p-1.5 shadow-2xl">
              {searchResults.length === 0 ? (
                <div className="px-3 py-4 text-center text-xs text-slate-400">
                  Ei tuloksia / No matching structures
                </div>
              ) : (
                searchResults.map((item) => {
                  const sys = getSystemMeta(item.system);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        selectStructure(item.id, { focusCamera: true, openCard: true });
                        setQuery('');
                        setSearchOpen(false);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition hover:bg-cyan-500/15"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-slate-100">
                          {item.finnishName} / {item.name}
                        </div>
                        <div className="truncate text-[11px] italic text-slate-400">
                          {item.latinName}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${sys.badgeClass}`}
                      >
                        {sys.labelFi}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Right: Mode Buttons + GLB Loader */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => (quiz.active ? stopQuiz() : startQuiz())}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              quiz.active
                ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.25)]'
                : 'border-slate-700/80 bg-slate-800/70 text-slate-200 hover:border-slate-500 hover:bg-slate-800'
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Tenttitila / Quiz</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setActiveDrawer(activeDrawer === 'flashcards' ? 'none' : 'flashcards')
            }
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              activeDrawer === 'flashcards'
                ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                : 'border-slate-700/80 bg-slate-800/70 text-slate-200 hover:border-slate-500 hover:bg-slate-800'
            }`}
          >
            <Layers className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden sm:inline">Flashcards</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveDrawer(activeDrawer === 'notes' ? 'none' : 'notes')}
            className={`relative flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              activeDrawer === 'notes'
                ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-200'
                : 'border-slate-700/80 bg-slate-800/70 text-slate-200 hover:border-slate-500 hover:bg-slate-800'
            }`}
          >
            <StickyNote className="h-3.5 w-3.5 text-sky-400" />
            <span className="hidden sm:inline">Muistiinpanot / Notes</span>
            {notesCount > 0 && (
              <span className="rounded-full bg-cyan-500/25 px-1.5 text-[10px] font-semibold text-cyan-200">
                {notesCount}
              </span>
            )}
          </button>

          {/* GLB Model Loader / Mode Toggle */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".glb,.gltf"
            onChange={handleGlbUpload}
            className="hidden"
          />
          {modelMode === 'glb' ? (
            <button
              type="button"
              onClick={() => setModelMode('procedural')}
              title={`Active GLB: ${customGlbName ?? 'public/models/anatomy.glb'} — Click to return to built-in rig`}
              className="flex items-center gap-1.5 rounded-lg border border-emerald-400/60 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25"
            >
              <Box className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">GLB Active</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Load a local .glb anatomy mesh (e.g. Z-Anatomy / BodyParts3D)"
              className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/70 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-cyan-500/50 hover:text-cyan-200"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">.GLB</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
