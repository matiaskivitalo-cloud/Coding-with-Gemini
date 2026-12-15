import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Minus,
  Maximize2,
  Bookmark,
  StickyNote,
  Crosshair,
  GripHorizontal,
} from 'lucide-react';
import { ANATOMY_BY_ID, getSystemMeta } from '../../data/anatomyData';
import { CardTab, OpenCard, useAnatomyStore } from '../../store/useAnatomyStore';
import { anchorRegistry } from '../scene/AnchorRegistry';
import { AnatomyMiniDiagram } from './AnatomyMiniDiagram';

const CARD_WIDTH = 336;

interface SingleCardProps {
  card: OpenCard;
  onCardRef: (id: string, el: HTMLDivElement | null) => void;
}

const StructureCard: React.FC<SingleCardProps> = ({ card, onCardRef }) => {
  const structure = ANATOMY_BY_ID[card.id];
  const closeCard = useAnatomyStore((s) => s.closeCard);
  const toggleMinimizeCard = useAnatomyStore((s) => s.toggleMinimizeCard);
  const setCardTab = useAnatomyStore((s) => s.setCardTab);
  const moveCard = useAnatomyStore((s) => s.moveCard);
  const bringCardToFront = useAnatomyStore((s) => s.bringCardToFront);
  const focusOnStructure = useAnatomyStore((s) => s.focusOnStructure);
  const bookmarks = useAnatomyStore((s) => s.bookmarks);
  const toggleBookmark = useAnatomyStore((s) => s.toggleBookmark);
  const setActiveDrawer = useAnatomyStore((s) => s.setActiveDrawer);
  const notes = useAnatomyStore((s) => s.notes);

  const dragStateRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  );

  if (!structure) return null;

  const isBookmarked = bookmarks.includes(structure.id);
  const hasNote = Boolean(notes[structure.id]);
  const sys = getSystemMeta(structure.system);
  const accentBorderClass =
    structure.accent === 'amber' ? 'glass-card-amber' : 'glass-card-cyan';
  const accentTextClass =
    structure.accent === 'amber' ? 'text-amber-300' : 'text-cyan-300';

  const handleDragStart = (e: React.PointerEvent) => {
    e.stopPropagation();
    bringCardToFront(card.id);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: card.x,
      origY: card.y,
    };

    const handleMove = (ev: PointerEvent) => {
      if (!dragStateRef.current) return;
      const dx = ev.clientX - dragStateRef.current.startX;
      const dy = ev.clientY - dragStateRef.current.startY;
      const clampedX = Math.max(8, Math.min(window.innerWidth - CARD_WIDTH - 8, dragStateRef.current.origX + dx));
      const clampedY = Math.max(66, Math.min(window.innerHeight - 64, dragStateRef.current.origY + dy));
      moveCard(card.id, clampedX, clampedY);
    };

    const handleUp = () => {
      dragStateRef.current = null;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const detailEntries: { label: string; value?: string; valueFi?: string }[] = [
    {
      label: 'Lähtökohta / Origin',
      valueFi: structure.detailsFi?.origin,
      value: structure.details.origin,
    },
    {
      label: 'Kiinnityskohta / Insertion',
      valueFi: structure.detailsFi?.insertion,
      value: structure.details.insertion,
    },
    {
      label: 'Toiminta / Action',
      valueFi: structure.detailsFi?.action,
      value: structure.details.action,
    },
    {
      label: 'Hermotus / Innervation',
      valueFi: structure.detailsFi?.innervation,
      value: structure.details.innervation,
    },
    {
      label: 'Verenkierto / Blood Supply',
      valueFi: structure.detailsFi?.bloodSupply,
      value: structure.details.bloodSupply,
    },
    {
      label: 'Nivelet / Articulations',
      valueFi: structure.detailsFi?.articulations,
      value: structure.details.articulations,
    },
    {
      label: 'Maamerkit / Landmarks',
      valueFi: structure.detailsFi?.landmarks,
      value: structure.details.landmarks,
    },
    {
      label: 'Luokittelu / Classification',
      valueFi: structure.detailsFi?.classification,
      value: structure.details.classification,
    },
    {
      label: 'Sijainti / Location',
      valueFi: structure.detailsFi?.location,
      value: structure.details.location,
    },
  ].filter((d) => Boolean(d.value || d.valueFi));

  return (
    <div
      ref={(el) => onCardRef(card.id, el)}
      onPointerDown={() => bringCardToFront(card.id)}
      style={{
        left: card.x,
        top: card.y,
        width: CARD_WIDTH,
        zIndex: card.zIndex,
      }}
      className={`glass-panel ${accentBorderClass} pointer-events-auto fixed flex flex-col rounded-xl text-slate-100 transition-shadow`}
    >
      {/* Draggable Header */}
      <div
        onPointerDown={handleDragStart}
        className="flex cursor-grab items-center justify-between gap-2 border-b border-slate-700/60 px-3 py-2 active:cursor-grabbing"
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <GripHorizontal className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          <div className="min-w-0">
            <div className={`truncate text-[11px] font-bold tracking-wide uppercase ${accentTextClass}`}>
              {structure.finnishName} / {structure.name}
            </div>
            <div className="truncate text-[10px] italic text-slate-400">
              {structure.latinName}
            </div>
          </div>
        </div>

        <div
          className="flex shrink-0 items-center gap-1"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => focusOnStructure(structure.id)}
            title="Focus camera"
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-cyan-300"
          >
            <Crosshair className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => toggleBookmark(structure.id)}
            title="Bookmark structure"
            className={`rounded p-1 hover:bg-slate-800 ${
              isBookmarked ? 'text-amber-400' : 'text-slate-400 hover:text-amber-300'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" fill={isBookmarked ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            onClick={() => setActiveDrawer('notes', structure.id)}
            title="Open study note"
            className={`rounded p-1 hover:bg-slate-800 ${
              hasNote ? 'text-cyan-300' : 'text-slate-400 hover:text-cyan-200'
            }`}
          >
            <StickyNote className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => toggleMinimizeCard(card.id)}
            title={card.minimized ? 'Expand' : 'Minimize'}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            {card.minimized ? <Maximize2 className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => closeCard(card.id)}
            title="Close"
            className="rounded p-1 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Card Body */}
      {!card.minimized && (
        <div className="p-3">
          {/* Tabs */}
          <div className="mb-2.5 flex gap-1 rounded-lg bg-slate-900/75 p-0.5">
            {(
              [
                { id: 'overview', label: 'Yleiskatsaus / Overview' },
                { id: 'details', label: 'Rakenne / Details' },
                { id: 'clinical', label: 'Kliininen / Clinical' },
              ] as { id: CardTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCardTab(card.id, tab.id)}
                className={`flex-1 rounded-md px-1.5 py-1 text-[10px] font-medium transition ${
                  card.activeTab === tab.id
                    ? 'bg-cyan-500/25 text-cyan-200 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label.split(' / ')[1]}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="max-h-56 overflow-y-auto pr-1 text-xs leading-relaxed">
            {card.activeTab === 'overview' && (
              <div>
                <AnatomyMiniDiagram structure={structure} />
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${sys.badgeClass}`}
                  >
                    {sys.labelFi} / {sys.labelEn}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Layer Depth {structure.layerDepth}/4
                  </span>
                </div>
                {structure.summaryFi && (
                  <p className="mb-1.5 text-[11.5px] text-slate-100">
                    <span className="mr-1.5 inline-block rounded bg-cyan-500/20 px-1 py-0.2 text-[9px] font-bold text-cyan-300">
                      FI
                    </span>
                    {structure.summaryFi}
                  </p>
                )}
                <p className="mb-2 text-[11px] text-slate-300">
                  <span className="mr-1.5 inline-block rounded bg-slate-700/80 px-1 py-0.2 text-[9px] font-bold text-slate-300">
                    EN
                  </span>
                  {structure.summary}
                </p>
                <div className="rounded-lg border border-slate-700/60 bg-slate-900/55 p-2">
                  <div className="mb-0.5 text-[10px] font-semibold tracking-wider text-cyan-300 uppercase">
                    Toiminta / Primary Function
                  </div>
                  {structure.functionFi && (
                    <p className="mb-1 text-[11px] text-slate-100">
                      <span className="mr-1 text-[9px] font-bold text-cyan-300">FI:</span>
                      {structure.functionFi}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-300">
                    <span className="mr-1 text-[9px] font-bold text-slate-400">EN:</span>
                    {structure.function}
                  </p>
                </div>
                {structure.details.subStructures && structure.details.subStructures.length > 0 && (
                  <div className="mt-2">
                    <div className="mb-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                      Osa-alueet / Sub-Structures
                    </div>
                    <ul className="space-y-0.5 text-[11px] text-slate-300">
                      {structure.details.subStructures.map((sub) => (
                        <li key={sub} className="flex items-start gap-1.5">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-cyan-400" />
                          <span>{sub}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {card.activeTab === 'details' && (
              <div className="space-y-2">
                {detailEntries.map((entry) => (
                  <div
                    key={entry.label}
                    className="rounded-lg border border-slate-700/50 bg-slate-900/55 p-2"
                  >
                    <div className="text-[10px] font-semibold text-amber-300">{entry.label}</div>
                    {entry.valueFi && entry.valueFi !== entry.value && (
                      <div className="mt-0.5 text-[11px] text-slate-100">
                        <span className="mr-1 text-[9px] font-bold text-cyan-300">FI:</span>
                        {entry.valueFi}
                      </div>
                    )}
                    {entry.value && (
                      <div className="mt-0.5 text-[11px] text-slate-300">
                        <span className="mr-1 text-[9px] font-bold text-slate-400">EN:</span>
                        {entry.value}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {card.activeTab === 'clinical' && (
              <div className="space-y-2.5">
                <div className="rounded-lg border border-rose-500/30 bg-rose-950/25 p-2.5">
                  <div className="mb-1 text-[10px] font-semibold tracking-wider text-rose-300 uppercase">
                    Kliininen korrelaatio / Clinical Notes
                  </div>
                  {structure.clinicalNotesFi && (
                    <p className="mb-1.5 text-[11.5px] leading-relaxed text-slate-100">
                      <span className="mr-1.5 inline-block rounded bg-rose-500/20 px-1 text-[9px] font-bold text-rose-200">
                        FI
                      </span>
                      {structure.clinicalNotesFi}
                    </p>
                  )}
                  <p className="text-[11px] leading-relaxed text-slate-300">
                    <span className="mr-1.5 inline-block rounded bg-slate-700/80 px-1 text-[9px] font-bold text-slate-300">
                      EN
                    </span>
                    {structure.clinicalNotes}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveDrawer('notes', structure.id)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 py-1.5 text-[11px] font-medium text-cyan-200 transition hover:bg-cyan-500/20"
                >
                  <StickyNote className="h-3.5 w-3.5" />
                  {hasNote
                    ? 'Muokkaa muistiinpanoa / Edit Note'
                    : 'Lisää muistiinpano / Add Study Note'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const PopupCardLayer: React.FC = () => {
  const openCards = useAnatomyStore((s) => s.openCards);
  const hoveredId = useAnatomyStore((s) => s.hoveredId);
  const quiz = useAnatomyStore((s) => s.quiz);

  const cardElsRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const lineRefs = useRef<Map<string, SVGPolylineElement>>(new Map());
  const dotRefs = useRef<Map<string, SVGCircleElement>>(new Map());
  const ringRefs = useRef<Map<string, SVGCircleElement>>(new Map());
  const [hoverTooltipPos, setHoverTooltipPos] = useState<{ x: number; y: number } | null>(null);

  const setCardRef = (id: string, el: HTMLDivElement | null) => {
    if (el) cardElsRef.current.set(id, el);
    else cardElsRef.current.delete(id);
  };

  // Frame-synced 60fps SVG leader-line updates without React re-renders
  useEffect(() => {
    let rafId = 0;

    const tick = () => {
      const cards = useAnatomyStore.getState().openCards;
      for (let i = 0; i < cards.length; i++) {
        const card = cards[i];
        const poly = lineRefs.current.get(card.id);
        const dot = dotRefs.current.get(card.id);
        const ring = ringRefs.current.get(card.id);
        const anchor = anchorRegistry.getScreenPosition(card.id);
        const el = cardElsRef.current.get(card.id);

        if (!poly || !dot || !ring || !anchor || !anchor.visible) {
          if (poly) poly.setAttribute('opacity', '0');
          if (dot) dot.setAttribute('opacity', '0');
          if (ring) ring.setAttribute('opacity', '0');
          continue;
        }

        const cardW = el?.offsetWidth ?? CARD_WIDTH;
        const cardH = el?.offsetHeight ?? 140;
        const cardCenterX = card.x + cardW / 2;
        const startX = anchor.x > cardCenterX ? card.x + cardW : card.x;
        const startY = card.y + Math.min(cardH * 0.42, 74);
        const elbowOffset = anchor.x > cardCenterX ? 28 : -28;
        const elbowX = startX + elbowOffset;

        poly.setAttribute(
          'points',
          `${startX},${startY} ${elbowX},${startY} ${anchor.x},${anchor.y}`
        );
        poly.setAttribute('opacity', '0.9');

        dot.setAttribute('cx', String(anchor.x));
        dot.setAttribute('cy', String(anchor.y));
        dot.setAttribute('opacity', '1');

        ring.setAttribute('cx', String(anchor.x));
        ring.setAttribute('cy', String(anchor.y));
        ring.setAttribute('opacity', '0.5');
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Sync lightweight hover tooltip coordinates
  useEffect(() => {
    if (!hoveredId) {
      setHoverTooltipPos(null);
      return;
    }
    const update = () => {
      const pos = anchorRegistry.getScreenPosition(hoveredId);
      if (pos && pos.visible) {
        setHoverTooltipPos({ x: pos.x, y: pos.y });
      }
    };
    update();
    const interval = window.setInterval(update, 48);
    return () => window.clearInterval(interval);
  }, [hoveredId]);

  const hoveredStructure = hoveredId ? ANATOMY_BY_ID[hoveredId] : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {/* Dynamic SVG Leader Lines */}
      <svg className="h-full w-full">
        {openCards.map((card) => {
          const structure = ANATOMY_BY_ID[card.id];
          const stroke = structure?.accent === 'amber' ? '#f59e0b' : '#22d3ee';
          return (
            <g key={card.id}>
              <polyline
                ref={(el) => {
                  if (el) lineRefs.current.set(card.id, el);
                  else lineRefs.current.delete(card.id);
                }}
                fill="none"
                stroke={stroke}
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0}
              />
              <circle
                ref={(el) => {
                  if (el) ringRefs.current.set(card.id, el);
                  else ringRefs.current.delete(card.id);
                }}
                r={9}
                fill={stroke}
                opacity={0}
              />
              <circle
                ref={(el) => {
                  if (el) dotRefs.current.set(card.id, el);
                  else dotRefs.current.delete(card.id);
                }}
                r={4}
                fill="#ffffff"
                stroke={stroke}
                strokeWidth={2}
                opacity={0}
              />
            </g>
          );
        })}
      </svg>

      {/* Lightweight Hover Tooltip (hidden in Quiz Mode so it doesn't give away answers) */}
      {hoveredStructure && hoverTooltipPos && !quiz.active && (
        <div
          style={{
            left: Math.min(window.innerWidth - 220, Math.max(12, hoverTooltipPos.x + 14)),
            top: Math.max(72, hoverTooltipPos.y - 34),
          }}
          className="fixed z-50 rounded-lg border border-cyan-400/50 bg-slate-950/90 px-2.5 py-1 shadow-lg backdrop-blur"
        >
          <div className="text-xs font-semibold text-cyan-200">
            {hoveredStructure.finnishName} / {hoveredStructure.name}
          </div>
          <div className="text-[10px] italic text-slate-400">{hoveredStructure.latinName}</div>
        </div>
      )}

      {/* Multiple Simultaneous Floating Pop-Up Cards */}
      {openCards.map((card) => (
        <StructureCard key={card.id} card={card} onCardRef={setCardRef} />
      ))}
    </div>
  );
};
