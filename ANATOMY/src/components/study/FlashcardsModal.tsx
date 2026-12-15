import React, { useMemo, useState } from 'react';
import {
  X,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  RefreshCcw,
  Eye,
  Bookmark,
} from 'lucide-react';
import { ANATOMY_DATA, ANATOMY_SYSTEMS, AnatomySystem, getSystemMeta } from '../../data/anatomyData';
import { useAnatomyStore } from '../../store/useAnatomyStore';

export const FlashcardsModal: React.FC = () => {
  const activeDrawer = useAnatomyStore((s) => s.activeDrawer);
  const setActiveDrawer = useAnatomyStore((s) => s.setActiveDrawer);
  const bookmarks = useAnatomyStore((s) => s.bookmarks);
  const flashcardMastery = useAnatomyStore((s) => s.flashcardMastery);
  const setFlashcardMastery = useAnatomyStore((s) => s.setFlashcardMastery);
  const resetFlashcards = useAnatomyStore((s) => s.resetFlashcards);
  const selectStructure = useAnatomyStore((s) => s.selectStructure);

  const [filter, setFilter] = useState<'all' | 'bookmarked' | AnatomySystem>('all');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const deck = useMemo(() => {
    if (filter === 'all') return ANATOMY_DATA;
    if (filter === 'bookmarked') {
      return ANATOMY_DATA.filter((s) => bookmarks.includes(s.id));
    }
    return ANATOMY_DATA.filter((s) => s.system === filter);
  }, [filter, bookmarks]);

  if (activeDrawer !== 'flashcards') return null;

  const safeIndex = deck.length > 0 ? index % deck.length : 0;
  const card = deck[safeIndex];
  const masteredCount = deck.filter((c) => flashcardMastery[c.id] === 'known').length;
  const sys = card ? getSystemMeta(card.system) : null;

  const go = (delta: number) => {
    if (deck.length === 0) return;
    setFlipped(false);
    setIndex((prev) => (prev + delta + deck.length) % deck.length);
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="glass-panel glass-card-cyan flex w-full max-w-2xl flex-col rounded-2xl p-5">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between border-b border-slate-700/60 pb-3">
          <div>
            <h2 className="text-sm font-bold tracking-wider text-cyan-200 uppercase">
              Flashcards · Aktiivinen kertaus / Active Recall
            </h2>
            <p className="text-xs text-slate-400">
              Osaan / Mastered: <span className="font-mono text-emerald-300">{masteredCount}</span> /{' '}
              {deck.length}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetFlashcards}
              className="rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] text-slate-300 hover:border-slate-500 hover:text-white"
            >
              Reset Progress
            </button>
            <button
              type="button"
              onClick={() => setActiveDrawer('none')}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Filter Chips */}
        <div className="mb-4 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setIndex(0);
              setFlipped(false);
            }}
            className={`rounded-full border px-2.5 py-0.5 text-[11px] transition ${
              filter === 'all'
                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                : 'border-slate-700 bg-slate-900/60 text-slate-400 hover:text-slate-200'
            }`}
          >
            Kaikki / All ({ANATOMY_DATA.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setFilter('bookmarked');
              setIndex(0);
              setFlipped(false);
            }}
            className={`flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] transition ${
              filter === 'bookmarked'
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-slate-700 bg-slate-900/60 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Bookmark className="h-3 w-3" /> Saved ({bookmarks.length})
          </button>
          {ANATOMY_SYSTEMS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setFilter(s.id);
                setIndex(0);
                setFlipped(false);
              }}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] transition ${
                filter === s.id
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  : 'border-slate-700 bg-slate-900/60 text-slate-400 hover:text-slate-200'
              }`}
            >
              {s.labelFi}
            </button>
          ))}
        </div>

        {/* Card Stage */}
        {!card ? (
          <div className="rounded-xl border border-slate-700/60 bg-slate-900/60 py-14 text-center text-sm text-slate-400">
            Ei kortteja tässä suodattimessa / No cards in this filter.
          </div>
        ) : (
          <>
            <div
              onClick={() => setFlipped((f) => !f)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  setFlipped((f) => !f);
                }
              }}
              className="group relative flex min-h-[260px] cursor-pointer flex-col justify-between rounded-2xl border border-slate-700/80 bg-gradient-to-br from-slate-900/95 to-slate-950/95 p-6 transition hover:border-cyan-400/50"
            >
              <div className="flex items-center justify-between">
                <span className={`rounded-full border px-2.5 py-0.5 text-[10px] ${sys?.badgeClass}`}>
                  {sys?.labelFi} / {sys?.labelEn}
                </span>
                <span className="font-mono text-xs text-slate-400">
                  {safeIndex + 1} / {deck.length}
                </span>
              </div>

              {!flipped ? (
                <div className="my-6 text-center">
                  <div className="text-xs tracking-widest text-slate-400 uppercase">
                    Rakenne / Structure
                  </div>
                  <div className="mt-2 text-2xl font-bold text-white">
                    {card.finnishName} / {card.name}
                  </div>
                  <div className="mt-1 text-base italic text-cyan-300">{card.latinName}</div>
                  <div className="mt-4 text-xs text-slate-400">{card.region}</div>
                </div>
              ) : (
                <div className="my-3 max-h-60 space-y-2 overflow-y-auto pr-1 text-xs leading-relaxed">
                  {card.functionFi && (
                    <div>
                      <span className="font-semibold text-cyan-300">Toiminta (FI): </span>
                      <span className="text-slate-100">{card.functionFi}</span>
                    </div>
                  )}
                  <div>
                    <span className="font-semibold text-slate-300">Function (EN): </span>
                    <span className="text-slate-300">{card.function}</span>
                  </div>
                  {card.details.origin && (
                    <div>
                      <span className="font-semibold text-amber-300">Origin → Insertion: </span>
                      <span className="text-slate-200">
                        {card.detailsFi?.origin
                          ? `${card.detailsFi.origin} → ${card.detailsFi.insertion} (${card.details.origin} → ${card.details.insertion})`
                          : `${card.details.origin} → ${card.details.insertion}`}
                      </span>
                    </div>
                  )}
                  {card.details.innervation && (
                    <div>
                      <span className="font-semibold text-amber-300">Hermotus / Innervation: </span>
                      <span className="text-slate-200">
                        {card.detailsFi?.innervation ?? card.details.innervation}
                      </span>
                    </div>
                  )}
                  {card.details.bloodSupply && (
                    <div>
                      <span className="font-semibold text-amber-300">Verenkierto / Blood Supply: </span>
                      <span className="text-slate-200">
                        {card.detailsFi?.bloodSupply ?? card.details.bloodSupply}
                      </span>
                    </div>
                  )}
                  <div className="rounded-lg border border-rose-500/30 bg-rose-950/25 p-2 space-y-1">
                    {card.clinicalNotesFi && (
                      <div>
                        <span className="font-semibold text-rose-300">Kliininen (FI): </span>
                        <span className="text-slate-100">{card.clinicalNotesFi}</span>
                      </div>
                    )}
                    <div>
                      <span className="font-semibold text-rose-300/80">Clinical (EN): </span>
                      <span className="text-slate-300">{card.clinicalNotes}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center gap-1">
                  <RotateCw className="h-3 w-3" /> Click card to flip
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveDrawer('none');
                    selectStructure(card.id, { focusCamera: true, openCard: true });
                  }}
                  className="flex items-center gap-1 rounded-md border border-cyan-500/40 bg-cyan-500/10 px-2 py-0.5 text-cyan-200 hover:bg-cyan-500/20"
                >
                  <Eye className="h-3 w-3" /> View in 3D
                </button>
              </div>
            </div>

            {/* Footer Controls */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => go(-1)}
                  className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs text-slate-200 hover:border-slate-500"
                >
                  <ChevronLeft className="h-4 w-4" /> Prev
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs text-slate-200 hover:border-slate-500"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFlashcardMastery(card.id, 'review');
                    go(1);
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/25"
                >
                  <RefreshCcw className="h-3.5 w-3.5" /> Kertaa / Review
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFlashcardMastery(card.id, 'known');
                    go(1);
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Osaan / Known
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
