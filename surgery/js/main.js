import { LOGICAL_WIDTH, LOGICAL_HEIGHT, CASES, SurgeryGame } from './game.js';
import { AudioManager } from './audio.js';
import { GameRenderer } from './renderer.js';

const STORAGE_KEY = 'pocket_surgeon_v2';
const TOOLS = ['swab', 'scalpel', 'tweezers', 'suture', 'gel'];
const KEY_TO_TOOL = { 1: 'swab', 2: 'scalpel', 3: 'tweezers', 4: 'suture', 5: 'gel' };
const STEP_TO_TOOL = { 1: 'swab', 2: 'scalpel', 3: 'tweezers', 4: 'suture' };
const TOOL_LABELS = {
  swab: 'Swab',
  scalpel: 'Scalpel',
  tweezers: 'Tweezers',
  suture: 'Suture',
  gel: 'Bio-Gel',
};
const STEP_INSTRUCTIONS = {
  1: 'Disinfect: Wipe all germ clusters with the Swab',
  2: 'Incise: Drag the Scalpel down the violet guide — stay on the line',
  3: 'Extract: Guide every shard out with Tweezers — avoid the walls',
  4: 'Close: Drag the Suture across each stitch line',
};
const GRADE_SUBTITLES = {
  S: 'Flawless. The board wants to name a wing after you.',
  A: 'Masterful precision, Doctor!',
  B: 'Clean procedure and steady hands.',
  C: 'Patient stabilized after a tense operation.',
};

/** @returns {Record<string, number>} best stars per case id */
function loadProgress() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_) {
    return {};
  }
}

/** @param {Record<string, number>} progress */
function saveProgress(progress) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (_) {}
}

/** @param {number} value */
function formatScore(value) {
  return Math.max(0, Math.round(value)).toLocaleString('en-US');
}

function init() {
  const $ = (id) => document.getElementById(id);

  const gameCanvas = $('game-canvas');
  const ecgCanvas = $('ecg-canvas');

  const ui = {
    casePills: Array.from(document.querySelectorAll('.case-pill[data-case]')),
    caseStars: Array.from(document.querySelectorAll('.case-stars[data-case-stars]')),
    caseTitle: $('case-title'),
    stabilityFill: $('stability-fill'),
    stabilityValue: $('stability-value'),
    stabilityTrack: document.querySelector('.stability-track'),
    bleedAlert: $('bleed-alert'),
    bpmValue: $('bpm-value'),
    stepBadge: $('step-badge'),
    pipeSteps: Array.from(document.querySelectorAll('.pipe-step[data-step]')),
    stepInstruction: $('step-instruction'),
    scoreValue: $('score-value'),
    comboBadge: $('combo-badge'),
    timerValue: $('timer-value'),
    btnMute: $('btn-mute'),
    damageFlash: $('damage-flash'),
    toastHint: $('toast-hint'),
    resultModal: $('result-modal'),
    resultGrade: $('result-grade'),
    resultTitle: $('result-title'),
    resultSubtitle: $('result-subtitle'),
    starRating: $('star-rating'),
    finalScore: $('final-score'),
    finalStability: $('final-stability'),
    finalTime: $('final-time'),
    finalMistakes: $('final-mistakes'),
    btnPlayAgain: $('btn-play-again'),
    btnNextCase: $('btn-next-case'),
    gelCount: $('gel-count'),
    toolButtons: Object.fromEntries(TOOLS.map((t) => [t, $(`tool-${t}`)])),
  };

  const audio = new AudioManager();
  const renderer = new GameRenderer(gameCanvas, ecgCanvas);
  const pointer = { x: LOGICAL_WIDTH / 2, y: LOGICAL_HEIGHT / 2, down: false, inside: false };
  const progress = loadProgress();

  let flashTimerId = null;
  let toastTimerId = null;
  /** Cache of last-rendered HUD values so we only touch the DOM on change. */
  const hudCache = {};

  /** @param {string} key @param {unknown} value @returns {boolean} true if changed */
  function changed(key, value) {
    if (hudCache[key] === value) return false;
    hudCache[key] = value;
    return true;
  }

  function triggerDomFlash() {
    if (!ui.damageFlash) return;
    ui.damageFlash.classList.add('active');
    if (flashTimerId !== null) clearTimeout(flashTimerId);
    flashTimerId = setTimeout(() => {
      ui.damageFlash.classList.remove('active');
      flashTimerId = null;
    }, 340);
  }

  /** @param {string} message @param {number} [durationMs] */
  function showToast(message, durationMs = 2200) {
    if (!ui.toastHint) return;
    ui.toastHint.textContent = message;
    ui.toastHint.classList.remove('hidden');
    if (toastTimerId !== null) clearTimeout(toastTimerId);
    toastTimerId = setTimeout(() => {
      ui.toastHint.classList.add('hidden');
      toastTimerId = null;
    }, durationMs);
  }

  function hideToast() {
    if (toastTimerId !== null) clearTimeout(toastTimerId);
    toastTimerId = null;
    ui.toastHint?.classList.add('hidden');
  }

  /** @param {string} activeTool */
  function syncToolButtons(activeTool) {
    for (const [name, btn] of Object.entries(ui.toolButtons)) {
      if (!btn) continue;
      const isActive = name === activeTool;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    }
  }

  /** Highlights the tool required for the current step (none once the game ends). */
  function syncToolRecommendation() {
    const recommended = game.status === 'playing' ? STEP_TO_TOOL[game.step] : null;
    for (const [name, btn] of Object.entries(ui.toolButtons)) {
      if (!btn || name === 'gel') continue;
      btn.classList.toggle('recommended', name === recommended);
    }
  }

  function syncCaseSelector() {
    ui.casePills.forEach((pill) => {
      const isActive = Number(pill.dataset.case) === game.caseIndex;
      pill.classList.toggle('active', isActive);
      pill.setAttribute('aria-selected', String(isActive));
    });
    ui.caseStars.forEach((el) => {
      const cfg = CASES[Number(el.dataset.caseStars)];
      const best = cfg ? progress[cfg.id] || 0 : 0;
      el.textContent = best > 0 ? '★'.repeat(best) : '';
    });
  }

  /** Per-frame HUD sync; DOM writes are skipped when values are unchanged. */
  function syncHud() {
    const stability = Math.max(0, Math.min(100, Math.round(game.stability)));
    if (changed('stability', stability)) {
      if (ui.stabilityFill) {
        ui.stabilityFill.style.width = `${stability}%`;
        ui.stabilityFill.classList.toggle('ok', stability >= 60);
        ui.stabilityFill.classList.toggle('warn', stability >= 30 && stability < 60);
        ui.stabilityFill.classList.toggle('crit', stability < 30);
      }
      ui.stabilityTrack?.setAttribute('aria-valuenow', String(stability));
      if (ui.stabilityValue) ui.stabilityValue.textContent = `${stability}%`;
    }

    const activeBleeds = game.bleeders.filter((b) => b.active).length;
    if (changed('bleeds', activeBleeds)) {
      ui.bleedAlert?.classList.toggle('hidden', activeBleeds === 0);
      if (ui.bleedAlert) ui.bleedAlert.textContent = activeBleeds > 1 ? `BLEED x${activeBleeds}!` : 'BLEED!';
    }

    const bpm = game.bpm;
    if (changed('bpm', bpm) && ui.bpmValue) ui.bpmValue.textContent = bpm > 0 ? String(bpm) : '--';

    if (changed('step', `${game.caseIndex}:${game.step}:${game.status}`)) {
      if (ui.stepBadge) ui.stepBadge.textContent = `STEP ${game.step} / ${game.totalSteps}`;
      if (ui.stepInstruction) ui.stepInstruction.textContent = STEP_INSTRUCTIONS[game.step] || '';
      if (ui.caseTitle) ui.caseTitle.textContent = game.currentCase.title;
      const finished = game.status === 'won';
      ui.pipeSteps.forEach((el) => {
        const s = Number(el.dataset.step);
        el.classList.toggle('done', finished || s < game.step);
        el.classList.toggle('active', !finished && s === game.step);
      });
      syncToolRecommendation();
    }

    if (changed('score', game.score) && ui.scoreValue) ui.scoreValue.textContent = formatScore(game.score);
    if (changed('combo', game.combo) && ui.comboBadge) {
      ui.comboBadge.textContent = `x${game.combo}`;
      ui.comboBadge.classList.toggle('hot', game.combo >= 2);
    }

    const timeText = `${Math.max(0, game.timeLeft).toFixed(1)}s`;
    if (changed('time', timeText) && ui.timerValue) {
      ui.timerValue.textContent = timeText;
      ui.timerValue.classList.toggle('urgent', game.timeLeft <= 15 && game.status === 'playing');
    }

    const gelKey = `${game.gelCharges}:${activeBleeds > 0}:${game.stability < 50}`;
    if (changed('gel', gelKey)) {
      if (ui.gelCount) ui.gelCount.textContent = String(game.gelCharges);
      const gelBtn = ui.toolButtons.gel;
      if (gelBtn) {
        gelBtn.classList.toggle('empty', game.gelCharges <= 0);
        gelBtn.classList.toggle('alert', game.gelCharges > 0 && (activeBleeds > 0 || game.stability < 50));
      }
    }
  }

  /**
   * Populates and opens the result modal.
   * @param {'won' | 'lost'} status
   * @param {number} stars
   * @param {string} grade
   */
  function showResultModal(status, stars, grade) {
    const won = status === 'won';
    const safeGrade = won ? grade : 'F';

    if (ui.resultGrade) {
      ui.resultGrade.textContent = safeGrade;
      ui.resultGrade.className = `result-grade grade-${safeGrade.toLowerCase()}`;
    }
    if (ui.resultTitle) ui.resultTitle.textContent = won ? 'Surgery Successful' : 'Surgery Failed';
    if (ui.resultSubtitle) {
      ui.resultSubtitle.textContent = won
        ? GRADE_SUBTITLES[safeGrade] || GRADE_SUBTITLES.C
        : game.timeLeft <= 0
          ? 'Time ran out before the incision was closed.'
          : 'Patient stability collapsed. Watch the walls and seal bleeders fast.';
    }
    if (ui.starRating) {
      const earned = won ? Math.max(0, Math.min(3, stars)) : 0;
      ui.starRating.dataset.stars = String(earned);
      ui.starRating.querySelectorAll('.star').forEach((el, idx) => {
        el.classList.toggle('earned', idx < earned);
      });
    }
    if (ui.finalScore) ui.finalScore.textContent = formatScore(game.score);
    if (ui.finalStability) ui.finalStability.textContent = `${Math.round(game.stability)}%`;
    if (ui.finalTime) {
      const elapsed = Math.max(0, game.currentCase.timeLimit - game.timeLeft);
      ui.finalTime.textContent = `${elapsed.toFixed(1)}s`;
    }
    if (ui.finalMistakes) ui.finalMistakes.textContent = String(game.wallHits);

    if (ui.btnNextCase) {
      const isLast = game.caseIndex >= CASES.length - 1;
      ui.btnNextCase.classList.toggle('hidden', !won);
      ui.btnNextCase.textContent = isLast ? 'Back to Case 1 ↺' : 'Next Case →';
    }

    ui.resultModal?.classList.remove('hidden');
  }

  function hideResultModal() {
    ui.resultModal?.classList.add('hidden');
  }

  /** Persists best star rating for the current case. */
  function recordProgress(stars) {
    const id = game.currentCase.id;
    if (stars > (progress[id] || 0)) {
      progress[id] = stars;
      saveProgress(progress);
    }
    syncCaseSelector();
  }

  const game = new SurgeryGame({
    onSwabWipe: (x, y) => {
      audio.playSwabWipe();
      renderer.spawnFoam(x, y);
      renderer.addSwabTrail(x, y);
    },
    onGermCleaned: (germ, gain, combo) => {
      audio.playGermPop(combo);
      renderer.spawnGermBurst(germ.x, germ.y, germ.variant ?? 0);
      renderer.addFloatingText(germ.x, germ.y - 30, `STERILE! +${gain}`, '#67e8f9');
    },
    onScalpelCut: (x, y, cutProgress, completed, gain) => {
      audio.playScalpelSlice(cutProgress);
      renderer.spawnSparks(x, y, '#e2e8f0', completed ? 12 : 3);
      if (completed) {
        renderer.addFloatingText(x, y - 24, `CLEAN CUT! +${gain}`, '#c4b5fd');
      }
    },
    onProximityWarn: (x, y, intensity) => {
      audio.playProximityTick(intensity);
      if (Math.random() < 0.35 + intensity * 0.4) renderer.spawnSparks(x, y, '#fbbf24', 2);
    },
    onShardExtracted: (shard, remaining, gain) => {
      audio.playTrayClink();
      renderer.spawnSparks(400, 115, '#34d399', 10);
      renderer.addFloatingText(400, 92, `EXTRACTED! +${gain}`, '#34d399');
      if (remaining > 0) showToast(`Nice! ${remaining} more shard${remaining > 1 ? 's' : ''} to go.`);
    },
    onWallHit: (_stability, x, y, reason) => {
      audio.playBuzzer();
      renderer.triggerDamage();
      renderer.spawnSparks(x, y, '#f87171', 10);
      const dmg = reason === 'nick' ? 10 : 15;
      renderer.addFloatingText(x, y - 20, reason === 'nick' ? `NICK! -${dmg}%` : `WALL! -${dmg}%`, '#f87171');
      triggerDomFlash();
    },
    onBleederSpawned: () => {
      showToast('Arterial bleed! Press 5 for Bio-Gel and tap it.', 2600);
    },
    onBioGelUsed: (x, y, sealed, heal, gain) => {
      audio.playBioGel();
      renderer.spawnSparks(x, y, '#34d399', 12);
      renderer.addFloatingText(x, y - 22, sealed ? `SEALED! +${heal}%` : `STABILIZED +${heal}%`, '#34d399');
      if (gain) renderer.addFloatingText(x, y + 4, `+${gain}`, '#a7f3d0');
      // Return the player to the step tool so the next action isn't a wasted gel tap.
      selectTool(STEP_TO_TOOL[game.step] || 'swab', false);
    },
    onSutureProgress: (sutureProgress, completed, gain, stitch) => {
      audio.playSutureZip(sutureProgress, completed);
      if (completed && stitch) {
        const midX = (stitch.startX + stitch.endX) / 2;
        const midY = (stitch.startY + stitch.endY) / 2;
        renderer.spawnSparks(midX, midY, '#38bdf8', 8);
        renderer.addFloatingText(midX, midY - 22, `PERFECT STITCH! +${gain}`, '#7dd3fc');
      }
    },
    onStepChange: (nextStep) => {
      audio.playStepComplete();
      const tool = STEP_TO_TOOL[nextStep];
      showToast(`Step ${nextStep - 1} complete! Switch to ${TOOL_LABELS[tool]} (${TOOLS.indexOf(tool) + 1}).`);
    },
    onWrongTool: (requiredTool) => {
      audio.playBuzzer();
      if (game.activeTool === 'gel') {
        showToast(game.gelCharges > 0 ? 'Bio-Gel: tap a bleeder or the open patient.' : 'Out of Bio-Gel!');
      } else {
        showToast(`Wrong tool — use ${TOOL_LABELS[requiredTool]} (${TOOLS.indexOf(requiredTool) + 1}).`);
      }
    },
    onGameEnd: (status, stars, grade) => {
      if (status === 'won') {
        audio.playWinJingle();
        recordProgress(stars);
      } else {
        audio.playLoseJingle();
        renderer.triggerDamage();
      }
      pointer.down = false;
      hideToast();
      syncHud();
      syncToolRecommendation();
      showResultModal(status, stars, grade);
    },
  });

  game.installDebugHook({
    isShaking: () => renderer.isShaking(),
    isFlashing: () => renderer.isFlashing(),
  });

  /** @param {PointerEvent} e */
  function toLogicalCoords(e) {
    const rect = gameCanvas.getBoundingClientRect();
    return {
      x: rect.width > 0 ? ((e.clientX - rect.left) / rect.width) * LOGICAL_WIDTH : 0,
      y: rect.height > 0 ? ((e.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT : 0,
    };
  }

  /**
   * @param {string} tool
   * @param {boolean} [withSound=true]
   */
  function selectTool(tool, withSound = true) {
    if (!TOOLS.includes(tool)) return;
    audio.unlock();
    game.setTool(tool);
    syncToolButtons(game.activeTool);
    if (withSound) audio.playToolSelect();
  }

  /** Resets UI after a restart or case switch. */
  function afterReset() {
    hideResultModal();
    hideToast();
    ui.damageFlash?.classList.remove('active');
    renderer.resetEffects();
    for (const key of Object.keys(hudCache)) delete hudCache[key];
    syncToolButtons(game.activeTool);
    syncCaseSelector();
    syncHud();
    syncToolRecommendation();
  }

  /** @param {number} index */
  function startCase(index) {
    audio.unlock();
    game.selectCase(index);
    afterReset();
    showToast(`${game.currentCase.title} · ${game.currentCase.difficulty} · ${game.currentCase.timeLimit}s`, 2600);
  }

  function toggleMute() {
    audio.unlock();
    const muted = audio.toggleMute();
    if (ui.btnMute) {
      ui.btnMute.textContent = muted ? '🔇' : '🔊';
      ui.btnMute.setAttribute('aria-pressed', String(muted));
    }
  }

  // ---- Pointer input ----
  gameCanvas.addEventListener('pointerdown', (e) => {
    audio.unlock();
    const { x, y } = toLogicalCoords(e);
    Object.assign(pointer, { x, y, down: true, inside: true });
    try {
      gameCanvas.setPointerCapture(e.pointerId);
    } catch (_) {}
    game.handlePointerDown(x, y);
  });

  gameCanvas.addEventListener('pointermove', (e) => {
    const { x, y } = toLogicalCoords(e);
    Object.assign(pointer, { x, y, inside: true });
    if (game.isPointerDown) game.handlePointerMove(x, y);
  });

  gameCanvas.addEventListener('pointerleave', () => {
    if (!pointer.down) pointer.inside = false;
  });

  const releasePointer = () => {
    pointer.down = false;
    game.handlePointerUp();
  };
  window.addEventListener('pointerup', releasePointer);
  window.addEventListener('pointercancel', releasePointer);
  window.addEventListener('blur', releasePointer);

  // ---- Buttons & keyboard ----
  for (const [name, btn] of Object.entries(ui.toolButtons)) {
    btn?.addEventListener('click', () => selectTool(btn.dataset.tool || name));
  }

  ui.casePills.forEach((pill) => {
    pill.addEventListener('click', () => startCase(Number(pill.dataset.case)));
  });

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const tag = e.target?.tagName?.toLowerCase() || '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

    if (KEY_TO_TOOL[e.key]) {
      selectTool(KEY_TO_TOOL[e.key]);
    } else if (e.key === 'm' || e.key === 'M') {
      toggleMute();
    } else if ((e.key === 'r' || e.key === 'R') && game.status !== 'playing') {
      startCase(game.caseIndex);
    }
  });

  ui.btnMute?.addEventListener('click', toggleMute);
  ui.btnPlayAgain?.addEventListener('click', () => startCase(game.caseIndex));
  ui.btnNextCase?.addEventListener('click', () => startCase((game.caseIndex + 1) % CASES.length));

  window.addEventListener('resize', () => renderer.resize());

  afterReset();

  // ---- Main loop ----
  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    game.update(dt);
    audio.updateHeartbeat(dt, game.stability, game.timeLeft, game.status === 'playing' && game.timerStarted, game.bpm);
    renderer.update(dt, game);
    syncHud();
    renderer.render(game, pointer);

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
