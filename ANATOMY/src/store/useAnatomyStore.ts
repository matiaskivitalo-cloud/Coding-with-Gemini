import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ANATOMY_DATA, ANATOMY_BY_ID, AnatomySystem } from '../data/anatomyData';

export type CardTab = 'overview' | 'details' | 'clinical';
export type ClippingAxis = 'none' | 'y' | 'x' | 'z';
export type CameraPreset = 'anterior' | 'posterior' | 'lateral' | 'superior';
export type ActiveDrawer = 'none' | 'quiz' | 'flashcards' | 'notes';

export interface OpenCard {
  id: string;
  x: number;
  y: number;
  minimized: boolean;
  activeTab: CardTab;
  zIndex: number;
}

export interface CameraTargetRequest {
  position: [number, number, number];
  target: [number, number, number];
  nonce: number;
}

export interface QuizState {
  active: boolean;
  targetId: string | null;
  lastResult: 'idle' | 'correct' | 'wrong';
  lastClickedId: string | null;
  showHint: boolean;
}

interface PersistedSlice {
  bookmarks: string[];
  notes: Record<string, string>;
  quizStats: {
    correct: number;
    total: number;
    streak: number;
    bestStreak: number;
  };
  flashcardMastery: Record<string, 'known' | 'review'>;
}

interface AnatomyStore extends PersistedSlice {
  // Layer & Dissection controls
  visibleSystems: Record<AnatomySystem, boolean>;
  layerOpacity: number; // 0.15 - 1.0 (affects superficial / muscular outer shell)
  dissectionDepth: 1 | 2 | 3 | 4; // 1 = all layers, 4 = deepest core only
  clippingAxis: ClippingAxis;
  clippingOffset: number; // -1.8 to 1.8

  // 3D Interaction & Pop-up cards
  hoveredId: string | null;
  selectedId: string | null;
  openCards: OpenCard[];
  nextZIndex: number;

  // Camera
  cameraPreset: CameraPreset;
  zoomDistance: number;
  zoomRequestNonce: number;
  cameraRequest: CameraTargetRequest | null;

  // Model pipeline
  modelMode: 'procedural' | 'glb';
  customGlbUrl: string | null;
  customGlbName: string | null;

  // Study tools
  activeDrawer: ActiveDrawer;
  notesFocusId: string | null;
  quiz: QuizState;

  // Actions
  toggleSystem: (system: AnatomySystem) => void;
  setAllSystems: (visible: boolean) => void;
  setLayerOpacity: (opacity: number) => void;
  setDissectionDepth: (depth: 1 | 2 | 3 | 4) => void;
  setClippingAxis: (axis: ClippingAxis) => void;
  setClippingOffset: (offset: number) => void;

  setHoveredId: (id: string | null) => void;
  selectStructure: (id: string, options?: { focusCamera?: boolean; openCard?: boolean }) => void;
  closeCard: (id: string) => void;
  closeAllCards: () => void;
  toggleMinimizeCard: (id: string) => void;
  setCardTab: (id: string, tab: CardTab) => void;
  moveCard: (id: string, x: number, y: number) => void;
  bringCardToFront: (id: string) => void;

  setCameraPreset: (preset: CameraPreset) => void;
  setZoomDistance: (distance: number) => void;
  syncZoomDistance: (distance: number) => void;
  resetView: () => void;
  focusOnStructure: (id: string) => void;

  setModelMode: (mode: 'procedural' | 'glb') => void;
  setCustomGlb: (url: string | null, name: string | null) => void;

  // Study actions
  setActiveDrawer: (drawer: ActiveDrawer, notesFocusId?: string | null) => void;
  toggleBookmark: (id: string) => void;
  setNote: (id: string, content: string) => void;
  setFlashcardMastery: (id: string, status: 'known' | 'review') => void;
  resetFlashcards: () => void;

  // Quiz actions
  startQuiz: () => void;
  stopQuiz: () => void;
  nextQuizQuestion: () => void;
  submitQuizGuess: (clickedId: string) => void;
  revealQuizHint: () => void;
}

const DEFAULT_VISIBLE_SYSTEMS: Record<AnatomySystem, boolean> = {
  skeletal: true,
  muscular: true,
  cardiovascular: true,
  nervous: true,
  respiratory: true,
  digestive: true,
  urinary: true,
  lymphatic: true,
};

const PRESET_VIEWS: Record<CameraPreset, { position: [number, number, number]; target: [number, number, number] }> = {
  anterior: { position: [0, 0.12, 4.4], target: [0, 0.05, 0] },
  posterior: { position: [0, 0.12, -4.4], target: [0, 0.05, 0] },
  lateral: { position: [4.4, 0.12, 0], target: [0, 0.05, 0] },
  superior: { position: [0, 4.4, 0.65], target: [0, 0.2, 0] },
};

function computeSmartCardPosition(existing: OpenCard[], anchorX: number): { x: number; y: number } {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
  const cardWidth = 330;
  const cardHeight = 250;

  const preferRight = anchorX >= 0;
  const baseX = preferRight
    ? Math.max(vw - cardWidth - 28, vw * 0.66)
    : Math.max(276, Math.min(305, vw * 0.22));

  const sideCount = existing.filter((c) => (preferRight ? c.x > vw * 0.5 : c.x <= vw * 0.5)).length;
  const slotY = 82 + (sideCount % 3) * 238;
  const clampedY = Math.min(Math.max(76, slotY), Math.max(82, vh - cardHeight - 78));
  const jitterX = (sideCount >= 3 ? 22 : 0) * (preferRight ? -1 : 1);

  return {
    x: Math.round(Math.max(265, Math.min(vw - cardWidth - 16, baseX + jitterX))),
    y: Math.round(clampedY),
  };
}

function pickRandomQuizTarget(visibleSystems: Record<AnatomySystem, boolean>, excludeId?: string | null): string {
  const eligible = ANATOMY_DATA.filter((s) => visibleSystems[s.system] && s.id !== excludeId);
  const pool = eligible.length > 0 ? eligible : ANATOMY_DATA;
  return pool[Math.floor(Math.random() * pool.length)].id;
}

const INITIAL_OPEN_CARDS: OpenCard[] =
  typeof window !== 'undefined' && window.innerWidth >= 1180
    ? [
        {
          id: 'brain',
          x: 282,
          y: 84,
          minimized: false,
          activeTab: 'overview',
          zIndex: 20,
        },
        {
          id: 'heart',
          x: Math.max(820, window.innerWidth - 360),
          y: 84,
          minimized: false,
          activeTab: 'overview',
          zIndex: 21,
        },
      ]
    : [];

export const useAnatomyStore = create<AnatomyStore>()(
  persist(
    (set, get) => ({
      // Persisted state
      bookmarks: ['heart', 'brain'],
      notes: {
        heart: 'Apex beat palpated at left 5th ICS, midclavicular line. Remember S1 (AV closure) & S2 (semilunar closure).',
        brain: 'Circle of Willis anastomoses internal carotid and vertebrobasilar systems.',
      },
      quizStats: {
        correct: 0,
        total: 0,
        streak: 0,
        bestStreak: 0,
      },
      flashcardMastery: {},

      // Interactive session state
      visibleSystems: { ...DEFAULT_VISIBLE_SYSTEMS },
      layerOpacity: 0.72,
      dissectionDepth: 1,
      clippingAxis: 'none',
      clippingOffset: 0,

      hoveredId: null,
      selectedId: 'heart',
      openCards: INITIAL_OPEN_CARDS,
      nextZIndex: 25,

      cameraPreset: 'anterior',
      zoomDistance: 4.4,
      zoomRequestNonce: 0,
      cameraRequest: null,

      modelMode: 'procedural',
      customGlbUrl: null,
      customGlbName: null,

      activeDrawer: 'none',
      notesFocusId: null,
      quiz: {
        active: false,
        targetId: null,
        lastResult: 'idle',
        lastClickedId: null,
        showHint: false,
      },

      toggleSystem: (system) =>
        set((state) => ({
          visibleSystems: {
            ...state.visibleSystems,
            [system]: !state.visibleSystems[system],
          },
        })),

      setAllSystems: (visible) =>
        set({
          visibleSystems: {
            skeletal: visible,
            muscular: visible,
            cardiovascular: visible,
            nervous: visible,
            respiratory: visible,
            digestive: visible,
            urinary: visible,
            lymphatic: visible,
          },
        }),

      setLayerOpacity: (layerOpacity) => set({ layerOpacity }),
      setDissectionDepth: (dissectionDepth) => set({ dissectionDepth }),
      setClippingAxis: (clippingAxis) => set({ clippingAxis }),
      setClippingOffset: (clippingOffset) => set({ clippingOffset }),

      setHoveredId: (hoveredId) => set({ hoveredId }),

      selectStructure: (id, options = {}) => {
        const { focusCamera = false, openCard = true } = options;
        const state = get();

        // Route clicks into Quiz Mode when quiz is active
        if (state.quiz.active && state.quiz.targetId) {
          state.submitQuizGuess(id);
          return;
        }

        const structure = ANATOMY_BY_ID[id];
        if (!structure) return;

        // Ensure the system & layer are visible if user searched for it
        const updatedSystems = { ...state.visibleSystems, [structure.system]: true };
        const updatedDepth =
          structure.layerDepth < state.dissectionDepth ? structure.layerDepth : state.dissectionDepth;

        let nextCards = state.openCards;
        let nextZ = state.nextZIndex;

        if (openCard) {
          const existing = state.openCards.find((c) => c.id === id);
          if (existing) {
            nextCards = state.openCards.map((c) =>
              c.id === id ? { ...c, minimized: false, zIndex: nextZ } : c
            );
            nextZ += 1;
          } else {
            const pos = computeSmartCardPosition(state.openCards, structure.anchor[0]);
            nextCards = [
              ...state.openCards,
              {
                id,
                x: pos.x,
                y: pos.y,
                minimized: false,
                activeTab: 'overview',
                zIndex: nextZ,
              },
            ];
            nextZ += 1;
          }
        }

        const isSmallDetail =
          /ear|korva|hand|käsi|wrist|ranne|foot|jalkaterä|larynx|eye|orbital|extraocular|tongue|palate/i.test(
            structure.region
          );
        const focusDist = isSmallDetail ? 0.65 : 1.75;
        const cameraRequest = focusCamera
          ? {
              position: [
                structure.anchor[0] + (structure.anchor[0] >= 0 ? 0.12 : -0.12),
                structure.anchor[1] + 0.08,
                structure.anchor[2] + (structure.anchor[2] >= -0.02 ? focusDist : -focusDist),
              ] as [number, number, number],
              target: [...structure.anchor] as [number, number, number],
              nonce: Date.now(),
            }
          : state.cameraRequest;

        set({
          selectedId: id,
          visibleSystems: updatedSystems,
          dissectionDepth: updatedDepth as 1 | 2 | 3 | 4,
          openCards: nextCards,
          nextZIndex: nextZ,
          cameraRequest,
        });
      },

      closeCard: (id) =>
        set((state) => ({
          openCards: state.openCards.filter((c) => c.id !== id),
          selectedId: state.selectedId === id ? null : state.selectedId,
        })),

      closeAllCards: () => set({ openCards: [], selectedId: null }),

      toggleMinimizeCard: (id) =>
        set((state) => ({
          openCards: state.openCards.map((c) =>
            c.id === id ? { ...c, minimized: !c.minimized } : c
          ),
        })),

      setCardTab: (id, activeTab) =>
        set((state) => ({
          openCards: state.openCards.map((c) => (c.id === id ? { ...c, activeTab } : c)),
        })),

      moveCard: (id, x, y) =>
        set((state) => ({
          openCards: state.openCards.map((c) => (c.id === id ? { ...c, x, y } : c)),
        })),

      bringCardToFront: (id) =>
        set((state) => ({
          selectedId: id,
          openCards: state.openCards.map((c) =>
            c.id === id ? { ...c, zIndex: state.nextZIndex } : c
          ),
          nextZIndex: state.nextZIndex + 1,
        })),

      setCameraPreset: (preset) => {
        const view = PRESET_VIEWS[preset];
        set({
          cameraPreset: preset,
          zoomDistance: 4.4,
          cameraRequest: {
            position: [...view.position],
            target: [...view.target],
            nonce: Date.now(),
          },
        });
      },

      setZoomDistance: (zoomDistance) =>
        set((state) => ({
          zoomDistance: Math.min(12, Math.max(0.2, zoomDistance)),
          zoomRequestNonce: state.zoomRequestNonce + 1,
        })),

      syncZoomDistance: (zoomDistance) => set({ zoomDistance }),

      resetView: () => {
        const view = PRESET_VIEWS.anterior;
        set({
          cameraPreset: 'anterior',
          zoomDistance: 4.4,
          clippingAxis: 'none',
          clippingOffset: 0,
          cameraRequest: {
            position: [...view.position],
            target: [...view.target],
            nonce: Date.now(),
          },
        });
      },

      focusOnStructure: (id) => {
        const structure = ANATOMY_BY_ID[id];
        if (!structure) return;
        const isSmallDetail =
          /ear|korva|hand|käsi|wrist|ranne|foot|jalkaterä|larynx|eye|orbital|extraocular|tongue|palate/i.test(
            structure.region
          );
        const focusDist = isSmallDetail ? 0.65 : 1.75;
        set({
          selectedId: id,
          cameraRequest: {
            position: [
              structure.anchor[0] + (structure.anchor[0] >= 0 ? 0.12 : -0.12),
              structure.anchor[1] + 0.08,
              structure.anchor[2] + (structure.anchor[2] >= -0.02 ? focusDist : -focusDist),
            ],
            target: [...structure.anchor],
            nonce: Date.now(),
          },
        });
      },

      setModelMode: (modelMode) => set({ modelMode }),
      setCustomGlb: (customGlbUrl, customGlbName) =>
        set({
          customGlbUrl,
          customGlbName,
          modelMode: customGlbUrl ? 'glb' : 'procedural',
        }),

      setActiveDrawer: (activeDrawer, notesFocusId = null) =>
        set((state) => ({
          activeDrawer,
          notesFocusId: notesFocusId ?? state.notesFocusId,
          quiz: activeDrawer === 'quiz' ? state.quiz : { ...state.quiz, active: false },
        })),

      toggleBookmark: (id) =>
        set((state) => ({
          bookmarks: state.bookmarks.includes(id)
            ? state.bookmarks.filter((b) => b !== id)
            : [...state.bookmarks, id],
        })),

      setNote: (id, content) =>
        set((state) => {
          const nextNotes = { ...state.notes };
          if (content.trim() === '') {
            delete nextNotes[id];
          } else {
            nextNotes[id] = content;
          }
          return { notes: nextNotes };
        }),

      setFlashcardMastery: (id, status) =>
        set((state) => ({
          flashcardMastery: { ...state.flashcardMastery, [id]: status },
        })),

      resetFlashcards: () => set({ flashcardMastery: {} }),

      startQuiz: () => {
        const state = get();
        const targetId = pickRandomQuizTarget(state.visibleSystems);
        set({
          activeDrawer: 'quiz',
          openCards: [],
          selectedId: null,
          quiz: {
            active: true,
            targetId,
            lastResult: 'idle',
            lastClickedId: null,
            showHint: false,
          },
        });
      },

      stopQuiz: () =>
        set({
          activeDrawer: 'none',
          quiz: {
            active: false,
            targetId: null,
            lastResult: 'idle',
            lastClickedId: null,
            showHint: false,
          },
        }),

      nextQuizQuestion: () => {
        const state = get();
        const targetId = pickRandomQuizTarget(state.visibleSystems, state.quiz.targetId);
        set({
          selectedId: null,
          quiz: {
            active: true,
            targetId,
            lastResult: 'idle',
            lastClickedId: null,
            showHint: false,
          },
        });
      },

      submitQuizGuess: (clickedId) => {
        const state = get();
        if (!state.quiz.active || !state.quiz.targetId) return;
        const isCorrect = clickedId === state.quiz.targetId;
        const nextStreak = isCorrect ? state.quizStats.streak + 1 : 0;
        set({
          selectedId: clickedId,
          quizStats: {
            correct: state.quizStats.correct + (isCorrect ? 1 : 0),
            total: state.quizStats.total + 1,
            streak: nextStreak,
            bestStreak: Math.max(state.quizStats.bestStreak, nextStreak),
          },
          quiz: {
            ...state.quiz,
            lastResult: isCorrect ? 'correct' : 'wrong',
            lastClickedId: clickedId,
          },
        });
      },

      revealQuizHint: () => {
        const state = get();
        if (!state.quiz.targetId) return;
        const structure = ANATOMY_BY_ID[state.quiz.targetId];
        if (!structure) return;
        set({
          visibleSystems: { ...state.visibleSystems, [structure.system]: true },
          dissectionDepth:
            structure.layerDepth < state.dissectionDepth
              ? structure.layerDepth
              : state.dissectionDepth,
          quiz: { ...state.quiz, showHint: true },
        });
      },
    }),
    {
      name: 'anatomy-3d-explorer-storage-v1',
      partialize: (state) => ({
        bookmarks: state.bookmarks,
        notes: state.notes,
        quizStats: state.quizStats,
        flashcardMastery: state.flashcardMastery,
      }),
    }
  )
);
