import React from 'react';
import { AnatomyScene } from './components/scene/AnatomyScene';
import { TopNav } from './components/ui/TopNav';
import { LeftSidebar } from './components/ui/LeftSidebar';
import { PopupCardLayer } from './components/ui/PopupCardLayer';
import { BottomBar } from './components/ui/BottomBar';
import { QuizPanel } from './components/study/QuizPanel';
import { FlashcardsModal } from './components/study/FlashcardsModal';
import { NotesDrawer } from './components/study/NotesDrawer';

export const App: React.FC = () => {
  return (
    <main className="relative h-screen w-screen overflow-hidden select-none">
      {/* Interactive 3D Viewport */}
      <AnatomyScene />

      {/* Glassmorphic Bilingual Medical Atlas Overlay */}
      <TopNav />
      <LeftSidebar />
      <PopupCardLayer />
      <BottomBar />

      {/* Active Study Modes */}
      <QuizPanel />
      <FlashcardsModal />
      <NotesDrawer />

      {/* Subtle Watermark */}
      <div
        aria-label="Co-authored by Gemini"
        className="pointer-events-none fixed bottom-3.5 right-4 z-20 hidden items-center gap-1.5 rounded-full border border-slate-700/40 bg-slate-950/45 px-2.5 py-1 text-[10px] font-medium tracking-wide text-slate-400/75 backdrop-blur-sm md:flex"
      >
        <svg
          className="h-3 w-3 text-cyan-400/80"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
        </svg>
        <span>Co-authored by Gemini</span>
      </div>
    </main>
  );
};

export default App;
