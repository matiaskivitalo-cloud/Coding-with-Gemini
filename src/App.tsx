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
    </main>
  );
};

export default App;
