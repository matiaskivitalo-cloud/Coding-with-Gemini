import React from 'react';
import {
  Trophy,
  Flame,
  Lightbulb,
  ArrowRight,
  X,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { ANATOMY_BY_ID, getSystemMeta } from '../../data/anatomyData';
import { useAnatomyStore } from '../../store/useAnatomyStore';

export const QuizPanel: React.FC = () => {
  const quiz = useAnatomyStore((s) => s.quiz);
  const quizStats = useAnatomyStore((s) => s.quizStats);
  const stopQuiz = useAnatomyStore((s) => s.stopQuiz);
  const nextQuizQuestion = useAnatomyStore((s) => s.nextQuizQuestion);
  const revealQuizHint = useAnatomyStore((s) => s.revealQuizHint);

  if (!quiz.active || !quiz.targetId) return null;

  const target = ANATOMY_BY_ID[quiz.targetId];
  const clicked = quiz.lastClickedId ? ANATOMY_BY_ID[quiz.lastClickedId] : null;
  if (!target) return null;

  const sys = getSystemMeta(target.system);
  const accuracy =
    quizStats.total > 0 ? Math.round((quizStats.correct / quizStats.total) * 100) : 0;

  return (
    <div className="glass-panel glass-card-cyan pointer-events-auto fixed right-4 top-[72px] z-30 w-80 rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between border-b border-slate-700/60 pb-2">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-cyan-400" />
          <span className="text-xs font-bold tracking-wider text-cyan-200 uppercase">
            Tenttitila / Quiz Mode
          </span>
        </div>
        <button
          type="button"
          onClick={stopQuiz}
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="Exit Quiz Mode"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Score & Streak */}
      <div className="mb-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-slate-900/75 p-2">
          <div className="text-[10px] text-slate-400">Score</div>
          <div className="font-mono text-sm font-bold text-slate-100">
            {quizStats.correct}/{quizStats.total}
          </div>
        </div>
        <div className="rounded-lg bg-slate-900/75 p-2">
          <div className="flex items-center justify-center gap-1 text-[10px] text-amber-300">
            <Flame className="h-3 w-3" /> Streak
          </div>
          <div className="font-mono text-sm font-bold text-amber-300">{quizStats.streak}</div>
        </div>
        <div className="rounded-lg bg-slate-900/75 p-2">
          <div className="text-[10px] text-slate-400">Accuracy</div>
          <div className="font-mono text-sm font-bold text-cyan-300">{accuracy}%</div>
        </div>
      </div>

      {/* Question Prompt */}
      <div className="rounded-xl border border-slate-700/70 bg-slate-950/60 p-3">
        <div className="text-[10px] tracking-wider text-slate-400 uppercase">
          Klikkaa 3D-mallista / Locate & Click:
        </div>
        <div className="mt-1 text-base font-bold text-white">
          {target.finnishName} / {target.name}
        </div>
        <div className="text-xs italic text-cyan-300">{target.latinName}</div>
        <div className="mt-2 flex items-center justify-between">
          <span className={`rounded-full border px-2 py-0.5 text-[10px] ${sys.badgeClass}`}>
            {sys.labelFi} / {sys.labelEn}
          </span>
          <span className="text-[10px] text-slate-400">Depth L{target.layerDepth}</span>
        </div>
      </div>

      {/* Feedback */}
      {quiz.lastResult === 'correct' && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>Oikein! / Correct! Great identification.</span>
        </div>
      )}

      {quiz.lastResult === 'wrong' && clicked && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>
            Väärin / Try again — klikkasit: <strong>{clicked.finnishName} / {clicked.name}</strong>
          </span>
        </div>
      )}

      {/* Actions */}
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={revealQuizHint}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/10 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20"
        >
          <Lightbulb className="h-3.5 w-3.5" />
          Vihje / Hint
        </button>
        <button
          type="button"
          onClick={nextQuizQuestion}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/20 py-1.5 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-500/30"
        >
          Seuraava / Next
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
