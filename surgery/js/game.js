/** Logical canvas width in pixels. */
export const LOGICAL_WIDTH = 800;

/** Logical canvas height in pixels. */
export const LOGICAL_HEIGHT = 520;

/** Default base half-width of the curved extraction channel in logical pixels. */
export const CHANNEL_HALF_WIDTH = 38;

/** Multi-case surgical scenarios from Intern to Chief. */
export const CASES = [
  {
    id: 'appendiceal',
    index: 0,
    title: 'Case 1: Appendiceal Shard',
    difficulty: 'Intern',
    timeLimit: 60,
    channelHalfWidth: 38,
    pulseAmp: 0,
    pulseSpeed: 0,
    bendFreq: 1.5,
    bendAmp: 42,
    germCount: 3,
    germDrift: 0,
    shardCount: 1,
    initialBleeders: 0,
    stitchesSpec: [
      { startX: 345, startY: 200, endX: 455, endY: 200 },
      { startX: 345, startY: 265, endX: 455, endY: 265 },
      { startX: 345, startY: 330, endX: 455, endY: 330 },
    ],
  },
  {
    id: 'pacemaker',
    index: 1,
    title: 'Case 2: Pacemaker Lead',
    difficulty: 'Resident',
    timeLimit: 56,
    channelHalfWidth: 35,
    pulseAmp: 5.5,
    pulseSpeed: 3.4,
    bendFreq: 1.75,
    bendAmp: 46,
    germCount: 4,
    germDrift: 12,
    shardCount: 1,
    initialBleeders: 1,
    stitchesSpec: [
      { startX: 345, startY: 190, endX: 455, endY: 190 },
      { startX: 345, startY: 242, endX: 455, endY: 242 },
      { startX: 345, startY: 294, endX: 455, endY: 294 },
      { startX: 345, startY: 346, endX: 455, endY: 346 },
    ],
  },
  {
    id: 'thoracic',
    index: 2,
    title: 'Case 3: Thoracic Splinter',
    difficulty: 'Attending',
    timeLimit: 54,
    channelHalfWidth: 34,
    pulseAmp: 4,
    pulseSpeed: 4.0,
    bendFreq: 2.0,
    bendAmp: 48,
    germCount: 4,
    germDrift: 18,
    shardCount: 2,
    initialBleeders: 1,
    stitchesSpec: [
      { startX: 345, startY: 185, endX: 455, endY: 197 },
      { startX: 345, startY: 245, endX: 455, endY: 233 },
      { startX: 345, startY: 293, endX: 455, endY: 305 },
      { startX: 345, startY: 350, endX: 455, endY: 338 },
    ],
  },
  {
    id: 'cranial',
    index: 3,
    title: 'Case 4: Cranial Microchip',
    difficulty: 'Chief',
    timeLimit: 50,
    channelHalfWidth: 32,
    pulseAmp: 6.5,
    pulseSpeed: 4.6,
    bendFreq: 2.2,
    bendAmp: 50,
    germCount: 5,
    germDrift: 24,
    shardCount: 2,
    initialBleeders: 2,
    stitchesSpec: [
      { startX: 345, startY: 180, endX: 455, endY: 190 },
      { startX: 345, startY: 222, endX: 455, endY: 212 },
      { startX: 345, startY: 265, endX: 455, endY: 265 },
      { startX: 345, startY: 308, endX: 455, endY: 318 },
      { startX: 345, startY: 352, endX: 455, endY: 342 },
    ],
  },
];

/** Preset germ colony positions inside the surgical field. */
const GERM_PRESETS = [
  { x: 310, y: 200 },
  { x: 485, y: 215 },
  { x: 395, y: 325 },
  { x: 315, y: 315 },
  { x: 485, y: 310 },
];

/** Preset internal margin positions for micro-bleeders. */
const BLEEDER_PRESETS = [
  { x: 250, y: 270 },
  { x: 545, y: 250 },
  { x: 275, y: 355 },
  { x: 525, y: 175 },
];

/** Valid active tool identifiers. */
const VALID_TOOLS = new Set(['swab', 'scalpel', 'tweezers', 'suture', 'gel']);

/**
 * Compute the horizontal center of the curved extraction channel at a given Y coordinate.
 * Smoothly anchored at x = 400 when y = 140 (t = 0) across all cases and pulse phases.
 * @param {number} y Vertical coordinate in logical space.
 * @param {number} [elapsedTime=0] Elapsed game time in seconds for arterial wall pulsing.
 * @param {Object | null} [caseCfg=null] Optional case configuration object.
 * @returns {number} Channel center X coordinate.
 */
export function getChannelCenterX(y, elapsedTime = 0, caseCfg = null) {
  const t = Math.max(0, Math.min(1, (y - 140) / (395 - 140)));
  const freq = caseCfg ? caseCfg.bendFreq : 1.5;
  const amp = caseCfg ? caseCfg.bendAmp : 42;
  const pulse =
    caseCfg && caseCfg.pulseAmp
      ? Math.sin(elapsedTime * caseCfg.pulseSpeed + t * 3.5) *
        caseCfg.pulseAmp *
        Math.sin(t * Math.PI)
      : 0;
  return 400 + Math.sin(t * Math.PI * freq) * amp + pulse;
}

/**
 * Core state machine, scoring, hazard, and input/collision engine for Pocket Surgeon v2.
 */
export class SurgeryGame {
  /**
   * Create a new SurgeryGame instance.
   * @param {Object} [callbacks={}] Event hooks for UI, renderer, and audio integration.
   * @param {number} [initialCaseIndex=0] Starting case index (0..CASES.length - 1).
   */
  constructor(callbacks = {}, initialCaseIndex = 0) {
    this.callbacks = callbacks || {};
    const idx = Number.isFinite(initialCaseIndex) ? Math.trunc(initialCaseIndex) : 0;
    this.caseIndex = Math.max(0, Math.min(CASES.length - 1, idx));
    this.totalSteps = 4;
    this.reset();
  }

  /**
   * Live getter returning the active/next unextracted shard, or the final shard once all are extracted.
   * @returns {Object}
   */
  get shard() {
    if (!this.shards || this.shards.length === 0) return null;
    return (
      this.shards.find((s) => s.grabbed && !s.extracted) ||
      this.shards.find((s) => !s.extracted) ||
      this.shards[this.shards.length - 1]
    );
  }

  /**
   * Live heart-rate getter consumed by the renderer (ECG speed, heart pulse).
   * @returns {number}
   */
  get bpm() {
    return this.status === 'lost' ? 0 : this.getBpm();
  }

  /**
   * Select a surgical case by index and reset the operation state.
   * @param {number} index
   * @returns {Object} The selected case configuration.
   */
  selectCase(index) {
    const idx = Number.isFinite(index) ? Math.trunc(index) : 0;
    this.caseIndex = Math.max(0, Math.min(CASES.length - 1, idx));
    this.reset();
    return this.currentCase;
  }

  /**
   * Reset the game to Step 1 of the currently selected surgical case.
   */
  reset() {
    const cfg = CASES[this.caseIndex] || CASES[0];
    this.currentCase = cfg;

    this.step = 1;
    this.totalSteps = 4;
    this.stability = 100;
    this.timeLeft = cfg.timeLimit;
    this.elapsedTime = 0;

    this.status = 'playing';
    this.timerStarted = false;
    this.activeTool = 'swab';

    this.score = 0;
    this.combo = 1;
    this.stars = 0;
    this.grade = 'S';

    this.wallHits = 0;
    this.wallHitCooldown = 0;
    this.gelCharges = 2;
    this.cavityOpen = 0;

    this.isPointerDown = false;
    this.lastPointer = { x: 400, y: 260 };

    // Step 1: Antiseptic germ colonies
    this.germs = GERM_PRESETS.slice(0, cfg.germCount).map((pos, id) => ({
      id,
      x: pos.x,
      y: pos.y,
      homeX: pos.x,
      homeY: pos.y,
      radius: 35,
      cleanProgress: 0,
      cleaned: false,
      driftPhase: id * 1.9,
      variant: id % 3,
    }));

    // Step 2: Scalpel incision line
    this.incision = {
      x: 400,
      startY: 165,
      endY: 365,
      progress: 0,
      cutting: false,
      completed: false,
    };

    // Step 3: Foreign shards inside extraction channel
    const shardYs = cfg.shardCount >= 2 ? [395, 305] : [395];
    this.shards = shardYs.slice(0, cfg.shardCount).map((y, id) => ({
      id,
      x: getChannelCenterX(y, 0, cfg),
      y,
      radius: 14,
      grabbed: false,
      extracted: false,
      wallProximity: 0,
      trayX: 0,
      trayY: 0,
      variant: id,
    }));

    this.extractionTarget = { x: 400, y: 115, radius: 36 };

    // Internal micro-bleeders (spawned upon cavity opening in Step 3 or wall trauma)
    this.bleeders = [];

    // Step 4: Suture closure lines (horizontal or angled)
    this.stitches = cfg.stitchesSpec.map((spec, id) => ({
      id,
      startX: spec.startX,
      startY: spec.startY,
      endX: spec.endX,
      endY: spec.endY,
      y: (spec.startY + spec.endY) / 2,
      progress: 0,
      completed: false,
      reverse: false,
      nextZipMilestone: 0.25,
    }));

    this.activeStitchIndex = -1;
  }

  /**
   * Award combo-scaled score points and return the points gained.
   * @param {number} basePoints
   * @returns {number}
   * @private
   */
  _awardScore(basePoints) {
    const gain = Math.round(basePoints * this.combo);
    this.score += gain;
    return gain;
  }

  /**
   * Spawn an active internal micro-bleeder at the next preset cavity margin position.
   * @returns {Object | null}
   * @private
   */
  _spawnBleeder() {
    const id = this.bleeders.length;
    if (id >= BLEEDER_PRESETS.length) return null;
    const pos = BLEEDER_PRESETS[id];
    const bleeder = {
      id,
      x: pos.x,
      y: pos.y,
      radius: 20,
      active: true,
      sealed: false,
      pulse: 0,
    };
    this.bleeders.push(bleeder);
    this.callbacks.onBleederSpawned?.(bleeder);
    return bleeder;
  }

  /**
   * Transition the game into the lost state and fire `onGameEnd`.
   * @private
   */
  _triggerLoss() {
    if (this.status !== 'playing') return;
    this.status = 'lost';
    this.stars = 0;
    this.grade = 'F';
    if (this.incision) {
      this.incision.cutting = false;
    }
    for (const s of this.shards) {
      s.grabbed = false;
      s.wallProximity = 0;
    }
    this.activeStitchIndex = -1;
    this.callbacks.onGameEnd?.('lost', 0, 'F', this.score);
  }

  /**
   * Get the required primary surgical tool ID for the current step.
   * @returns {'swab' | 'scalpel' | 'tweezers' | 'suture'}
   */
  getRequiredTool() {
    if (this.step === 1) return 'swab';
    if (this.step === 2) return 'scalpel';
    if (this.step === 3) return 'tweezers';
    return 'suture';
  }

  /**
   * Compute dynamic patient heart rate in BPM based on stability, active bleeders, and time remaining.
   * @returns {number}
   */
  getBpm() {
    const activeBleeds = this.bleeders.filter((b) => b.active).length;
    return Math.round(
      Math.min(
        152,
        72 +
          (100 - this.stability) * 0.65 +
          activeBleeds * 12 +
          (this.timeLeft < 15 ? (15 - this.timeLeft) * 1.5 : 0)
      )
    );
  }

  /**
   * Switch the active surgical tool and cancel any in-progress grab, cut, or incomplete stitch.
   * @param {'swab' | 'scalpel' | 'tweezers' | 'suture' | 'gel'} tool
   */
  setTool(tool) {
    if (!VALID_TOOLS.has(tool)) return;
    this.activeTool = tool;
    if (this.incision) {
      this.incision.cutting = false;
    }
    for (const s of this.shards) {
      s.grabbed = false;
      s.wallProximity = 0;
    }
    if (this.activeStitchIndex !== -1) {
      const s = this.stitches[this.activeStitchIndex];
      if (s && !s.completed) {
        s.progress = 0;
        s.nextZipMilestone = 0.25;
      }
      this.activeStitchIndex = -1;
    }
  }

  /**
   * Advance cavity animation, germ drift, channel safety clamping, bleeder drain, and countdown timer.
   * @param {number} dt Elapsed frame time in seconds.
   */
  update(dt) {
    if (this.status !== 'playing') return;

    this.elapsedTime += dt;

    // Smooth cavity retraction animation
    let targetOpen = 0;
    if (this.step === 1) {
      targetOpen = 0;
    } else if (this.step === 2) {
      targetOpen = this.incision.progress * 0.45;
    } else if (this.step === 3) {
      targetOpen = 1.0;
    } else {
      const totalStitches = Math.max(1, this.stitches.length);
      const completedStitches = this.stitches.filter((s) => s.completed).length;
      targetOpen = Math.max(0.08, 0.72 * (1 - completedStitches / totalStitches));
    }
    this.cavityOpen += (targetOpen - this.cavityOpen) * Math.min(1, dt * 8);

    // Step 1: Drift uncleaned germs on higher-difficulty cases
    if (this.step === 1 && this.currentCase.germDrift > 0) {
      for (const g of this.germs) {
        if (g.cleaned) continue;
        g.x = g.homeX + Math.sin(this.elapsedTime * 1.8 + g.driftPhase) * this.currentCase.germDrift;
        g.y =
          g.homeY +
          Math.cos(this.elapsedTime * 1.4 + g.driftPhase) * (this.currentCase.germDrift * 0.7);
      }
    }

    // Keep ungrabbed, unextracted shards safely inside pulsing channel walls
    for (const s of this.shards) {
      if (!s.grabbed && !s.extracted && s.y >= 140) {
        const cx = getChannelCenterX(s.y, this.elapsedTime, this.currentCase);
        const maxOffset = Math.max(0, this.currentCase.channelHalfWidth - s.radius - 3);
        if (s.x < cx - maxOffset) {
          s.x = cx - maxOffset;
        } else if (s.x > cx + maxOffset) {
          s.x = cx + maxOffset;
        }
      }
    }

    // Active bleeders pulse and drain patient stability while timerStarted
    const activeBleeds = this.bleeders.filter((b) => b.active);
    for (const b of activeBleeds) {
      b.pulse += dt * 5;
    }
    if (this.timerStarted && activeBleeds.length > 0) {
      this.stability = Math.max(0, this.stability - activeBleeds.length * 1.35 * dt);
      if (this.stability <= 0) {
        this._triggerLoss();
        return;
      }
    }

    if (this.wallHitCooldown > 0) {
      this.wallHitCooldown = Math.max(0, this.wallHitCooldown - dt);
    }

    if (this.timerStarted) {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        this._triggerLoss();
      }
    }
  }

  /**
   * Handle pointer press in logical 800x520 canvas coordinates.
   * @param {number} x
   * @param {number} y
   */
  handlePointerDown(x, y) {
    if (this.status !== 'playing') return;

    this.timerStarted = true;
    this.isPointerDown = true;
    this.lastPointer = { x, y };

    // Emergency Tool: Bio-Gel works in ANY step
    if (this.activeTool === 'gel') {
      let closestBleeder = null;
      let bestDist = Infinity;
      for (const b of this.bleeders) {
        if (!b.active) continue;
        const d = Math.hypot(x - b.x, y - b.y);
        if (d <= 44 && d < bestDist) {
          bestDist = d;
          closestBleeder = b;
        }
      }

      if (closestBleeder && this.gelCharges > 0) {
        closestBleeder.active = false;
        closestBleeder.sealed = true;
        this.gelCharges -= 1;
        this.stability = Math.min(100, this.stability + 10);
        const gain = this._awardScore(180);
        this.callbacks.onBioGelUsed?.(closestBleeder.x, closestBleeder.y, true, 10, gain);
        return;
      }

      if (
        this.gelCharges > 0 &&
        this.stability < 100 &&
        x >= 150 &&
        x <= 650 &&
        y >= 75 &&
        y <= 445
      ) {
        this.gelCharges -= 1;
        this.stability = Math.min(100, this.stability + 12);
        const gain = this._awardScore(90);
        this.callbacks.onBioGelUsed?.(x, y, false, 12, gain);
        return;
      }

      this.callbacks.onWrongTool?.(this.getRequiredTool());
      return;
    }

    const requiredTool = this.getRequiredTool();
    if (this.activeTool !== requiredTool) {
      this.callbacks.onWrongTool?.(requiredTool);
      return;
    }

    // Step 1: Swab disinfection
    if (this.step === 1) {
      let wiped = false;
      for (const g of this.germs) {
        if (!g.cleaned && Math.hypot(x - g.x, y - g.y) <= g.radius + 20) {
          g.cleanProgress = Math.min(1, g.cleanProgress + 0.25);
          wiped = true;
          if (g.cleanProgress >= 1) {
            g.cleaned = true;
            const gain = this._awardScore(150);
            this.combo = Math.min(5, this.combo + 1);
            this.callbacks.onGermCleaned?.(g, gain, this.combo);
          }
        }
      }
      if (wiped) {
        this.callbacks.onSwabWipe?.(x, y);
      }
      if (this.germs.every((g) => g.cleaned)) {
        this.advanceToStep(2);
      }
      return;
    }

    // Step 2: Scalpel incision
    if (this.step === 2) {
      const currentCutY =
        this.incision.startY +
        this.incision.progress * (this.incision.endY - this.incision.startY);
      if (
        !this.incision.completed &&
        Math.abs(x - this.incision.x) <= 36 &&
        y >= this.incision.startY - 28 &&
        y <= currentCutY + 38
      ) {
        this.incision.cutting = true;
      }
      return;
    }

    // Step 3: Tweezers shard grab
    if (this.step === 3) {
      let closestShard = null;
      let bestDist = Infinity;
      for (const s of this.shards) {
        if (s.extracted) continue;
        const d = Math.hypot(x - s.x, y - s.y);
        if (d <= s.radius + 24 && d < bestDist) {
          bestDist = d;
          closestShard = s;
        }
      }
      for (const s of this.shards) {
        s.grabbed = false;
      }
      if (closestShard) {
        closestShard.grabbed = true;
      }
      return;
    }

    // Step 4: Suture start
    if (this.step === 4) {
      let closest = null;
      let bestScore = Infinity;

      for (const s of this.stitches) {
        if (s.completed) continue;
        const dStart = Math.hypot(x - s.startX, y - s.startY);
        const dEnd = Math.hypot(x - s.endX, y - s.endY);
        const minEndDist = Math.min(dStart, dEnd);

        const vx = s.endX - s.startX;
        const vy = s.endY - s.startY;
        const lenSq = vx * vx + vy * vy || 1;
        const len = Math.sqrt(lenSq) || 1;
        const rawT = ((x - s.startX) * vx + (y - s.startY) * vy) / lenSq;
        const perpDist = Math.abs((x - s.startX) * vy - (y - s.startY) * vx) / len;
        const nearEnds =
          perpDist <= 28 && rawT >= -0.35 && rawT <= 1.35 && (rawT <= 0.37 || rawT >= 0.63);

        if (minEndDist <= 42 || nearEnds) {
          const score = Math.min(minEndDist, perpDist);
          if (score < bestScore) {
            bestScore = score;
            closest = s;
          }
        }
      }

      if (closest) {
        const dStart = Math.hypot(x - closest.startX, y - closest.startY);
        const dEnd = Math.hypot(x - closest.endX, y - closest.endY);
        closest.reverse = dEnd < dStart;
        this.activeStitchIndex = closest.id;

        const ox = closest.reverse ? closest.endX : closest.startX;
        const oy = closest.reverse ? closest.endY : closest.startY;
        const tx = closest.reverse ? closest.startX : closest.endX;
        const ty = closest.reverse ? closest.startY : closest.endY;
        const vx = tx - ox;
        const vy = ty - oy;
        const lenSq = vx * vx + vy * vy || 1;
        const initProj = ((x - ox) * vx + (y - oy) * vy) / lenSq;
        closest.progress = Math.max(0, Math.min(0.25, initProj));
      }
    }
  }

  /**
   * Handle pointer move in logical 800x520 canvas coordinates.
   * @param {number} x
   * @param {number} y
   */
  handlePointerMove(x, y) {
    if (this.status !== 'playing' || !this.isPointerDown) {
      this.lastPointer = { x, y };
      return;
    }

    if (this.activeTool !== this.getRequiredTool()) {
      this.lastPointer = { x, y };
      return;
    }

    const dx = x - this.lastPointer.x;
    const dy = y - this.lastPointer.y;
    const dist = Math.hypot(dx, dy);

    // Step 1: Swab scrubbing
    if (this.step === 1) {
      const midX = (x + this.lastPointer.x) / 2;
      const midY = (y + this.lastPointer.y) / 2;
      let wiped = false;

      for (const g of this.germs) {
        if (g.cleaned) continue;
        const reach = g.radius + 20;
        const hitEnd = Math.hypot(x - g.x, y - g.y) <= reach;
        const hitMid = Math.hypot(midX - g.x, midY - g.y) <= reach;
        if (hitEnd || hitMid) {
          g.cleanProgress = Math.min(1, g.cleanProgress + Math.max(dist, 4) / 58);
          wiped = true;
          if (g.cleanProgress >= 1) {
            g.cleaned = true;
            const gain = this._awardScore(150);
            this.combo = Math.min(5, this.combo + 1);
            this.callbacks.onGermCleaned?.(g, gain, this.combo);
          }
        }
      }

      if (wiped) {
        this.callbacks.onSwabWipe?.(x, y);
      }
      if (this.germs.every((g) => g.cleaned)) {
        this.advanceToStep(2);
      }
    } else if (this.step === 2 && this.incision.cutting) {
      // Step 2: Scalpel downward cut with lateral deviation check
      if (Math.abs(x - this.incision.x) > 38) {
        this.incision.cutting = false;
        this.triggerHazard(x, y, 'nick', 10);
      } else {
        const newProg = Math.max(
          0,
          Math.min(1, (y - this.incision.startY) / (this.incision.endY - this.incision.startY))
        );
        if (newProg > this.incision.progress) {
          this.incision.progress = newProg;
          this.callbacks.onScalpelCut?.(x, y, this.incision.progress, false);
          if (this.incision.progress >= 0.91) {
            this.incision.progress = 1;
            this.incision.completed = true;
            this.incision.cutting = false;
            const gain = this._awardScore(250);
            this.combo = Math.min(5, this.combo + 1);
            this.callbacks.onScalpelCut?.(400, this.incision.endY, 1, true, gain);
            this.advanceToStep(3);
          }
        }
      }
    } else if (this.step === 3) {
      // Step 3: Sub-stepped tweezers extraction through curved/pulsing channel
      const s = this.shards.find((sh) => sh.grabbed && !sh.extracted);
      if (s) {
        const startX = s.x;
        const startY = s.y;
        const moveDist = Math.hypot(x - startX, y - startY);
        const steps = Math.max(1, Math.ceil(moveDist / 4));

        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          let nx = startX + (x - startX) * t;
          let ny = startY + (y - startY) * t;

          if (ny > 402) {
            this.triggerHazard(nx, 402, 'wall', 15);
            ny = 402;
          }

          if (this.status !== 'playing') break;

          if (ny >= 140) {
            const cx = getChannelCenterX(ny, this.elapsedTime, this.currentCase);
            const safeHalf = this.currentCase.channelHalfWidth - s.radius;
            const offset = Math.abs(nx - cx);
            s.wallProximity = Math.max(0, Math.min(1, 1 - (safeHalf - offset) / 10));

            if (s.wallProximity > 0.25 && offset <= safeHalf) {
              this.callbacks.onProximityWarn?.(nx, ny, s.wallProximity);
            }
            if (offset > safeHalf) {
              this.triggerHazard(nx, ny, 'wall', 15);
              const dir = nx >= cx ? 1 : -1;
              nx = cx + dir * Math.max(0, safeHalf - 1);
            }
          } else {
            s.wallProximity = 0;
          }

          s.x = nx;
          s.y = ny;

          if (this.status !== 'playing') break;

          if (s.y <= 130 && Math.abs(s.x - 400) <= 46) {
            const extractedIdx = this.shards.filter((sh) => sh.extracted).length;
            s.extracted = true;
            s.grabbed = false;
            s.wallProximity = 0;
            s.trayX = 78 + (extractedIdx % 2) * 16 - 6;
            s.trayY = 252 + extractedIdx * 22;
            const gain = this._awardScore(350);
            this.combo = Math.min(5, this.combo + 1);
            const rem = this.shards.filter((sh) => !sh.extracted).length;
            this.callbacks.onShardExtracted?.(s, rem, gain);
            if (rem === 0) {
              this.advanceToStep(4);
            }
            break;
          }
        }
      }
    } else if (this.step === 4) {
      // Step 4: Vector-projected horizontal & angled suturing
      if (this.activeStitchIndex === -1) {
        let matched = null;
        let bestDist = Infinity;
        for (const st of this.stitches) {
          if (st.completed) continue;
          const dStart = Math.hypot(x - st.startX, y - st.startY);
          const dEnd = Math.hypot(x - st.endX, y - st.endY);
          const dMin = Math.min(dStart, dEnd);
          if (dMin <= 32 && dMin < bestDist) {
            bestDist = dMin;
            matched = st;
          }
        }
        if (matched) {
          const dStart = Math.hypot(x - matched.startX, y - matched.startY);
          const dEnd = Math.hypot(x - matched.endX, y - matched.endY);
          matched.reverse = dEnd < dStart;
          this.activeStitchIndex = matched.id;
        }
      }

      if (this.activeStitchIndex !== -1) {
        const s = this.stitches[this.activeStitchIndex];
        if (s && !s.completed) {
          const ox = s.reverse ? s.endX : s.startX;
          const oy = s.reverse ? s.endY : s.startY;
          const tx = s.reverse ? s.startX : s.endX;
          const ty = s.reverse ? s.startY : s.endY;
          const vx = tx - ox;
          const vy = ty - oy;
          const lenSq = vx * vx + vy * vy || 1;
          const len = Math.sqrt(lenSq) || 1;
          const px = x - ox;
          const py = y - oy;
          const perpDist = Math.abs(px * vy - py * vx) / len;

          if (perpDist <= 42) {
            const proj = Math.max(0, Math.min(1, (px * vx + py * vy) / lenSq));
            if (proj > s.progress) {
              s.progress = proj;
              if (s.progress >= s.nextZipMilestone && s.progress < 0.9) {
                while (s.nextZipMilestone <= s.progress) {
                  s.nextZipMilestone += 0.25;
                }
                this.callbacks.onSutureProgress?.(s.progress, false, 0, s);
              }
              if (s.progress >= 0.9) {
                s.progress = 1;
                s.completed = true;
                this.activeStitchIndex = -1;
                const gain = this._awardScore(200);
                this.combo = Math.min(5, this.combo + 1);
                this.callbacks.onSutureProgress?.(1, true, gain, s);

                if (this.stitches.every((st) => st.completed)) {
                  this.cavityOpen = 0;
                  this.status = 'won';
                  this.score += Math.round(this.stability * 5 + this.timeLeft * 12);
                  this.stars =
                    this.stability >= 75 && this.timeLeft >= 16
                      ? 3
                      : this.stability >= 40
                        ? 2
                        : 1;
                  this.grade =
                    this.stars === 3 && this.wallHits === 0
                      ? 'S'
                      : this.stars === 3
                        ? 'A'
                        : this.stars === 2
                          ? 'B'
                          : 'C';
                  this.callbacks.onGameEnd?.('won', this.stars, this.grade, this.score);
                }
              }
            }
          }
        }
      }
    }

    this.lastPointer = { x, y };
  }

  /**
   * Handle pointer release, stopping any active cut, shard grab, or incomplete stitch.
   */
  handlePointerUp() {
    this.isPointerDown = false;
    if (this.incision) {
      this.incision.cutting = false;
    }
    for (const s of this.shards) {
      s.grabbed = false;
      s.wallProximity = 0;
    }
    if (this.activeStitchIndex !== -1) {
      const s = this.stitches[this.activeStitchIndex];
      if (s && !s.completed) {
        s.progress = 0;
        s.nextZipMilestone = 0.25;
      }
      this.activeStitchIndex = -1;
    }
  }

  /**
   * Transition to the specified surgical step, spawning initial cavity bleeders on Step 3.
   * @param {number} nextStep
   */
  advanceToStep(nextStep) {
    this.step = nextStep;
    if (nextStep === 3 && this.bleeders.length === 0) {
      for (let i = 0; i < this.currentCase.initialBleeders; i++) {
        this._spawnBleeder();
      }
    }
    this.callbacks.onStepChange?.(nextStep);
  }

  /**
   * Apply a surgical hazard penalty (channel wall hit or scalpel nick) with cooldown protection.
   * @param {number} [x]
   * @param {number} [y]
   * @param {'wall' | 'nick'} [reason='wall']
   * @param {number} [damage=15]
   */
  triggerHazard(x = this.lastPointer.x, y = this.lastPointer.y, reason = 'wall', damage = 15) {
    if (this.wallHitCooldown > 0 || this.status !== 'playing') return;
    this.stability = Math.max(0, this.stability - damage);
    this.combo = 1;
    this.wallHitCooldown = 0.35;
    this.wallHits += 1;

    if (
      this.step >= 3 &&
      (this.caseIndex >= 1 || this.wallHits % 2 === 0) &&
      this.bleeders.length < 3
    ) {
      this._spawnBleeder();
    }

    this.callbacks.onWallHit?.(this.stability, x, y, reason);

    if (this.stability <= 0) {
      this._triggerLoss();
    }
  }

  /**
   * Backwards-compatible alias for triggering a standard channel wall collision.
   */
  triggerWallHit() {
    this.triggerHazard(this.lastPointer.x, this.lastPointer.y, 'wall', 15);
  }

  /**
   * Compute a dynamic 9-point safe extraction path from the active shard's Y up to y = 115.
   * @returns {Array<{x: number, y: number}>}
   * @private
   */
  _buildSafePath() {
    const activeShard = this.shard;
    const startY = activeShard ? activeShard.y : 395;
    const points = [];

    if (startY > 140) {
      for (let i = 0; i < 8; i++) {
        const y = startY - ((startY - 140) * i) / 7;
        const x = getChannelCenterX(y, this.elapsedTime, this.currentCase);
        points.push({ x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) });
      }
      points.push({ x: 400, y: 115 });
    } else {
      for (let i = 0; i < 9; i++) {
        const y = startY - ((startY - 115) * i) / 8;
        points.push({ x: 400, y: Number(y.toFixed(2)) });
      }
    }

    return points;
  }

  /**
   * Expose live game state, case controls, and dynamic test targets on `window.__GAME__`.
   * @param {Object} [extraGetters={}] Optional visual state getters.
   * @param {() => boolean} [extraGetters.isShaking]
   * @param {() => boolean} [extraGetters.isFlashing]
   * @returns {Object} The installed debug hook object.
   */
  installDebugHook(extraGetters = {}) {
    const hook = {};
    Object.defineProperties(hook, {
      step: { enumerable: true, get: () => this.step },
      totalSteps: { enumerable: true, get: () => this.totalSteps },
      caseIndex: { enumerable: true, get: () => this.caseIndex },
      caseTitle: { enumerable: true, get: () => this.currentCase.title },
      stability: { enumerable: true, get: () => Number(this.stability.toFixed(2)) },
      timeLeft: { enumerable: true, get: () => Number(this.timeLeft.toFixed(2)) },
      status: { enumerable: true, get: () => this.status },
      activeTool: { enumerable: true, get: () => this.activeTool },
      stars: { enumerable: true, get: () => this.stars },
      grade: { enumerable: true, get: () => this.grade },
      score: { enumerable: true, get: () => this.score },
      combo: { enumerable: true, get: () => this.combo },
      wallHits: { enumerable: true, get: () => this.wallHits },
      gelCharges: { enumerable: true, get: () => this.gelCharges },
      cavityOpen: { enumerable: true, get: () => Number(this.cavityOpen.toFixed(3)) },
      bpm: { enumerable: true, get: () => this.getBpm() },
      isShaking: { enumerable: true, get: () => Boolean(extraGetters.isShaking?.()) },
      isFlashing: { enumerable: true, get: () => Boolean(extraGetters.isFlashing?.()) },
      logicalSize: {
        enumerable: true,
        get: () => ({ width: LOGICAL_WIDTH, height: LOGICAL_HEIGHT }),
      },
      targets: {
        enumerable: true,
        get: () => ({
          germs: this.germs.map((g) => ({
            id: g.id,
            x: Number(g.x.toFixed(2)),
            y: Number(g.y.toFixed(2)),
            radius: g.radius,
            cleanProgress: Number(g.cleanProgress.toFixed(3)),
            cleaned: g.cleaned,
          })),
          incision: {
            x: this.incision.x,
            startY: this.incision.startY,
            endY: this.incision.endY,
            progress: Number(this.incision.progress.toFixed(3)),
            cutting: this.incision.cutting,
            completed: this.incision.completed,
          },
          shard: this.shard
            ? {
                id: this.shard.id,
                x: Number(this.shard.x.toFixed(2)),
                y: Number(this.shard.y.toFixed(2)),
                radius: this.shard.radius,
                grabbed: this.shard.grabbed,
                extracted: this.shard.extracted,
                wallProximity: Number((this.shard.wallProximity || 0).toFixed(3)),
              }
            : null,
          shards: this.shards.map((s) => ({
            id: s.id,
            x: Number(s.x.toFixed(2)),
            y: Number(s.y.toFixed(2)),
            radius: s.radius,
            grabbed: s.grabbed,
            extracted: s.extracted,
            wallProximity: Number((s.wallProximity || 0).toFixed(3)),
            trayX: s.trayX,
            trayY: s.trayY,
          })),
          bleeders: this.bleeders.map((b) => ({
            id: b.id,
            x: b.x,
            y: b.y,
            radius: b.radius,
            active: b.active,
            sealed: b.sealed,
          })),
          wallTestPoint: { x: 305, y: 395 },
          safePath: this._buildSafePath(),
          stitches: this.stitches.map((s) => ({
            id: s.id,
            start: { x: s.startX, y: s.startY },
            end: { x: s.endX, y: s.endY },
            startX: s.startX,
            startY: s.startY,
            endX: s.endX,
            endY: s.endY,
            y: s.y,
            progress: Number(s.progress.toFixed(3)),
            completed: s.completed,
          })),
        }),
      },
      selectCase: {
        enumerable: true,
        value: (i) => this.selectCase(i),
      },
      getState: {
        enumerable: true,
        value: () => ({
          step: this.step,
          totalSteps: this.totalSteps,
          caseIndex: this.caseIndex,
          caseTitle: this.currentCase.title,
          stability: Number(this.stability.toFixed(2)),
          timeLeft: Number(this.timeLeft.toFixed(2)),
          status: this.status,
          activeTool: this.activeTool,
          stars: this.stars,
          grade: this.grade,
          score: this.score,
          combo: this.combo,
          wallHits: this.wallHits,
          gelCharges: this.gelCharges,
          cavityOpen: Number(this.cavityOpen.toFixed(3)),
          bpm: this.getBpm(),
        }),
      },
    });

    if (typeof window !== 'undefined') {
      window.__GAME__ = hook;
    }
    return hook;
  }
}
