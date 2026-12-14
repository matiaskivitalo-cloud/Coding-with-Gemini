import React, { useEffect, useState } from 'react';
import { X, StickyNote, Bookmark, Crosshair, Trash2 } from 'lucide-react';
import { ANATOMY_BY_ID, ANATOMY_DATA } from '../../data/anatomyData';
import { useAnatomyStore } from '../../store/useAnatomyStore';

export const NotesDrawer: React.FC = () => {
  const activeDrawer = useAnatomyStore((s) => s.activeDrawer);
  const setActiveDrawer = useAnatomyStore((s) => s.setActiveDrawer);
  const notesFocusId = useAnatomyStore((s) => s.notesFocusId);
  const selectedId = useAnatomyStore((s) => s.selectedId);
  const notes = useAnatomyStore((s) => s.notes);
  const setNote = useAnatomyStore((s) => s.setNote);
  const bookmarks = useAnatomyStore((s) => s.bookmarks);
  const selectStructure = useAnatomyStore((s) => s.selectStructure);

  const [targetId, setTargetId] = useState<string>(notesFocusId ?? selectedId ?? 'heart');

  useEffect(() => {
    if (notesFocusId) setTargetId(notesFocusId);
    else if (selectedId) setTargetId(selectedId);
  }, [notesFocusId, selectedId]);

  if (activeDrawer !== 'notes') return null;

  const currentStructure = ANATOMY_BY_ID[targetId] ?? ANATOMY_DATA[0];
  const savedNoteIds = Object.keys(notes);

  return (
    <aside className="glass-panel pointer-events-auto fixed bottom-4 right-4 top-[72px] z-40 flex w-96 max-w-[calc(100vw-24px)] flex-col rounded-2xl p-4">
      {/* Header */}
      <div className="mb-3 flex items-center justify-between border-b border-slate-700/60 pb-2.5">
        <div className="flex items-center gap-2">
          <StickyNote className="h-4 w-4 text-cyan-400" />
          <h2 className="text-xs font-bold tracking-wider text-slate-100 uppercase">
            Muistiinpanot / Study Notes
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setActiveDrawer('none')}
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Structure Selector */}
      <div className="mb-3">
        <label className="mb-1 block text-[11px] text-slate-400">
          Valitse rakenne / Linked Structure
        </label>
        <div className="flex gap-1.5">
          <select
            value={currentStructure.id}
            onChange={(e) => setTargetId(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-cyan-400"
          >
            {ANATOMY_DATA.map((item) => (
              <option key={item.id} value={item.id}>
                {item.finnishName} / {item.name} ({item.latinName})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() =>
              selectStructure(currentStructure.id, { focusCamera: true, openCard: true })
            }
            title="Focus in 3D"
            className="shrink-0 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 text-cyan-300 hover:border-cyan-400"
          >
            <Crosshair className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Editor */}
      <div className="flex flex-col">
        <textarea
          rows={6}
          value={notes[currentStructure.id] ?? ''}
          onChange={(e) => setNote(currentStructure.id, e.target.value)}
          placeholder={`Kirjoita muistiinpanoja rakenteesta ${currentStructure.finnishName} / Write study notes for ${currentStructure.name}... (auto-saved to localStorage)`}
          className="w-full resize-none rounded-xl border border-slate-700/80 bg-slate-950/75 p-3 text-xs leading-relaxed text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-400/70"
        />
        <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
          <span>Tallennettu paikallisesti / Auto-saved locally</span>
          {notes[currentStructure.id] && (
            <button
              type="button"
              onClick={() => setNote(currentStructure.id, '')}
              className="flex items-center gap-1 text-rose-400 hover:text-rose-300"
            >
              <Trash2 className="h-3 w-3" /> Delete
            </button>
          )}
        </div>
      </div>

      {/* Saved Notes & Bookmarks Lists */}
      <div className="mt-4 flex-1 space-y-3 overflow-y-auto border-t border-slate-700/60 pt-3">
        <div>
          <div className="mb-1.5 text-[10px] font-semibold tracking-wider text-cyan-300 uppercase">
            Tallennetut muistiinpanot / Saved Notes ({savedNoteIds.length})
          </div>
          {savedNoteIds.length === 0 ? (
            <div className="text-xs text-slate-500">Ei vielä muistiinpanoja / No notes yet.</div>
          ) : (
            <div className="space-y-1.5">
              {savedNoteIds.map((id) => {
                const s = ANATOMY_BY_ID[id];
                if (!s) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTargetId(id)}
                    className={`w-full rounded-lg border p-2 text-left transition ${
                      id === currentStructure.id
                        ? 'border-cyan-400/60 bg-cyan-500/15'
                        : 'border-slate-700/60 bg-slate-900/55 hover:border-slate-500'
                    }`}
                  >
                    <div className="text-xs font-semibold text-slate-100">
                      {s.finnishName} / {s.name}
                    </div>
                    <div className="mt-0.5 line-clamp-2 text-[11px] text-slate-400">
                      {notes[id]}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center gap-1 text-[10px] font-semibold tracking-wider text-amber-300 uppercase">
            <Bookmark className="h-3 w-3" /> Kirjanmerkit / Bookmarks ({bookmarks.length})
          </div>
          {bookmarks.length === 0 ? (
            <div className="text-xs text-slate-500">Ei kirjanmerkkejä / No bookmarks.</div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {bookmarks.map((id) => {
                const s = ANATOMY_BY_ID[id];
                if (!s) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setTargetId(id);
                      selectStructure(id, { focusCamera: true, openCard: true });
                    }}
                    className="rounded-full border border-amber-400/40 bg-amber-500/10 px-2.5 py-0.5 text-[11px] text-amber-200 hover:bg-amber-500/20"
                  >
                    {s.finnishName} / {s.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
