import {
  LOGICAL_WIDTH,
  LOGICAL_HEIGHT,
  CHANNEL_HALF_WIDTH,
  getChannelCenterX,
} from './game.js';

const ECG_DEFAULT_WIDTH = 168;
const ECG_DEFAULT_HEIGHT = 42;
const ECG_BUFFER_LENGTH = 96;
const ECG_SAMPLE_INTERVAL = 0.02;

const CAVITY_BOUNDS = { x: 160, y: 80, width: 480, height: 360 };
const INCISION_X = 400;
const INCISION_TOP = 165;
const INCISION_BOTTOM = 365;
const DEFAULT_EXTRACT_ZONE = { x: 400, y: 115, radius: 30 };

const GERM_PALETTES = [
  {
    glow: 'rgba(74, 222, 128, 0.48)',
    body: '#22c55e',
    core: '#86efac',
    accent: '#dcfce7',
    burst: ['#4ade80', '#67e8f9', '#ecfeff', '#a7f3d0'],
  },
  {
    glow: 'rgba(192, 132, 252, 0.48)',
    body: '#a855f7',
    core: '#e9d5ff',
    accent: '#fae8ff',
    burst: ['#c084fc', '#67e8f9', '#f5d0fe', '#e879f9'],
  },
  {
    glow: 'rgba(251, 191, 36, 0.5)',
    body: '#f59e0b',
    core: '#fde68a',
    accent: '#fef3c7',
    burst: ['#fbbf24', '#fb923c', '#67e8f9', '#fef08a'],
  },
];

/**
 * Renders the 2D surgical theater, multi-layer living anatomy, particle effects,
 * custom surgical cursors, and scrolling P-QRS-T ECG monitor.
 */
export class GameRenderer {
  /**
   * @param {HTMLCanvasElement} gameCanvas
   * @param {HTMLCanvasElement} ecgCanvas
   */
  constructor(gameCanvas, ecgCanvas) {
    this.gameCanvas = gameCanvas;
    this.ecgCanvas = ecgCanvas;
    this.ctx = gameCanvas ? gameCanvas.getContext('2d') : null;
    this.ecgCtx = ecgCanvas ? ecgCanvas.getContext('2d') : null;

    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.flashAlpha = 0;
    this.noseGlow = 0;
    this.ecgSpike = 0;
    this.time = 0;

    this.particles = [];
    this.rings = [];
    this.swabTrails = [];
    this.floatingTexts = [];
    this.lastSwabPoint = null;

    this.ecgWidth = ECG_DEFAULT_WIDTH;
    this.ecgHeight = ECG_DEFAULT_HEIGHT;
    this.ecgPoints = new Array(ECG_BUFFER_LENGTH).fill(0);
    this.ecgPhase = 0;
    this.ecgSampleTimer = 0;
    this.dpr = 1;

    this.resize();
  }

  /**
   * Configures crisp devicePixelRatio backing store dimensions on both canvases.
   */
  resize() {
    this.dpr = Math.max(1, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);

    if (this.gameCanvas) {
      this.gameCanvas.width = Math.round(LOGICAL_WIDTH * this.dpr);
      this.gameCanvas.height = Math.round(LOGICAL_HEIGHT * this.dpr);
    }

    if (this.ecgCanvas) {
      const cw = this.ecgCanvas.clientWidth;
      const ch = this.ecgCanvas.clientHeight;
      this.ecgWidth = cw > 0 ? cw : ECG_DEFAULT_WIDTH;
      this.ecgHeight = ch > 0 ? ch : ECG_DEFAULT_HEIGHT;
      this.ecgCanvas.width = Math.round(this.ecgWidth * this.dpr);
      this.ecgCanvas.height = Math.round(this.ecgHeight * this.dpr);
    }
  }

  /**
   * Clears transient visual overlays when restarting or switching cases.
   */
  resetEffects() {
    this.shakeTime = 0;
    this.flashAlpha = 0;
    this.noseGlow = 0;
    this.ecgSpike = 0;
    this.particles = [];
    this.rings = [];
    this.swabTrails = [];
    this.floatingTexts = [];
    this.lastSwabPoint = null;
  }

  /**
   * Triggers screen shake, damage vignette, Operation nose buzz glow, and ECG tremor.
   */
  triggerDamage() {
    this.shakeTime = 0.36;
    this.shakeIntensity = 12;
    this.flashAlpha = 0.72;
    this.noseGlow = 1.0;
    this.ecgSpike = 1.0;
  }

  /** @returns {boolean} */
  isShaking() {
    return this.shakeTime > 0;
  }

  /** @returns {boolean} */
  isFlashing() {
    return this.flashAlpha > 0.05;
  }

  /**
   * Spawns antiseptic cyan/white foam bubbles around `(x, y)`.
   * @param {number} x
   * @param {number} y
   */
  spawnFoam(x, y) {
    const count = 4 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 16 + Math.random() * 44;
      this.particles.push({
        kind: 'foam',
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 14,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 10,
        radius: 2.6 + Math.random() * 4.2,
        life: 0,
        maxLife: 0.36 + Math.random() * 0.24,
        color: Math.random() > 0.32 ? '#67e8f9' : '#ffffff',
      });
    }
  }

  /**
   * Pushes fading translucent cyan antiseptic wet streaks (`life: 0..0.9s`) drawn on skin during Step 1.
   * @param {number} x
   * @param {number} y
   */
  addSwabTrail(x, y) {
    let prevX = x;
    let prevY = y;
    if (
      this.lastSwabPoint &&
      this.time - this.lastSwabPoint.time < 0.14 &&
      Math.hypot(x - this.lastSwabPoint.x, y - this.lastSwabPoint.y) < 54
    ) {
      prevX = this.lastSwabPoint.x;
      prevY = this.lastSwabPoint.y;
    }

    this.lastSwabPoint = { x, y, time: this.time };
    this.swabTrails.push({
      x,
      y,
      prevX,
      prevY,
      radius: 13 + Math.random() * 4.5,
      life: 0,
      maxLife: 0.9,
    });

    if (this.swabTrails.length > 140) {
      this.swabTrails.shift();
    }
  }

  /**
   * Spawns a burst of 14 colorful sterile sparkles + an expanding shockwave ring when a germ pops.
   * @param {number} x
   * @param {number} y
   * @param {number} [variant=0]
   */
  spawnGermBurst(x, y, variant = 0) {
    const palette = GERM_PALETTES[Math.abs(Math.round(variant)) % GERM_PALETTES.length];

    this.rings.push({
      x,
      y,
      startRadius: 10,
      endRadius: 50,
      color: '#67e8f9',
      innerColor: palette.core,
      life: 0,
      maxLife: 0.46,
    });

    for (let i = 0; i < 14; i += 1) {
      const angle = (i / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.28;
      const speed = 58 + Math.random() * 96;
      const color = palette.burst[i % palette.burst.length];
      this.particles.push({
        kind: 'sparkle',
        x: x + Math.cos(angle) * 4,
        y: y + Math.sin(angle) * 4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 14,
        radius: 3.4 + Math.random() * 3.2,
        rotation: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 8,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.26,
        color,
      });
    }
  }

  /**
   * Spawns crisp directional spark particles for scalpel cutting, proximity warnings,
   * wall collisions, and emerald Bio-Gel healing.
   * @param {number} x
   * @param {number} y
   * @param {string} [color='#fbbf24']
   * @param {number} [count=7]
   */
  spawnSparks(x, y, color = '#fbbf24', count = 7) {
    const total = Math.max(1, Math.min(28, Math.round(count)));
    for (let i = 0; i < total; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 65 + Math.random() * 135;
      this.particles.push({
        kind: 'spark',
        x: x + (Math.random() - 0.5) * 6,
        y: y + (Math.random() - 0.5) * 6,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18,
        length: 7 + Math.random() * 8,
        radius: 1.8 + Math.random() * 1.4,
        life: 0,
        maxLife: 0.26 + Math.random() * 0.22,
        color,
      });
    }
  }

  /**
   * Pushes an arcade callout banner that floats upward 28px with smooth scale pop
   * and alpha fade over 0.95s.
   * @param {number} x
   * @param {number} y
   * @param {string} text
   * @param {string} [color='#67e8f9']
   */
  addFloatingText(x, y, text, color = '#67e8f9') {
    if (!text) return;
    let spawnX = Math.max(104, Math.min(LOGICAL_WIDTH - 104, x));
    let spawnY = Math.max(62, Math.min(LOGICAL_HEIGHT - 30, y));

    // Avoid overlapping recently spawned banners nearby
    for (let i = this.floatingTexts.length - 1; i >= 0; i -= 1) {
      const other = this.floatingTexts[i];
      if (other.life < 0.28 && Math.hypot(other.x - spawnX, other.startY - spawnY) < 26) {
        spawnY = Math.max(52, spawnY - 22);
      }
    }

    this.floatingTexts.push({
      x: spawnX,
      y: spawnY,
      startY: spawnY,
      text: String(text),
      color,
      life: 0,
      maxLife: 0.95,
    });

    if (this.floatingTexts.length > 18) {
      this.floatingTexts.shift();
    }
  }

  /**
   * Advances animations, particles, swab trails, floating banners, and scrolling ECG state.
   * @param {number} dt
   * @param {object} game
   */
  update(dt, game) {
    this.time += dt;
    this.shakeTime = Math.max(0, this.shakeTime - dt);
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.0);
    this.noseGlow = Math.max(0, this.noseGlow - dt * 1.8);
    this.ecgSpike = Math.max(0, this.ecgSpike - dt * 2.2);

    this.particles = this.particles.filter((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const drag = p.kind === 'spark' ? 0.88 : 0.92;
      p.vx *= drag;
      p.vy *= drag;
      if (p.kind === 'spark') {
        p.vy += 120 * dt;
      }
      if (p.rotation !== undefined && p.spin) {
        p.rotation += p.spin * dt;
      }
      p.life += dt;
      return p.life < p.maxLife;
    });

    this.rings = this.rings.filter((r) => {
      r.life += dt;
      return r.life < r.maxLife;
    });

    this.swabTrails = this.swabTrails.filter((tr) => {
      tr.life += dt;
      return tr.life < tr.maxLife;
    });

    this.floatingTexts = this.floatingTexts.filter((ft) => {
      ft.life += dt;
      const t = Math.min(1, ft.life / ft.maxLife);
      const easeOut = 1 - Math.pow(1 - t, 3);
      ft.y = ft.startY - 28 * easeOut;
      return ft.life < ft.maxLife;
    });

    const stability = game ? (game.stability ?? 100) : 100;
    const isLost = Boolean(game && game.status === 'lost');
    const bpm = this._getEffectiveBpm(game);
    const cyclesPerSec = Math.max(0.85, Math.min(3.1, bpm / 60));

    this.ecgSampleTimer += dt;
    while (this.ecgSampleTimer >= ECG_SAMPLE_INTERVAL) {
      this.ecgSampleTimer -= ECG_SAMPLE_INTERVAL;
      this.ecgPoints.shift();

      if (isLost) {
        this.ecgPoints.push(0);
      } else {
        this.ecgPhase = (this.ecgPhase + ECG_SAMPLE_INTERVAL * cyclesPerSec) % 1;
        let sample = this._sampleEcgWave(this.ecgPhase);
        if (this.ecgSpike > 0) {
          sample += (Math.random() * 2 - 1) * 0.52 * this.ecgSpike;
        } else if (stability < 30) {
          sample += (Math.random() * 2 - 1) * 0.08;
        }
        this.ecgPoints.push(Math.max(-1.05, Math.min(1.05, sample)));
      }
    }
  }

  /**
   * Renders the full surgery scene and ECG monitor trace.
   * @param {object} game
   * @param {{x: number, y: number, down: boolean, inside: boolean}} pointer
   */
  render(game, pointer) {
    this._renderMainScene(game, pointer);
    this._renderEcg(game);
  }

  /**
   * Computes current effective patient BPM from game state.
   * @param {object} game
   * @returns {number}
   */
  _getEffectiveBpm(game) {
    if (!game) return 74;
    if (game.status === 'lost') return 0;
    if (typeof game.bpm === 'number' && game.bpm > 0) {
      return game.bpm;
    }
    const stability = Math.max(0, Math.min(100, game.stability ?? 100));
    const bleeders = this._getActiveBleederCount(game);
    return Math.round(72 + (100 - stability) * 0.92 + bleeders * 18);
  }

  /**
   * Counts unsealed active arterial bleeders.
   * @param {object} game
   * @returns {number}
   */
  _getActiveBleederCount(game) {
    if (!game || !Array.isArray(game.bleeders)) return 0;
    let count = 0;
    for (let i = 0; i < game.bleeders.length; i += 1) {
      const b = game.bleeders[i];
      if (b && !b.sealed && b.active !== false) {
        count += 1;
      }
    }
    return count;
  }

  /**
   * @param {number} phase Normalized cycle phase in [0, 1).
   * @returns {number}
   */
  _sampleEcgWave(phase) {
    const gaussian = (center, width, amp) => {
      const d = (phase - center) / width;
      return amp * Math.exp(-d * d);
    };

    return (
      gaussian(0.15, 0.04, 0.16) +
      gaussian(0.28, 0.013, -0.22) +
      gaussian(0.31, 0.014, 1.0) +
      gaussian(0.345, 0.015, -0.34) +
      gaussian(0.56, 0.055, 0.26)
    );
  }

  /**
   * Renders the 800x520 operating theater, anatomy, props, steps, particles, cursor, and UI banners.
   * @param {object} game
   * @param {{x: number, y: number, down: boolean, inside: boolean}} pointer
   */
  _renderMainScene(game, pointer) {
    const ctx = this.ctx;
    if (!ctx) return;

    const step = game ? game.step : 1;
    const open = Math.max(0, Math.min(1, game?.cavityOpen ?? 0));
    const activeBleeders = this._getActiveBleederCount(game);

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    if (this.shakeTime > 0) {
      const mag = this.shakeIntensity * (this.shakeTime / 0.36);
      ctx.translate((Math.random() * 2 - 1) * mag, (Math.random() * 2 - 1) * mag);
    }

    // 1. Operating theater backdrop + dual cursor-tracking surgical spotlight
    this._drawOperatingTheater(ctx, pointer);

    // 2. Expressive Operation patient character + sterile fenestrated drape
    this._drawPatientAndDrape(ctx, game, pointer, activeBleeders);

    // 3. Left & Right brushed stainless-steel surgical props
    this._drawLeftKidneyDish(ctx, game);
    this._drawRightInstrumentStand(ctx, game);

    // 4. Multi-layer living anatomy, parting skin flaps, and arterial bleeders inside cavity window
    this._drawCavitySystem(ctx, game, open);

    // 5. Metallic window bezel & stainless-steel surgical retractors hooking parted skin edges
    this._drawCavityBezel(ctx);
    if (open > 0.12 && step === 3) {
      this._drawSurgicalRetractors(ctx, open);
    }

    // 6. Step-specific foreground overlays
    if (step === 1) {
      this._drawStepOneDisinfect(ctx, game);
    } else if (step === 2) {
      this._drawStepTwoIncise(ctx, game);
    } else if (step === 4) {
      this._drawStepFourSuture(ctx, game, pointer);
    }

    // 7. Shockwave rings & particle systems
    this._drawRings(ctx);
    this._drawParticles(ctx);

    // 8. Custom vector surgical instrument cursor
    if (pointer && pointer.inside) {
      const activeTool = (game && (game.activeTool || game.tool)) || 'swab';
      this._drawToolCursor(ctx, activeTool, pointer, game);
    }

    ctx.restore();

    // 9. Critical heartbeat edge vignette + hit flash vignette + crisp floating callouts
    this._drawEdgeVignettes(ctx, game);
    this._drawFloatingTexts(ctx);
  }

  /**
   * Draws sterile dark-teal surgical cloth background, grid, and dual cursor-tracking OR spotlights.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x: number, y: number, inside?: boolean}} pointer
   */
  _drawOperatingTheater(ctx, pointer) {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    bgGrad.addColorStop(0, '#092229');
    bgGrad.addColorStop(0.55, '#071a20');
    bgGrad.addColorStop(1, '#040e12');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Fine sub-grid + major sterile grid
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.025)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 20; x < LOGICAL_WIDTH; x += 40) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_HEIGHT);
    }
    for (let y = 20; y < LOGICAL_HEIGHT; y += 40) {
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_WIDTH, y);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(103, 232, 249, 0.055)';
    ctx.beginPath();
    for (let x = 0; x <= LOGICAL_WIDTH; x += 40) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_HEIGHT);
    }
    for (let y = 0; y <= LOGICAL_HEIGHT; y += 40) {
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_WIDTH, y);
    }
    ctx.stroke();

    // Dynamic cursor-tracking dual surgical spotlight
    const px = pointer && typeof pointer.x === 'number' ? pointer.x : 400;
    const py = pointer && typeof pointer.y === 'number' ? pointer.y : 260;
    const targetX = 400 + (px - 400) * 0.46;
    const targetY = 260 + (py - 260) * 0.46;

    const spotA = ctx.createRadialGradient(
      targetX - 34,
      targetY - 26,
      22,
      targetX - 18,
      targetY - 14,
      360
    );
    spotA.addColorStop(0, 'rgba(224, 242, 254, 0.16)');
    spotA.addColorStop(0.45, 'rgba(56, 189, 248, 0.065)');
    spotA.addColorStop(1, 'rgba(6, 21, 26, 0)');
    ctx.fillStyle = spotA;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const spotB = ctx.createRadialGradient(
      targetX + 38,
      targetY + 22,
      18,
      targetX + 20,
      targetY + 12,
      310
    );
    spotB.addColorStop(0, 'rgba(254, 249, 195, 0.09)');
    spotB.addColorStop(0.5, 'rgba(20, 184, 166, 0.05)');
    spotB.addColorStop(1, 'rgba(6, 21, 26, 0)');
    ctx.fillStyle = spotB;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  }

  /**
   * Draws expressive Operation patient torso, head, dynamic eyes, drape, and red nose bulb.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} game
   * @param {{x: number, y: number}} pointer
   * @param {number} activeBleeders
   */
  _drawPatientAndDrape(ctx, game, pointer, activeBleeders) {
    // Patient shoulders & torso silhouette
    const skinGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    skinGrad.addColorStop(0, '#f4c7a5');
    skinGrad.addColorStop(0.48, '#e8b08a');
    skinGrad.addColorStop(1, '#d69770');

    ctx.fillStyle = skinGrad;
    ctx.strokeStyle = '#9c5f40';
    ctx.lineWidth = 2.5;

    ctx.beginPath();
    ctx.moveTo(140, 520);
    ctx.quadraticCurveTo(132, 148, 182, 98);
    ctx.quadraticCurveTo(244, 58, 336, 56);
    ctx.lineTo(464, 56);
    ctx.quadraticCurveTo(556, 58, 618, 98);
    ctx.quadraticCurveTo(668, 148, 660, 520);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Patient ears
    ctx.fillStyle = '#eab592';
    ctx.beginPath();
    ctx.ellipse(311, 28, 9, 15, -0.15, 0, Math.PI * 2);
    ctx.ellipse(489, 28, 9, 15, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Patient head silhouette at top
    const headGrad = ctx.createRadialGradient(400, 18, 12, 400, 30, 92);
    headGrad.addColorStop(0, '#fae0cb');
    headGrad.addColorStop(1, '#eeb894');
    ctx.beginPath();
    ctx.ellipse(400, 29, 88, 53, 0, 0, Math.PI * 2);
    ctx.fillStyle = headGrad;
    ctx.fill();
    ctx.stroke();

    // Light blue surgical scrub cap rim at very top of head
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(400, 29, 87, 52, 0, 0, Math.PI * 2);
    ctx.clip();
    const capGrad = ctx.createLinearGradient(0, -10, 0, 12);
    capGrad.addColorStop(0, '#0284c7');
    capGrad.addColorStop(1, '#38bdf8');
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.moveTo(305, -6);
    ctx.lineTo(495, -6);
    ctx.lineTo(490, 6);
    ctx.quadraticCurveTo(400, 13, 310, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // Dynamic facial expression
    this._drawPatientExpression(ctx, game, pointer, activeBleeders);

    // Surgical teal fenestrated drape around cavity window [160, 80, 480, 360]
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    this._roundedRectPath(
      ctx,
      CAVITY_BOUNDS.x,
      CAVITY_BOUNDS.y,
      CAVITY_BOUNDS.width,
      CAVITY_BOUNDS.height,
      26
    );
    ctx.clip('evenodd');

    // Drape cloth covering torso outside the window
    const drapeGrad = ctx.createLinearGradient(0, 66, 0, LOGICAL_HEIGHT);
    drapeGrad.addColorStop(0, '#0f766e');
    drapeGrad.addColorStop(0.55, '#0d5f59');
    drapeGrad.addColorStop(1, '#083f3b');
    ctx.fillStyle = drapeGrad;
    this._roundedRectPath(ctx, 130, 68, 540, LOGICAL_HEIGHT - 64, 18);
    ctx.fill();

    // Drape border seam & sterile fold lines
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.22)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(138, 135);
    ctx.lineTo(158, 155);
    ctx.moveTo(662, 135);
    ctx.lineTo(642, 155);
    ctx.moveTo(138, 388);
    ctx.lineTo(158, 370);
    ctx.moveTo(662, 388);
    ctx.lineTo(642, 370);
    ctx.moveTo(220, 444);
    ctx.lineTo(205, 512);
    ctx.moveTo(580, 444);
    ctx.lineTo(595, 512);
    ctx.stroke();

    // Reinforced sterile fenestration collar around window
    this._roundedRectPath(
      ctx,
      CAVITY_BOUNDS.x - 12,
      CAVITY_BOUNDS.y - 10,
      CAVITY_BOUNDS.width + 24,
      CAVITY_BOUNDS.height + 20,
      32
    );
    ctx.strokeStyle = 'rgba(153, 246, 228, 0.16)';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.restore();

    // Iconic "Operation" glossy red nose bulb at (400, 46)
    this._drawNoseBulb(ctx, 400, 46);
  }

  /**
   * Renders dynamic eyes, eyebrows, rosy cheeks, or panic sweat drop on the patient's head.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} game
   * @param {{x: number, y: number}} pointer
   * @param {number} activeBleeders
   */
  _drawPatientExpression(ctx, game, pointer, activeBleeders) {
    const status = game ? game.status : 'playing';
    const stability = game ? (game.stability ?? 100) : 100;
    const isPanicked = this.noseGlow > 0 || stability < 45 || activeBleeders > 0;

    const leftEye = { x: 363, y: 23 };
    const rightEye = { x: 437, y: 23 };

    ctx.save();

    if (status === 'won') {
      // Rosy relieved cheeks
      ctx.fillStyle = 'rgba(244, 114, 182, 0.36)';
      ctx.beginPath();
      ctx.ellipse(344, 37, 13, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(456, 37, 13, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Happy upward curved eye arcs
      ctx.strokeStyle = '#6b341e';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(leftEye.x, leftEye.y + 4, 12, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(rightEye.x, rightEye.y + 4, 12, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();

      // Gentle happy eyebrows
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(leftEye.x, leftEye.y - 1, 14, 1.22 * Math.PI, 1.78 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rightEye.x, rightEye.y - 1, 14, 1.22 * Math.PI, 1.78 * Math.PI);
      ctx.stroke();
    } else if (status === 'lost') {
      // Dizzy X eyes
      ctx.strokeStyle = '#5c2815';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      [leftEye, rightEye].forEach((eye) => {
        ctx.beginPath();
        ctx.moveTo(eye.x - 8, eye.y - 6);
        ctx.lineTo(eye.x + 8, eye.y + 6);
        ctx.moveTo(eye.x + 8, eye.y - 6);
        ctx.lineTo(eye.x - 8, eye.y + 6);
        ctx.stroke();
      });
    } else if (isPanicked) {
      // Wide-open cartoon eyes with pupils tracking pointer
      const px = pointer && typeof pointer.x === 'number' ? pointer.x : 400;
      const py = pointer && typeof pointer.y === 'number' ? pointer.y : 260;

      [leftEye, rightEye].forEach((eye, idx) => {
        // White sclera
        ctx.beginPath();
        ctx.ellipse(eye.x, eye.y, 12.5, 10, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#6b341e';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Tracking pupil
        const dx = px - eye.x;
        const dy = py - eye.y;
        const angle = Math.atan2(dy, dx);
        const dist = Math.min(4.8, Math.hypot(dx, dy) * 0.025);
        const jitter = this.noseGlow > 0.2 ? Math.sin(this.time * 48 + idx) * 1.1 : 0;
        const pupX = eye.x + Math.cos(angle) * dist + jitter;
        const pupY = eye.y + Math.sin(angle) * (dist * 0.72);

        ctx.beginPath();
        ctx.arc(pupX, pupY, 4.6, 0, Math.PI * 2);
        ctx.fillStyle = '#1e293b';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(pupX - 1.5, pupY - 1.5, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      });

      // Worried angled eyebrows
      ctx.strokeStyle = '#6b341e';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(leftEye.x - 11, leftEye.y - 10);
      ctx.lineTo(leftEye.x + 10, leftEye.y - 14);
      ctx.moveTo(rightEye.x - 10, rightEye.y - 14);
      ctx.lineTo(rightEye.x + 11, rightEye.y - 10);
      ctx.stroke();

      // Animated blue sweat drop on right temple
      const dropCycle = (this.time * 1.35) % 1;
      const dropX = 466;
      const dropY = 14 + dropCycle * 18;
      const dropAlpha = dropCycle < 0.8 ? 0.92 : (1 - dropCycle) * 4.5;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, dropAlpha));
      const dropGrad = ctx.createLinearGradient(dropX, dropY - 7, dropX, dropY + 6);
      dropGrad.addColorStop(0, '#bae6fd');
      dropGrad.addColorStop(1, '#0284c7');
      ctx.fillStyle = dropGrad;
      ctx.beginPath();
      ctx.moveTo(dropX, dropY - 7);
      ctx.quadraticCurveTo(dropX + 6, dropY, dropX + 4.5, dropY + 3.5);
      ctx.arc(dropX, dropY + 3.5, 4.5, 0, Math.PI);
      ctx.quadraticCurveTo(dropX - 6, dropY, dropX, dropY - 7);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    } else {
      // Calm sleeping curved eyelids
      ctx.strokeStyle = 'rgba(115, 62, 38, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(leftEye.x, leftEye.y - 2, 12.5, 0.16 * Math.PI, 0.84 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rightEye.x, rightEye.y - 2, 12.5, 0.16 * Math.PI, 0.84 * Math.PI);
      ctx.stroke();

      // Subtle relaxed lashes/brows
      ctx.strokeStyle = 'rgba(115, 62, 38, 0.38)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(leftEye.x, leftEye.y - 8, 13, 1.2 * Math.PI, 1.8 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rightEye.x, rightEye.y - 8, 13, 1.2 * Math.PI, 1.8 * Math.PI);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Draws the glossy Operation red nose bulb centered at `(x, y)`.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x
   * @param {number} y
   */
  _drawNoseBulb(ctx, x, y) {
    const pulse = this.noseGlow > 0 ? 1 + Math.sin(this.time * 42) * 0.13 * this.noseGlow : 1;
    const radius = 15 * pulse;

    if (this.noseGlow > 0) {
      const glowRadius = 40 + this.noseGlow * 30;
      const glow = ctx.createRadialGradient(x, y, 4, x, y, glowRadius);
      glow.addColorStop(0, `rgba(254, 226, 226, ${0.95 * this.noseGlow})`);
      glow.addColorStop(0.42, `rgba(239, 68, 68, ${0.82 * this.noseGlow})`);
      glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, glowRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Metallic plastic socket collar
    ctx.beginPath();
    ctx.arc(x, y, radius + 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#7f1d1d';
    ctx.fill();
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Glossy red bulb
    const bulbGrad = ctx.createRadialGradient(x - 4, y - 5, 2, x, y, radius);
    bulbGrad.addColorStop(0, this.noseGlow > 0.2 ? '#fff1f2' : '#fca5a5');
    bulbGrad.addColorStop(0.38, '#ef4444');
    bulbGrad.addColorStop(1, '#991b1b');
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = bulbGrad;
    ctx.fill();

    // Specular highlight
    ctx.beginPath();
    ctx.ellipse(x - 5, y - 5, 4.8, 2.6, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fill();
  }

  /**
   * Draws Left Prop at `(78, 260)`: Brushed Stainless-Steel Kidney Dish holding extracted shards.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} game
   */
  _drawLeftKidneyDish(ctx, game) {
    const cx = 78;
    const cy = 260;

    const kidneyPath = (scale = 1) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.beginPath();
      ctx.moveTo(10, -78);
      ctx.bezierCurveTo(-48, -78, -56, 78, 10, 78);
      ctx.bezierCurveTo(44, 78, 44, 34, 24, 10);
      ctx.quadraticCurveTo(13, 0, 24, -10);
      ctx.bezierCurveTo(44, -34, 44, -78, 10, -78);
      ctx.closePath();
      ctx.restore();
    };

    ctx.save();

    // Table drop shadow
    ctx.save();
    ctx.translate(4, 7);
    kidneyPath(1.02);
    ctx.fillStyle = 'rgba(2, 8, 12, 0.55)';
    ctx.fill();
    ctx.restore();

    // Outer brushed stainless-steel rim
    const rimGrad = ctx.createLinearGradient(cx - 52, cy - 78, cx + 42, cy + 78);
    rimGrad.addColorStop(0, '#f8fafc');
    rimGrad.addColorStop(0.28, '#cbd5e1');
    rimGrad.addColorStop(0.55, '#64748b');
    rimGrad.addColorStop(0.82, '#e2e8f0');
    rimGrad.addColorStop(1, '#475569');
    kidneyPath(1);
    ctx.fillStyle = rimGrad;
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Recessed inner basin
    const basinGrad = ctx.createLinearGradient(cx - 42, cy - 60, cx + 32, cy + 60);
    basinGrad.addColorStop(0, '#334155');
    basinGrad.addColorStop(0.38, '#64748b');
    basinGrad.addColorStop(0.75, '#94a3b8');
    basinGrad.addColorStop(1, '#475569');
    kidneyPath(0.84);
    ctx.fillStyle = basinGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Brushed metallic specular sheen inside dish
    ctx.save();
    kidneyPath(0.82);
    ctx.clip();
    const sheen = ctx.createLinearGradient(cx - 45, cy - 35, cx + 35, cy + 15);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(0.5, 'rgba(241, 245, 249, 0.22)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(cx - 55, cy - 80, 110, 160);

    // Draw every extracted shard sitting inside the kidney dish
    const rawShards = (game && (game.shards || (game.shard ? [game.shard] : []))) || [];
    const extracted = rawShards.filter((s) => s && s.extracted);
    for (let i = 0; i < extracted.length; i += 1) {
      const s = extracted[i];
      const fallbackOffset = (i - (extracted.length - 1) * 0.5) * 24;
      const sx = s.trayX || cx - 4 + (i % 2) * 7;
      const sy = s.trayY || cy + fallbackOffset;
      this._drawTrayShard(ctx, sx, sy, s, i);
    }
    ctx.restore();

    // Subtle tray caption
    ctx.fillStyle = 'rgba(148, 163, 184, 0.58)';
    ctx.font = '700 8.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SPECIMEN TRAY', cx - 2, cy + 93);

    ctx.restore();
  }

  /**
   * Draws an extracted shard resting inside the stainless kidney dish with specular gleam.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x
   * @param {number} y
   * @param {object} shard
   * @param {number} index
   */
  _drawTrayShard(ctx, x, y, shard, index) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((shard.angle ?? index * 0.85) + 0.3);
    ctx.scale(0.82, 0.82);

    // Contact shadow inside dish
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.ellipse(2, 4, 13, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Faceted metallic fragment
    const grad = ctx.createLinearGradient(-12, -13, 12, 13);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.45, '#cbd5e1');
    grad.addColorStop(1, '#475569');
    ctx.beginPath();
    ctx.moveTo(-2, -14);
    ctx.lineTo(10, -6);
    ctx.lineTo(13, 7);
    ctx.lineTo(2, 14);
    ctx.lineTo(-11, 8);
    ctx.lineTo(-9, -5);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Animated specular gleam
    const gleamAlpha = 0.55 + 0.4 * Math.sin(this.time * 3.4 + index * 1.9);
    ctx.fillStyle = `rgba(255, 255, 255, ${gleamAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.lineTo(4, -3);
    ctx.lineTo(-1, 4);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  /**
   * Draws Right Prop at `(722, 260)`: Sterile Instrument & Bio-Gel Stand with gauze pads
   * and `game.gelCharges` glowing emerald Bio-Gel ampoules.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} game
   */
  _drawRightInstrumentStand(ctx, game) {
    const cx = 722;
    const cy = 260;
    const w = 94;
    const h = 166;
    const x = cx - w / 2;
    const y = cy - h / 2;

    ctx.save();

    // Drop shadow
    this._roundedRectPath(ctx, x + 4, y + 7, w, h, 16);
    ctx.fillStyle = 'rgba(2, 8, 12, 0.55)';
    ctx.fill();

    // Outer metallic tray lip
    const trayRim = ctx.createLinearGradient(x, y, x + w, y + h);
    trayRim.addColorStop(0, '#f8fafc');
    trayRim.addColorStop(0.32, '#cbd5e1');
    trayRim.addColorStop(0.65, '#64748b');
    trayRim.addColorStop(1, '#94a3b8');
    this._roundedRectPath(ctx, x, y, w, h, 16);
    ctx.fillStyle = trayRim;
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Recessed inner tray surface
    const innerGrad = ctx.createLinearGradient(x + 7, y + 7, x + w - 7, y + h - 7);
    innerGrad.addColorStop(0, '#334155');
    innerGrad.addColorStop(0.5, '#475569');
    innerGrad.addColorStop(1, '#1e293b');
    this._roundedRectPath(ctx, x + 6, y + 6, w - 12, h - 12, 11);
    ctx.fillStyle = innerGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.6)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Upper compartment: Folded sterile gauze pads
    const pads = [
      { ox: -5, oy: -42, rot: -0.08 },
      { ox: 4, oy: -36, rot: 0.06 },
    ];
    pads.forEach((pad) => {
      ctx.save();
      ctx.translate(cx + pad.ox, cy + pad.oy);
      ctx.rotate(pad.rot);

      this._roundedRectPath(ctx, -25, -20, 50, 40, 5);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.fill();

      this._roundedRectPath(ctx, -26, -22, 50, 40, 5);
      const gauzeGrad = ctx.createLinearGradient(-26, -22, 24, 18);
      gauzeGrad.addColorStop(0, '#ffffff');
      gauzeGrad.addColorStop(1, '#e2e8f0');
      ctx.fillStyle = gauzeGrad;
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Woven sterile gauze cross-hatching + fold crease
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (let gx = -18; gx <= 16; gx += 8) {
        ctx.moveTo(gx, -18);
        ctx.lineTo(gx, 14);
      }
      for (let gy = -14; gy <= 10; gy += 8) {
        ctx.moveTo(-22, gy);
        ctx.lineTo(20, gy);
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
      ctx.beginPath();
      ctx.moveTo(-22, -2);
      ctx.lineTo(20, -2);
      ctx.stroke();
      ctx.restore();
    });

    // Divider bar inside tray
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.24)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 12, cy + 4);
    ctx.lineTo(x + w - 12, cy + 4);
    ctx.stroke();

    // Lower compartment: Glowing emerald Bio-Gel ampoules
    const gelCharges = Math.max(0, Math.round(game?.gelCharges ?? 0));
    const slotCount = Math.max(3, gelCharges, game?.maxGelCharges || 3);
    const rackWidth = 66;
    const spacing = slotCount > 1 ? rackWidth / (slotCount - 1) : 0;
    const startX = slotCount > 1 ? cx - rackWidth / 2 : cx;
    const vialY = cy + 42;

    for (let i = 0; i < slotCount; i += 1) {
      const vx = startX + i * spacing;
      const filled = i < gelCharges;

      // Ampoule socket ring
      ctx.beginPath();
      ctx.ellipse(vx, vialY + 21, 8.5, 4, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();

      if (filled) {
        // Emerald bioluminescent aura
        const pulse = 0.75 + 0.25 * Math.sin(this.time * 3.8 + i * 1.1);
        const aura = ctx.createRadialGradient(vx, vialY, 2, vx, vialY, 19);
        aura.addColorStop(0, `rgba(52, 211, 153, ${(0.55 * pulse).toFixed(2)})`);
        aura.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(vx, vialY, 19, 0, Math.PI * 2);
        ctx.fill();

        // Glass vial body
        const vialGrad = ctx.createLinearGradient(vx - 6, vialY - 16, vx + 6, vialY + 18);
        vialGrad.addColorStop(0, '#a7f3d0');
        vialGrad.addColorStop(0.35, '#10b981');
        vialGrad.addColorStop(1, '#047857');
        this._roundedRectPath(ctx, vx - 6, vialY - 14, 12, 34, 5);
        ctx.fillStyle = vialGrad;
        ctx.fill();
        ctx.strokeStyle = '#d1fae5';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Silver crimp neck & cap
        this._roundedRectPath(ctx, vx - 4.5, vialY - 20, 9, 6.5, 2);
        ctx.fillStyle = '#e2e8f0';
        ctx.fill();
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Glass specular streak & bubble
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(vx - 2.6, vialY - 9);
        ctx.lineTo(vx - 2.6, vialY + 12);
        ctx.stroke();
      } else {
        // Spent translucent empty vial slot silhouette
        this._roundedRectPath(ctx, vx - 5, vialY - 10, 10, 28, 4);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    ctx.fillStyle = 'rgba(148, 163, 184, 0.58)';
    ctx.font = '700 8.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BIO-GEL STAND', cx, cy + 96);

    ctx.restore();
  }

  /**
   * Computes horizontal skin flap displacement at vertical coordinate `y` for opening `open` in [0, 1].
   * Covers [160..400] and [400..640] when `open === 0`, parting outward by `open * 185` (and opening
   * to expose the full 480px cavity as `open -> 1`).
   * @param {number} y
   * @param {number} open
   * @returns {number}
   */
  _getSkinPartShift(y, open) {
    if (open <= 0.001) return 0;
    const ny = (y - 260) / 180;
    const baseShift = open * 185 + Math.pow(open, 2.2) * 39;
    const endPinch = 1 - open * 0.84;
    const profile = Math.max(0, 1 - endPinch * ny * ny);
    return baseShift * profile;
  }

  /**
   * Renders the multi-layer living anatomy, Step 3 extraction channel, parting skin flaps,
   * and arterial bleeders inside the `[160, 80, 480, 360]` cavity clip.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} game
   * @param {number} open
   */
  _drawCavitySystem(ctx, game, open) {
    ctx.save();
    this._roundedRectPath(
      ctx,
      CAVITY_BOUNDS.x + 2,
      CAVITY_BOUNDS.y + 2,
      CAVITY_BOUNDS.width - 4,
      CAVITY_BOUNDS.height - 4,
      24
    );
    ctx.clip();

    // 1. Deep Living Anatomy Layer (visible whenever open > 0.02)
    if (open > 0.02) {
      this._drawDeepLivingAnatomy(ctx, game);
      if (game && game.step === 3) {
        this._drawStepThreeExtractionChannel(ctx, game);
      }
    }

    // 2. Parting Warm Skin Flaps Layer
    this._drawPartingSkinFlaps(ctx, open);

    // 3. Active & Sealed Arterial Bleeders
    this._drawArterialBleeders(ctx, game);

    ctx.restore();
  }

  /**
   * Draws rich thoracic/abdominal tissue, breathing lung lobes, beating sculpted heart,
   * and 3D-shaded ivory ribcage arches.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} game
   */
  _drawDeepLivingAnatomy(ctx, game) {
    const isLost = Boolean(game && game.status === 'lost');
    const bpm = this._getEffectiveBpm(game);

    // Rich multi-stop thoracic/abdominal tissue background
    const cavityGrad = ctx.createRadialGradient(400, 250, 32, 400, 260, 310);
    cavityGrad.addColorStop(0, '#8d242f');
    cavityGrad.addColorStop(0.45, '#681620');
    cavityGrad.addColorStop(0.8, '#460d14');
    cavityGrad.addColorStop(1, '#29060a');
    ctx.fillStyle = cavityGrad;
    ctx.fillRect(
      CAVITY_BOUNDS.x,
      CAVITY_BOUNDS.y,
      CAVITY_BOUNDS.width,
      CAVITY_BOUNDS.height
    );

    // Subtle muscular fascia striations
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.08)';
    ctx.lineWidth = 2;
    for (let y = 105; y <= 425; y += 22) {
      ctx.beginPath();
      ctx.moveTo(170, y);
      ctx.quadraticCurveTo(400, y + 12, 630, y);
      ctx.stroke();
    }

    // Wet tissue specular highlights on deep fascia
    ctx.fillStyle = 'rgba(255, 228, 230, 0.07)';
    ctx.beginPath();
    ctx.ellipse(340, 145, 52, 16, -0.2, 0, Math.PI * 2);
    ctx.ellipse(475, 318, 58, 18, 0.24, 0, Math.PI * 2);
    ctx.fill();

    // Lower visceral abdominal folds
    const visceraGrad = ctx.createLinearGradient(0, 320, 0, 435);
    visceraGrad.addColorStop(0, 'rgba(190, 75, 91, 0.26)');
    visceraGrad.addColorStop(1, 'rgba(110, 30, 42, 0.34)');
    ctx.fillStyle = visceraGrad;
    ctx.strokeStyle = 'rgba(253, 164, 175, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(305, 376, 92, 40, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(496, 378, 90, 38, -0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Breathing Lung Lobes at (245, 255) and (548, 225)
    const breathWave = isLost ? 0 : Math.sin(this.time * 1.8);
    this._drawLungLobe(ctx, 245, 255, -1, breathWave);
    this._drawLungLobe(ctx, 548, 225, 1, breathWave);

    // Animated Beating Heart at (265, 168)
    const beatPulse = isLost
      ? 0
      : Math.pow(Math.max(0, Math.sin((this.time * bpm * Math.PI) / 30)), 4);
    const heartScale = 1 + 0.09 * beatPulse;
    this._drawBeatingHeart(ctx, 265, 168, heartScale);

    // 3D-Shaded Ribcage Arches along left & right walls
    this._drawRibcageArches(ctx);
  }

  /**
   * Draws a gently breathing lung lobe with pleural gradient, fissure crease, and wet sheen.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x
   * @param {number} y
   * @param {-1 | 1} side
   * @param {number} breathWave
   */
  _drawLungLobe(ctx, x, y, side, breathWave) {
    const scaleX = 1 + 0.048 * breathWave;
    const scaleY = 1 + 0.036 * breathWave;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scaleX, scaleY);

    // Soft organ shadow
    ctx.fillStyle = 'rgba(20, 4, 8, 0.42)';
    ctx.beginPath();
    ctx.ellipse(side * 4, 7, 56, 74, side * 0.22, 0, Math.PI * 2);
    ctx.fill();

    // Pleural spongy tissue gradient
    const lungGrad = ctx.createRadialGradient(-side * 12, -18, 8, 0, 0, 78);
    lungGrad.addColorStop(0, '#f497a3');
    lungGrad.addColorStop(0.52, '#be4b5b');
    lungGrad.addColorStop(1, '#7a1f2e');

    ctx.beginPath();
    ctx.moveTo(0, -72);
    ctx.bezierCurveTo(side * 54, -64, side * 66, 26, side * 38, 68);
    ctx.bezierCurveTo(side * 12, 82, -side * 34, 62, -side * 40, 18);
    ctx.bezierCurveTo(-side * 46, -26, -side * 26, -68, 0, -72);
    ctx.closePath();
    ctx.fillStyle = lungGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(254, 205, 211, 0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Interlobar fissure crease
    ctx.strokeStyle = 'rgba(88, 16, 28, 0.52)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(side * 46, -8);
    ctx.quadraticCurveTo(side * 6, 8, -side * 36, 24);
    ctx.stroke();

    // Wet pleural specular highlight
    ctx.fillStyle = 'rgba(255, 241, 242, 0.24)';
    ctx.beginPath();
    ctx.ellipse(side * 14, -28, 11, 26, side * 0.32, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Draws the sculpted animated beating heart at `(x, y)` with aortic arch and coronary vessels.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x
   * @param {number} y
   * @param {number} scale
   */
  _drawBeatingHeart(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Pericardial drop shadow
    ctx.fillStyle = 'rgba(18, 3, 7, 0.5)';
    ctx.beginPath();
    ctx.ellipse(4, 8, 42, 48, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Superior Vena Cava (right-upper venous vessel)
    ctx.fillStyle = '#6d28d9';
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 1.4;
    this._roundedRectPath(ctx, -26, -46, 13, 24, 5);
    ctx.fill();
    ctx.stroke();

    // Sculpted Aortic Arch + 3 ascending arterial trunks
    const aortaGrad = ctx.createLinearGradient(-12, -54, 18, -20);
    aortaGrad.addColorStop(0, '#f87171');
    aortaGrad.addColorStop(0.5, '#dc2626');
    aortaGrad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = aortaGrad;
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 1.5;

    // 3 small superior arterial branches
    [-8, 0, 8].forEach((bx, idx) => {
      this._roundedRectPath(ctx, bx - 3, -57 + idx * 1.5, 6, 13, 2.5);
      ctx.fill();
    });

    ctx.beginPath();
    ctx.moveTo(-14, -26);
    ctx.bezierCurveTo(-16, -52, 18, -54, 22, -26);
    ctx.lineTo(10, -22);
    ctx.bezierCurveTo(8, -38, -4, -38, -3, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sculpted Right & Left Ventricles
    const heartGrad = ctx.createRadialGradient(-8, -8, 5, 0, 4, 50);
    heartGrad.addColorStop(0, '#fb7185');
    heartGrad.addColorStop(0.38, '#dc2626');
    heartGrad.addColorStop(0.78, '#991b1b');
    heartGrad.addColorStop(1, '#5c0b12');

    ctx.beginPath();
    ctx.moveTo(-4, -26);
    ctx.bezierCurveTo(28, -32, 44, -6, 32, 22);
    ctx.bezierCurveTo(22, 40, 10, 46, 4, 48);
    ctx.bezierCurveTo(-14, 44, -36, 22, -36, -4);
    ctx.bezierCurveTo(-36, -24, -18, -30, -4, -26);
    ctx.closePath();
    ctx.fillStyle = heartGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(254, 202, 202, 0.35)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Left atrium auricle lobe
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.ellipse(21, -20, 11, 8, 0.35, 0, Math.PI * 2);
    ctx.fill();

    // Branching Coronary Vessels across ventricular wall
    ctx.strokeStyle = 'rgba(127, 29, 29, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, -16);
    ctx.quadraticCurveTo(4, 6, 3, 34);
    ctx.moveTo(2, 2);
    ctx.quadraticCurveTo(15, 10, 21, 22);
    ctx.moveTo(1, 12);
    ctx.quadraticCurveTo(-12, 20, -17, 28);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(254, 165, 165, 0.48)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Wet epicardial specular gleam
    ctx.fillStyle = 'rgba(255, 241, 242, 0.42)';
    ctx.beginPath();
    ctx.ellipse(-15, -6, 6.5, 15, -0.28, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Draws 3D-shaded ivory ribcage arches with inner shadows along left and right cavity walls.
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawRibcageArches(ctx) {
    ctx.save();
    ctx.lineCap = 'round';

    for (let i = 0; i < 4; i += 1) {
      const yBase = 108 + i * 44;
      const reach = 122 - i * 11;

      // Cast shadow onto underlying organs
      ctx.strokeStyle = 'rgba(15, 3, 6, 0.36)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(156, yBase + 2);
      ctx.quadraticCurveTo(216, yBase + 22, 160 + reach, yBase + 10);
      ctx.moveTo(644, yBase + 2);
      ctx.quadraticCurveTo(584, yBase + 22, 640 - reach, yBase + 10);
      ctx.stroke();

      // Ivory 3D bone base stroke
      const leftRibGrad = ctx.createLinearGradient(160, yBase - 8, 160 + reach, yBase + 12);
      leftRibGrad.addColorStop(0, '#cbd5e1');
      leftRibGrad.addColorStop(0.5, '#fef3c7');
      leftRibGrad.addColorStop(1, 'rgba(226, 232, 240, 0.72)');
      ctx.strokeStyle = leftRibGrad;
      ctx.lineWidth = 10.5;
      ctx.beginPath();
      ctx.moveTo(156, yBase - 4);
      ctx.quadraticCurveTo(216, yBase + 16, 160 + reach, yBase + 4);
      ctx.stroke();

      const rightRibGrad = ctx.createLinearGradient(640, yBase - 8, 640 - reach, yBase + 12);
      rightRibGrad.addColorStop(0, '#cbd5e1');
      rightRibGrad.addColorStop(0.5, '#fef3c7');
      rightRibGrad.addColorStop(1, 'rgba(226, 232, 240, 0.72)');
      ctx.strokeStyle = rightRibGrad;
      ctx.beginPath();
      ctx.moveTo(644, yBase - 4);
      ctx.quadraticCurveTo(584, yBase + 16, 640 - reach, yBase + 4);
      ctx.stroke();

      // Top ridge bone specular highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(158, yBase - 6);
      ctx.quadraticCurveTo(216, yBase + 13, 160 + reach - 3, yBase + 2);
      ctx.moveTo(642, yBase - 6);
      ctx.quadraticCurveTo(584, yBase + 13, 640 - reach + 3, yBase + 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Draws Step 3 glossy anatomical extraction channel, animated scrolling centerline guide,
   * `"EXTRACT HERE"` emerald drop ring, proximity electric radar, and all unextracted shards.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} game
   */
  _drawStepThreeExtractionChannel(ctx, game) {
    const yStart = 138;
    const yEnd = 406;
    const stepY = 4;
    const elapsedTime = game?.elapsedTime || 0;
    const currentCase = game?.currentCase;
    const halfW = currentCase?.channelHalfWidth || CHANNEL_HALF_WIDTH;

    const leftWall = [];
    const rightWall = [];
    const centerLine = [];

    for (let y = yStart; y <= yEnd; y += stepY) {
      const cx = getChannelCenterX(y, elapsedTime, currentCase);
      leftWall.push({ x: cx - halfW, y });
      rightWall.push({ x: cx + halfW, y });
      centerLine.push({ x: cx, y });
    }

    ctx.save();

    // Recessed vascular channel trough
    ctx.beginPath();
    leftWall.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    for (let i = rightWall.length - 1; i >= 0; i -= 1) {
      ctx.lineTo(rightWall[i].x, rightWall[i].y);
    }
    ctx.closePath();

    const chGrad = ctx.createLinearGradient(0, yStart, 0, yEnd);
    chGrad.addColorStop(0, 'rgba(62, 10, 18, 0.88)');
    chGrad.addColorStop(0.5, 'rgba(42, 6, 12, 0.92)');
    chGrad.addColorStop(1, 'rgba(25, 3, 7, 0.95)');
    ctx.fillStyle = chGrad;
    ctx.fill();

    const strokePolyline = (pts) => {
      ctx.beginPath();
      for (let i = 0; i < pts.length; i += 1) {
        if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
        else ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
    };

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Glossy anatomical channel walls (outer glow + fleshy ridge + wet highlight)
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.3)';
    ctx.lineWidth = 11;
    strokePolyline(leftWall);
    strokePolyline(rightWall);

    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 4.2;
    strokePolyline(leftWall);
    strokePolyline(rightWall);

    ctx.strokeStyle = 'rgba(255, 241, 242, 0.7)';
    ctx.lineWidth = 1.3;
    strokePolyline(leftWall);
    strokePolyline(rightWall);

    // Animated scrolling dashed centerline guide flowing upward toward (400, 115)
    ctx.save();
    ctx.setLineDash([7, 9]);
    ctx.lineDashOffset = (this.time * 42) % 16;
    ctx.strokeStyle = 'rgba(110, 231, 183, 0.36)';
    ctx.lineWidth = 2.2;
    strokePolyline(centerLine);
    ctx.restore();

    // Glowing emerald "EXTRACT HERE" drop ring at (400, 115)
    const ez = game?.extractionTarget || DEFAULT_EXTRACT_ZONE;
    const ezRadius = ez.radius || 30;
    const pulse = 0.9 + 0.1 * Math.sin(this.time * 4.8);

    const zoneGlow = ctx.createRadialGradient(ez.x, ez.y, 4, ez.x, ez.y, ezRadius * 1.55);
    zoneGlow.addColorStop(0, 'rgba(52, 211, 153, 0.46)');
    zoneGlow.addColorStop(0.6, 'rgba(16, 185, 129, 0.16)');
    zoneGlow.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = zoneGlow;
    ctx.beginPath();
    ctx.arc(ez.x, ez.y, ezRadius * 1.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(ez.x, ez.y);
    ctx.rotate(this.time * 0.65);
    ctx.beginPath();
    ctx.arc(0, 0, ezRadius * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#d1fae5';
    ctx.font = '800 9.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EXTRACT', ez.x, ez.y - 5);
    ctx.fillText('HERE', ez.x, ez.y + 6);

    // Draw all unextracted shards + Proximity Electric Radar
    const shards = (game && (game.shards || (game.shard ? [game.shard] : []))) || [];
    for (let i = 0; i < shards.length; i += 1) {
      const shard = shards[i];
      if (!shard || shard.extracted) continue;

      if ((shard.wallProximity || 0) > 0.15) {
        this._drawProximityRadarArcs(ctx, shard, elapsedTime, currentCase, halfW);
      }
      this._drawActiveShard(ctx, shard, i);
    }

    ctx.restore();
  }

  /**
   * Draws jagged electric amber/yellow warning arcs between a shard and the nearest channel wall.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} shard
   * @param {number} elapsedTime
   * @param {object} currentCase
   * @param {number} halfW
   */
  _drawProximityRadarArcs(ctx, shard, elapsedTime, currentCase, halfW) {
    const prox = Math.max(0, Math.min(1, shard.wallProximity || 0));
    const clampedY = Math.max(138, Math.min(406, shard.y));
    const cx = getChannelCenterX(clampedY, elapsedTime, currentCase);
    const leftX = cx - halfW;
    const rightX = cx + halfW;
    const nearLeft = Math.abs(shard.x - leftX) <= Math.abs(shard.x - rightX);
    const wallX = nearLeft ? leftX : rightX;

    const dangerColor = prox > 0.68 ? '#ef4444' : prox > 0.4 ? '#f97316' : '#fbbf24';

    ctx.save();

    // Pulsing warning aura around shard & wall contact point
    const halo = ctx.createRadialGradient(shard.x, shard.y, 4, shard.x, shard.y, 28 + prox * 10);
    halo.addColorStop(0, 'rgba(251, 191, 36, 0)');
    halo.addColorStop(0.7, `rgba(251, 191, 36, ${(0.22 * prox).toFixed(2)})`);
    halo.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(shard.x, shard.y, 28 + prox * 10, 0, Math.PI * 2);
    ctx.fill();

    // 2 jagged lightning radar arcs to nearest wall
    const arcCount = prox > 0.55 ? 3 : 2;
    for (let a = 0; a < arcCount; a += 1) {
      const yOffset = (a - (arcCount - 1) * 0.5) * 10;
      const targetY = Math.max(138, Math.min(406, clampedY + yOffset));
      const targetWallX =
        getChannelCenterX(targetY, elapsedTime, currentCase) + (nearLeft ? -halfW : halfW);

      ctx.beginPath();
      const segments = 5;
      for (let s = 0; s <= segments; s += 1) {
        const t = s / segments;
        let lx = shard.x + (targetWallX - shard.x) * t;
        let ly = shard.y + (targetY - shard.y) * t;
        if (s > 0 && s < segments) {
          const jitter = Math.sin(this.time * 55 + s * 3.1 + a * 2.3) * (4 + prox * 5);
          ly += jitter;
          lx += Math.cos(this.time * 47 + s * 2.7) * 2.2;
        }
        if (s === 0) ctx.moveTo(lx, ly);
        else ctx.lineTo(lx, ly);
      }
      ctx.strokeStyle = dangerColor;
      ctx.lineWidth = 1.6 + prox * 1.4;
      ctx.stroke();

      // Inner hot yellow-white filament
      ctx.strokeStyle = 'rgba(254, 249, 195, 0.85)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    // Contact spark node on the wall
    ctx.beginPath();
    ctx.arc(wallX, clampedY, 3.2 + prox * 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fef08a';
    ctx.fill();

    ctx.restore();
  }

  /**
   * Draws an unextracted foreign shard inside the deep surgical channel.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} shard
   * @param {number} index
   */
  _drawActiveShard(ctx, shard, index) {
    ctx.save();
    ctx.translate(shard.x, shard.y);

    if (shard.grabbed) {
      ctx.beginPath();
      ctx.arc(0, 0, (shard.radius || 14) + 9, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = 'rgba(103, 232, 249, 0.18)';
      ctx.fill();
    } else {
      const beacon = (shard.radius || 14) + 5 + Math.sin(this.time * 5 + index) * 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, beacon, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.58)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.rotate(shard.angle || index * 0.45);
    const scale = (shard.radius || 14) / 14;
    ctx.scale(scale, scale);

    const shardGrad = ctx.createLinearGradient(-13, -14, 14, 14);
    shardGrad.addColorStop(0, '#ffffff');
    shardGrad.addColorStop(0.45, '#cbd5e1');
    shardGrad.addColorStop(1, '#475569');

    ctx.beginPath();
    ctx.moveTo(-2, -15);
    ctx.lineTo(11, -6);
    ctx.lineTo(14, 8);
    ctx.lineTo(2, 15);
    ctx.lineTo(-12, 9);
    ctx.lineTo(-10, -5);
    ctx.closePath();
    ctx.fillStyle = shardGrad;
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Specular facet highlight
    ctx.beginPath();
    ctx.moveTo(-4, -9);
    ctx.lineTo(5, -4);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.fill();

    ctx.restore();
  }

  /**
   * Draws left & right warm abdominal skin flaps covering `[160..400]` and `[400..640]`
   * when `open === 0`, and parting smoothly outward as `open -> 1`.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} open
   */
  _drawPartingSkinFlaps(ctx, open) {
    const topY = CAVITY_BOUNDS.y;
    const botY = CAVITY_BOUNDS.y + CAVITY_BOUNDS.height;
    const leftX = CAVITY_BOUNDS.x;
    const rightX = CAVITY_BOUNDS.x + CAVITY_BOUNDS.width;

    const skinGrad = ctx.createRadialGradient(400, 240, 30, 400, 260, 290);
    skinGrad.addColorStop(0, '#f6ceb0');
    skinGrad.addColorStop(0.6, '#ebb48e');
    skinGrad.addColorStop(1, '#d89972');

    if (open <= 0.002) {
      // Closed seamless warm skin covering entire cavity window
      ctx.fillStyle = skinGrad;
      ctx.fillRect(leftX, topY, CAVITY_BOUNDS.width, CAVITY_BOUNDS.height);

      // Subtle natural abdominal linea alba & soft contour shading
      const contour = ctx.createLinearGradient(leftX, 0, rightX, 0);
      contour.addColorStop(0, 'rgba(124, 67, 40, 0.18)');
      contour.addColorStop(0.2, 'rgba(124, 67, 40, 0)');
      contour.addColorStop(0.5, 'rgba(255, 247, 237, 0.14)');
      contour.addColorStop(0.8, 'rgba(124, 67, 40, 0)');
      contour.addColorStop(1, 'rgba(124, 67, 40, 0.18)');
      ctx.fillStyle = contour;
      ctx.fillRect(leftX, topY, CAVITY_BOUNDS.width, CAVITY_BOUNDS.height);
      return;
    }

    const steps = 36;
    const leftEdge = [];
    const rightEdge = [];
    for (let i = 0; i <= steps; i += 1) {
      const y = topY + ((botY - topY) * i) / steps;
      const shift = this._getSkinPartShift(y, open);
      leftEdge.push({ x: INCISION_X - shift, y });
      rightEdge.push({ x: INCISION_X + shift, y });
    }

    ctx.save();

    // Cast shadow from parted skin flaps onto deep organs
    ctx.strokeStyle = 'rgba(12, 2, 5, 0.52)';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    leftEdge.forEach((pt, i) => {
      if (i === 0) ctx.moveTo(pt.x + 4, pt.y);
      else ctx.lineTo(pt.x + 4, pt.y);
    });
    rightEdge.forEach((pt, i) => {
      if (i === 0) ctx.moveTo(pt.x - 4, pt.y);
      else ctx.lineTo(pt.x - 4, pt.y);
    });
    ctx.stroke();

    // Left warm skin flap
    ctx.beginPath();
    ctx.moveTo(leftX - 4, topY - 4);
    leftEdge.forEach((pt) => ctx.lineTo(pt.x, pt.y));
    ctx.lineTo(leftX - 4, botY + 4);
    ctx.closePath();
    ctx.fillStyle = skinGrad;
    ctx.fill();

    // Right warm skin flap
    ctx.beginPath();
    ctx.moveTo(rightX + 4, topY - 4);
    rightEdge.forEach((pt) => ctx.lineTo(pt.x, pt.y));
    ctx.lineTo(rightX + 4, botY + 4);
    ctx.closePath();
    ctx.fillStyle = skinGrad;
    ctx.fill();

    // 3D Subcutaneous dermis rim along parted flap edges
    const strokeEdge = (pts) => {
      ctx.beginPath();
      pts.forEach((pt, i) => {
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
    };

    ctx.strokeStyle = '#be123c';
    ctx.lineWidth = 5.5;
    strokeEdge(leftEdge);
    strokeEdge(rightEdge);

    ctx.strokeStyle = '#fda4af';
    ctx.lineWidth = 1.8;
    strokeEdge(leftEdge);
    strokeEdge(rightEdge);

    ctx.restore();
  }

  /**
   * Draws 4 gleaming stainless-steel surgical retractors hooking the parted skin edges.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} open
   */
  _drawSurgicalRetractors(ctx, open) {
    const anchorYs = [184, 336];
    const alpha = Math.min(1, (open - 0.12) / 0.25);

    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);

    anchorYs.forEach((ry) => {
      const shift = this._getSkinPartShift(ry, open);
      const leftHookX = INCISION_X - shift;
      const rightHookX = INCISION_X + shift;

      this._drawSingleRetractor(ctx, leftHookX, ry, -1);
      this._drawSingleRetractor(ctx, rightHookX, ry, 1);
    });

    ctx.restore();
  }

  /**
   * Draws one stainless-steel surgical retractor hooking the skin edge at `(hookX, hookY)`.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} hookX
   * @param {number} hookY
   * @param {-1 | 1} dir `-1` pulls left, `1` pulls right.
   */
  _drawSingleRetractor(ctx, hookX, hookY, dir) {
    const outerX = dir < 0 ? 128 : 672;

    ctx.save();

    // Drop shadow
    ctx.strokeStyle = 'rgba(2, 8, 12, 0.45)';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(outerX, hookY + 4);
    ctx.lineTo(hookX + dir * 2, hookY + 4);
    ctx.stroke();

    // Fenestrated stainless shaft pulling outward across cavity bezel
    const metalGrad = ctx.createLinearGradient(0, hookY - 8, 0, hookY + 8);
    metalGrad.addColorStop(0, '#f8fafc');
    metalGrad.addColorStop(0.45, '#94a3b8');
    metalGrad.addColorStop(0.8, '#e2e8f0');
    metalGrad.addColorStop(1, '#475569');

    this._roundedRectPath(
      ctx,
      Math.min(outerX, hookX),
      hookY - 5.5,
      Math.abs(outerX - hookX),
      11,
      4
    );
    ctx.fillStyle = metalGrad;
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Machined grip slot along retractor handle
    const slotStart = hookX + dir * 16;
    const slotEnd = outerX - dir * 10;
    if (Math.abs(slotEnd - slotStart) > 12) {
      this._roundedRectPath(
        ctx,
        Math.min(slotStart, slotEnd),
        hookY - 2,
        Math.abs(slotEnd - slotStart),
        4,
        2
      );
      ctx.fillStyle = '#1e293b';
      ctx.fill();
    }

    // Curved 3-prong retractor claw hooking over the parted skin lip
    const clawGrad = ctx.createLinearGradient(hookX - 8, hookY - 13, hookX + 8, hookY + 13);
    clawGrad.addColorStop(0, '#ffffff');
    clawGrad.addColorStop(0.5, '#cbd5e1');
    clawGrad.addColorStop(1, '#475569');

    this._roundedRectPath(ctx, hookX - 5, hookY - 13, 10, 26, 3.5);
    ctx.fillStyle = clawGrad;
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Prong grooves & specular glint
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(hookX - 3, hookY - 4);
    ctx.lineTo(hookX + 3, hookY - 4);
    ctx.moveTo(hookX - 3, hookY + 4);
    ctx.lineTo(hookX + 3, hookY + 4);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(hookX - dir * 2, hookY - 10);
    ctx.lineTo(hookX - dir * 2, hookY + 10);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Draws active pulsing arterial bleeders (`"GEL [5]"`) and sealed shimmering emerald Bio-Gel patches.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} game
   */
  _drawArterialBleeders(ctx, game) {
    const bleeders = (game && game.bleeders) || [];
    if (!bleeders.length) return;

    for (let i = 0; i < bleeders.length; i += 1) {
      const b = bleeders[i];
      if (!b || b.active === false) continue;

      if (b.sealed) {
        this._drawSealedBioGelPatch(ctx, b, i);
      } else {
        this._drawActiveBleeder(ctx, b, i);
      }
    }
  }

  /**
   * Draws an active arterial bleeder with expanding red ripple, spurting droplets, and `"GEL [5]"` tag.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} b
   * @param {number} index
   */
  _drawActiveBleeder(ctx, b, index) {
    const r = b.radius || 16;
    const ripple = (this.time * 1.7 + index * 0.35) % 1;
    const pulse = 1 + 0.16 * Math.sin(this.time * 11 + index);

    ctx.save();
    ctx.translate(b.x, b.y);

    // Expanding red warning ripple
    ctx.beginPath();
    ctx.arc(0, 0, r + ripple * 24, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(248, 113, 113, ${(0.85 * (1 - ripple)).toFixed(2)})`;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Arterial pool glow
    const pool = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.35 * pulse);
    pool.addColorStop(0, '#fecaca');
    pool.addColorStop(0.32, '#ef4444');
    pool.addColorStop(0.75, '#991b1b');
    pool.addColorStop(1, 'rgba(127, 29, 29, 0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.35 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Ruptured vessel core
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = '#dc2626';
    ctx.fill();
    ctx.strokeStyle = '#fecaca';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Animated tiny spurting arterial droplets
    for (let d = 0; d < 4; d += 1) {
      const t = (this.time * 2.4 + d * 0.25 + index * 0.17) % 1;
      const angle = -Math.PI * 0.8 + d * 0.52;
      const dx = Math.cos(angle) * (4 + t * 18);
      const dy = Math.sin(angle) * (4 + t * 16) + t * t * 12;
      ctx.globalAlpha = 1 - t;
      ctx.beginPath();
      ctx.arc(dx, dy, 2.3 * (1 - t * 0.4), 0, Math.PI * 2);
      ctx.fillStyle = '#f87171';
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Crisp "GEL [5]" micro-tag
    const tagY = -r - 13;
    this._roundedRectPath(ctx, -23, tagY - 8, 46, 15, 5);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fill();
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.fillStyle = '#6ee7b7';
    ctx.font = '800 8.8px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GEL [5]', 0, tagY - 0.5);

    ctx.restore();
  }

  /**
   * Draws a sealed arterial bleeder covered by a shimmering emerald/cyan Bio-Gel patch.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} b
   * @param {number} index
   */
  _drawSealedBioGelPatch(ctx, b, index) {
    const r = (b.radius || 16) * 1.05;
    const shimmer = 0.82 + 0.18 * Math.sin(this.time * 3.5 + index);

    ctx.save();
    ctx.translate(b.x, b.y);

    const gelGrad = ctx.createRadialGradient(-3, -4, 2, 0, 0, r * 1.2);
    gelGrad.addColorStop(0, `rgba(167, 243, 208, ${(0.72 * shimmer).toFixed(2)})`);
    gelGrad.addColorStop(0.55, `rgba(16, 185, 129, ${(0.52 * shimmer).toFixed(2)})`);
    gelGrad.addColorStop(1, 'rgba(6, 182, 212, 0.08)');

    ctx.beginPath();
    for (let i = 0; i <= 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      const rad = r * (0.94 + 0.07 * Math.sin(a * 3 + index));
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = gelGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Specular hydrogel highlight
    ctx.fillStyle = 'rgba(236, 254, 255, 0.65)';
    ctx.beginPath();
    ctx.ellipse(-4, -5, 4.5, 2.2, -0.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Draws the brushed metallic bezel around the surgical cavity window.
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawCavityBezel(ctx) {
    this._roundedRectPath(
      ctx,
      CAVITY_BOUNDS.x,
      CAVITY_BOUNDS.y,
      CAVITY_BOUNDS.width,
      CAVITY_BOUNDS.height,
      26
    );
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 6;
    ctx.stroke();

    this._roundedRectPath(
      ctx,
      CAVITY_BOUNDS.x - 2,
      CAVITY_BOUNDS.y - 2,
      CAVITY_BOUNDS.width + 4,
      CAVITY_BOUNDS.height + 4,
      28
    );
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  /**
   * Step 1 (`Disinfect`): Violet surgical marker dashed line `(400, 165..365)`,
   * translucent cyan antiseptic wet swab trails, and multi-variant squirming bacteria colonies.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} game
   */
  _drawStepOneDisinfect(ctx, game) {
    ctx.save();
    this._roundedRectPath(
      ctx,
      CAVITY_BOUNDS.x + 3,
      CAVITY_BOUNDS.y + 3,
      CAVITY_BOUNDS.width - 6,
      CAVITY_BOUNDS.height - 6,
      23
    );
    ctx.clip();

    // Translucent cyan antiseptic wet swab streaks on skin
    for (let i = 0; i < this.swabTrails.length; i += 1) {
      const tr = this.swabTrails[i];
      const alpha = Math.max(0, 1 - tr.life / tr.maxLife);
      ctx.save();
      ctx.strokeStyle = `rgba(34, 211, 238, ${(0.22 * alpha).toFixed(3)})`;
      ctx.lineWidth = tr.radius * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tr.prevX, tr.prevY);
      ctx.lineTo(tr.x, tr.y);
      ctx.stroke();

      ctx.strokeStyle = `rgba(236, 254, 255, ${(0.18 * alpha).toFixed(3)})`;
      ctx.lineWidth = tr.radius * 0.7;
      ctx.beginPath();
      ctx.moveTo(tr.prevX - 2, tr.prevY - 2);
      ctx.lineTo(tr.x - 2, tr.y - 2);
      ctx.stroke();
      ctx.restore();
    }

    // Gentian-violet pre-op surgical marker dashed line down (400, 165..365)
    ctx.save();
    ctx.strokeStyle = 'rgba(139, 92, 246, 0.68)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(INCISION_X, INCISION_TOP);
    ctx.lineTo(INCISION_X, INCISION_BOTTOM);
    ctx.stroke();
    ctx.setLineDash([]);

    // Perpendicular alignment cross-ticks along marker
    ctx.strokeStyle = 'rgba(124, 58, 237, 0.52)';
    ctx.lineWidth = 1.8;
    for (let y = INCISION_TOP; y <= INCISION_BOTTOM; y += 50) {
      ctx.beginPath();
      ctx.moveTo(INCISION_X - 8, y);
      ctx.lineTo(INCISION_X + 8, y);
      ctx.stroke();
    }
    ctx.restore();

    // Multi-variant bacteria colonies
    const germs = (game && game.germs) || [];
    for (let i = 0; i < germs.length; i += 1) {
      this._drawGermColony(ctx, germs[i], i);
    }

    ctx.restore();
  }

  /**
   * Draws an expressive squirming bacteria colony (`green`, `purple`, `amber-spined`)
   * with a crisp circular progress ring.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} germ
   * @param {number} index
   */
  _drawGermColony(ctx, germ, index) {
    if (!germ) return;
    const progress = Math.max(0, Math.min(1, germ.cleanProgress ?? 0));
    if (germ.cleaned || progress >= 1) return;

    const variant = Math.abs(Math.round(germ.variant ?? index)) % 3;
    const palette = GERM_PALETTES[variant];
    const baseRadius = germ.radius || 26;
    const scale = Math.max(0.22, 1 - progress * 0.72);
    const alpha = Math.max(0.16, 1 - progress * 0.85);
    const squirmSpeed = 4.6 + progress * 7;
    const wobble = Math.sin(this.time * squirmSpeed + index * 1.9) * 0.085;

    ctx.save();
    ctx.translate(germ.x, germ.y);

    // Circular disinfection progress ring at full radius
    if (progress > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, baseRadius + 8, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.25)';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(
        0,
        0,
        baseRadius + 8,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * progress
      );
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    ctx.globalAlpha = alpha;
    ctx.scale(scale * (1 + wobble), scale * (1 - wobble));

    // Bio-glow aura
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, baseRadius * 1.48);
    aura.addColorStop(0, palette.glow);
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius * 1.48, 0, Math.PI * 2);
    ctx.fill();

    // Variant-specific appendages & membrane
    if (variant === 2) {
      // Amber-spined pathogen: sharp pulsing corona spines
      const spineCount = 12;
      ctx.fillStyle = '#d97706';
      for (let s = 0; s < spineCount; s += 1) {
        const a = (s / spineCount) * Math.PI * 2 + this.time * 0.7;
        const rTip = baseRadius * (1.28 + 0.12 * Math.sin(this.time * 7 + s * 1.7));
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.13) * baseRadius * 0.76, Math.sin(a - 0.13) * baseRadius * 0.76);
        ctx.lineTo(Math.cos(a) * rTip, Math.sin(a) * rTip);
        ctx.lineTo(Math.cos(a + 0.13) * baseRadius * 0.76, Math.sin(a + 0.13) * baseRadius * 0.76);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Green / Purple squirming cilia
      const ciliaCount = variant === 1 ? 8 : 11;
      ctx.strokeStyle = palette.body;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let c = 0; c < ciliaCount; c += 1) {
        const a =
          (c / ciliaCount) * Math.PI * 2 +
          Math.sin(this.time * 5.2 + c + index) * 0.16;
        const rIn = baseRadius * 0.76;
        const rOut = baseRadius * (1.18 + 0.12 * Math.sin(this.time * 6.4 + c * 2));
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
        ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
        ctx.stroke();
      }
    }

    // Undulating bacterium membrane
    const lobes = variant === 1 ? 16 : 12;
    const freq = variant === 1 ? 5 : 3;
    ctx.beginPath();
    for (let l = 0; l <= lobes; l += 1) {
      const a = (l / lobes) * Math.PI * 2;
      const r =
        baseRadius * (0.87 + 0.13 * Math.sin(a * freq + this.time * 4.2 + index));
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (l === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = palette.body;
    ctx.fill();
    ctx.strokeStyle = palette.core;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Organelle vacuoles
    ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
    ctx.beginPath();
    ctx.arc(-baseRadius * 0.28, baseRadius * 0.28, baseRadius * 0.15, 0, Math.PI * 2);
    ctx.arc(baseRadius * 0.32, baseRadius * 0.2, baseRadius * 0.11, 0, Math.PI * 2);
    ctx.fill();

    // Expressive mischievous eyes (widen when scrubbed!)
    const eyeSpread = Math.max(4.5, baseRadius * 0.22);
    const eyeR = progress > 0.3 ? 3.8 : 3.1;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-eyeSpread, -3, eyeR, 0, Math.PI * 2);
    ctx.arc(eyeSpread, -3, eyeR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-eyeSpread - 1, -4, 1.2, 0, Math.PI * 2);
    ctx.arc(eyeSpread - 1, -4, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Tiny grumpy brow on amber-spined variant or O-mouth when being scrubbed
    if (progress > 0.25) {
      ctx.beginPath();
      ctx.arc(0, 4.5, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
    } else if (variant === 2) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-eyeSpread - 3, -8);
      ctx.lineTo(-2, -5.5);
      ctx.moveTo(eyeSpread + 3, -8);
      ctx.lineTo(2, -5.5);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Step 2 (`Incise`): Violet surgical cut guide `(400, 165)` to `(400, 365)`,
   * parting crimson incision line above the cut point, directional downward arrow guide,
   * and glowing laser target reticle at `165 + incision.progress * 200`.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} game
   */
  _drawStepTwoIncise(ctx, game) {
    const incision = (game && game.incision) || {};
    const cutX = incision.x ?? INCISION_X;
    const startY = incision.startY ?? INCISION_TOP;
    const endY = incision.endY ?? INCISION_BOTTOM;
    const progress = Math.max(
      0,
      Math.min(1, incision.progress ?? game?.incisionProgress ?? 0)
    );
    const currentY = startY + progress * (endY - startY);

    ctx.save();

    // Soft surgical corridor lane
    const laneGrad = ctx.createLinearGradient(cutX - 24, 0, cutX + 24, 0);
    laneGrad.addColorStop(0, 'rgba(139, 92, 246, 0)');
    laneGrad.addColorStop(0.5, 'rgba(139, 92, 246, 0.16)');
    laneGrad.addColorStop(1, 'rgba(139, 92, 246, 0)');
    ctx.fillStyle = laneGrad;
    ctx.fillRect(cutX - 24, startY - 6, 48, endY - startY + 12);

    // Remaining violet surgical cut guide dashed line
    ctx.strokeStyle = '#8b5cf6';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(cutX, currentY);
    ctx.lineTo(cutX, endY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Start & end bracket ticks
    ctx.strokeStyle = 'rgba(124, 58, 237, 0.78)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cutX - 12, startY);
    ctx.lineTo(cutX + 12, startY);
    ctx.moveTo(cutX - 12, endY);
    ctx.lineTo(cutX + 12, endY);
    ctx.stroke();

    // Parting crimson incision line above current cut point
    if (progress > 0.005) {
      const cutLen = currentY - startY;
      const samples = 20;
      ctx.beginPath();
      for (let i = 0; i <= samples; i += 1) {
        const t = i / samples;
        const y = startY + cutLen * t;
        const halfGap = Math.sin(t * Math.PI) * (3.2 + progress * 3.6);
        const px = cutX - halfGap;
        if (i === 0) ctx.moveTo(px, y);
        else ctx.lineTo(px, y);
      }
      for (let i = samples; i >= 0; i -= 1) {
        const t = i / samples;
        const y = startY + cutLen * t;
        const halfGap = Math.sin(t * Math.PI) * (3.2 + progress * 3.6);
        ctx.lineTo(cutX + halfGap, y);
      }
      ctx.closePath();
      ctx.fillStyle = '#450a0a';
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }

    // Animated directional downward arrow chevrons below currentY
    if (endY - currentY > 24) {
      const scroll = (this.time * 38) % 24;
      for (let y = currentY + 18 + scroll; y <= endY - 8; y += 24) {
        const fade = Math.max(0.25, 1 - (y - currentY) / 180);
        ctx.strokeStyle = `rgba(124, 58, 237, ${(0.82 * fade).toFixed(2)})`;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cutX - 8, y - 5);
        ctx.lineTo(cutX, y + 3);
        ctx.lineTo(cutX + 8, y - 5);
        ctx.stroke();
      }
    }

    // Glowing laser target reticle at (cutX, currentY)
    const reticlePulse = 1 + 0.14 * Math.sin(this.time * 8);
    const r = 14 * reticlePulse;

    const laserGlow = ctx.createRadialGradient(cutX, currentY, 2, cutX, currentY, 26);
    laserGlow.addColorStop(0, 'rgba(244, 63, 94, 0.55)');
    laserGlow.addColorStop(0.55, 'rgba(168, 85, 247, 0.24)');
    laserGlow.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = laserGlow;
    ctx.beginPath();
    ctx.arc(cutX, currentY, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cutX, currentY, r, 0, Math.PI * 2);
    ctx.stroke();

    // Laser reticle cardinal crosshairs
    ctx.strokeStyle = '#fda4af';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cutX - r - 5, currentY);
    ctx.lineTo(cutX - r + 4, currentY);
    ctx.moveTo(cutX + r - 4, currentY);
    ctx.lineTo(cutX + r + 5, currentY);
    ctx.moveTo(cutX, currentY - r - 5);
    ctx.lineTo(cutX, currentY - r + 4);
    ctx.moveTo(cutX, currentY + r - 4);
    ctx.lineTo(cutX, currentY + r + 5);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cutX, currentY, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = '#fff1f2';
    ctx.fill();

    ctx.restore();
  }

  /**
   * Step 4 (`Suture`): Pinched skin incision seam along `(400, 165..365)` closing completely
   * as stitches finish, general `(startX, startY) -> (endX, endY)` angled/horizontal dotted guides,
   * glowing anchor nodes, curved catenary monofilament blue thread, and crisp tied X-knots.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} game
   * @param {{x: number, y: number, down: boolean, inside: boolean}} pointer
   */
  _drawStepFourSuture(ctx, game, pointer) {
    const sutures = (game && (game.stitches || game.sutures)) || [];
    const totalCount = sutures.length || 1;
    let completedCount = 0;
    for (let i = 0; i < sutures.length; i += 1) {
      if (sutures[i] && sutures[i].completed) completedCount += 1;
    }
    const allClosed = sutures.length > 0 && completedCount === sutures.length;

    // Pinched skin incision seam along (400, 165..365)
    ctx.save();
    const samples = 44;
    const getGapAtY = (y) => {
      if (allClosed) return 0.35;
      let gap = 7.0 * (1 - (completedCount / totalCount) * 0.38);
      for (let i = 0; i < sutures.length; i += 1) {
        const s = sutures[i];
        if (!s) continue;
        const sy = s.startY ?? s.start?.y ?? s.y ?? 200 + i * 55;
        const ey = s.endY ?? s.end?.y ?? s.y ?? sy;
        const midY = (sy + ey) * 0.5;
        const closeFactor = s.completed ? 1 : (s.progress ?? 0) * 0.55;
        if (closeFactor > 0) {
          const dist = Math.abs(y - midY);
          const influence = Math.exp(-(dist * dist) / (2 * 28 * 28));
          gap -= 6.4 * closeFactor * influence;
        }
      }
      return Math.max(0.45, gap);
    };

    ctx.beginPath();
    for (let i = 0; i <= samples; i += 1) {
      const y = INCISION_TOP + ((INCISION_BOTTOM - INCISION_TOP) * i) / samples;
      const gap = getGapAtY(y);
      const px = INCISION_X - gap;
      if (i === 0) ctx.moveTo(px, y);
      else ctx.lineTo(px, y);
    }
    for (let i = samples; i >= 0; i -= 1) {
      const y = INCISION_TOP + ((INCISION_BOTTOM - INCISION_TOP) * i) / samples;
      const gap = getGapAtY(y);
      ctx.lineTo(INCISION_X + gap, y);
    }
    ctx.closePath();
    ctx.fillStyle = allClosed ? '#be123c' : '#450a0a';
    ctx.fill();
    ctx.strokeStyle = allClosed ? 'rgba(244, 63, 94, 0.72)' : '#ef4444';
    ctx.lineWidth = allClosed ? 1.8 : 2.5;
    ctx.stroke();

    // Clean approximated epidermis line
    ctx.beginPath();
    ctx.moveTo(INCISION_X, INCISION_TOP);
    ctx.lineTo(INCISION_X, INCISION_BOTTOM);
    ctx.strokeStyle = 'rgba(254, 202, 202, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // Draw each stitch row (horizontal or angled)
    for (let i = 0; i < sutures.length; i += 1) {
      const isActivelyStitched =
        game && typeof game.activeStitchIndex === 'number'
          ? game.activeStitchIndex === (sutures[i].id ?? i)
          : sutures[i].progress > 0 && !sutures[i].completed;
      this._drawStitchSegment(ctx, sutures[i], isActivelyStitched, pointer);
    }
  }

  /**
   * Draws a single suture stitch guide, glowing start/target anchor nodes, curved catenary
   * monofilament thread, or crisp tied X-knot.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {boolean} isActive
   * @param {{x: number, y: number, down: boolean, inside: boolean}} pointer
   */
  _drawStitchSegment(ctx, s, isActive, pointer) {
    if (!s) return;
    const sx = s.startX ?? s.start?.x ?? 345;
    const sy = s.startY ?? s.start?.y ?? s.y ?? 200;
    const ex = s.endX ?? s.end?.x ?? 455;
    const ey = s.endY ?? s.end?.y ?? s.y ?? 200;
    const progress = Math.max(0, Math.min(1, s.progress ?? 0));
    const completed = Boolean(s.completed);
    const reverse = Boolean(s.reverse);

    const originX = reverse ? ex : sx;
    const originY = reverse ? ey : sy;
    const targetX = reverse ? sx : ex;
    const targetY = reverse ? sy : ey;

    ctx.save();

    if (!completed) {
      // Dotted guide line from (sx, sy) -> (ex, ey)
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(71, 85, 105, 0.62)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      // Glowing start (cyan) and target (amber) anchor nodes
      this._drawAnchorNode(ctx, originX, originY, '#06b6d4', '#a5f3fc', 6.8);
      this._drawAnchorNode(ctx, targetX, targetY, '#f59e0b', '#fde68a', 6.8);

      // Curved catenary monofilament blue thread while stitching
      if (progress > 0) {
        const curX = originX + (targetX - originX) * progress;
        const curY = originY + (targetY - originY) * progress;

        const pullToNeedle =
          isActive &&
          pointer &&
          pointer.down &&
          pointer.inside &&
          Math.hypot(pointer.x - curX, pointer.y - curY) < 95;
        const tipX = pullToNeedle ? pointer.x : curX;
        const tipY = pullToNeedle ? pointer.y : curY;

        const sag = (1 - progress * 0.72) * 16;
        const ctrlX = (originX + tipX) * 0.5;
        const ctrlY = (originY + tipY) * 0.5 + sag;

        // Subtle thread shadow on skin
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
        ctx.lineWidth = 3.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(originX, originY + 2);
        ctx.quadraticCurveTo(ctrlX, ctrlY + 2.5, tipX, tipY + 2);
        ctx.stroke();

        // Taut gleaming blue monofilament curve
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(originX, originY);
        ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
        ctx.stroke();

        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(originX, originY - 0.5);
        ctx.quadraticCurveTo(ctrlX, ctrlY - 0.5, tipX, tipY - 0.5);
        ctx.stroke();

        // Active suture loop node
        ctx.beginPath();
        ctx.arc(curX, curY, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = '#e0f2fe';
        ctx.fill();
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    } else {
      // Crisp tied surgical X-knot aligned to general (sx, sy) -> (ex, ey) angle
      const midX = (sx + ex) * 0.5;
      const midY = (sy + ey) * 0.5;
      const dx = ex - sx;
      const dy = ey - sy;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy;
      const ny = ux;

      const halfSpan = Math.min(22, len * 0.24);
      const crossHeight = 9.5;

      // Subtle thread shadow
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.26)';
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(
        midX - ux * halfSpan - nx * crossHeight,
        midY - uy * halfSpan - ny * crossHeight + 1.8
      );
      ctx.lineTo(
        midX + ux * halfSpan + nx * crossHeight,
        midY + uy * halfSpan + ny * crossHeight + 1.8
      );
      ctx.moveTo(
        midX + ux * halfSpan - nx * crossHeight,
        midY + uy * halfSpan - ny * crossHeight + 1.8
      );
      ctx.lineTo(
        midX - ux * halfSpan + nx * crossHeight,
        midY - uy * halfSpan + ny * crossHeight + 1.8
      );
      ctx.stroke();

      // Tied monofilament X-cross
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 3.1;
      ctx.beginPath();
      ctx.moveTo(
        midX - ux * halfSpan - nx * crossHeight,
        midY - uy * halfSpan - ny * crossHeight
      );
      ctx.lineTo(
        midX + ux * halfSpan + nx * crossHeight,
        midY + uy * halfSpan + ny * crossHeight
      );
      ctx.moveTo(
        midX + ux * halfSpan - nx * crossHeight,
        midY + uy * halfSpan - ny * crossHeight
      );
      ctx.lineTo(
        midX - ux * halfSpan + nx * crossHeight,
        midY - uy * halfSpan + ny * crossHeight
      );
      ctx.stroke();

      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Short trimmed knot ears & center surgical knot
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(midX, midY);
      ctx.lineTo(midX - 6, midY - 8);
      ctx.moveTo(midX, midY);
      ctx.lineTo(midX + 7, midY - 7);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(midX, midY, 4.4, 0, Math.PI * 2);
      ctx.fillStyle = '#0369a1';
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Settled skin puncture dots
      this._drawAnchorNode(
        ctx,
        midX - ux * halfSpan,
        midY - uy * halfSpan,
        'rgba(2, 132, 199, 0.55)',
        'rgba(186, 230, 253, 0.4)',
        2.8
      );
      this._drawAnchorNode(
        ctx,
        midX + ux * halfSpan,
        midY + uy * halfSpan,
        'rgba(2, 132, 199, 0.55)',
        'rgba(186, 230, 253, 0.4)',
        2.8
      );
    }

    ctx.restore();
  }

  /**
   * Draws a glowing suture anchor node.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x
   * @param {number} y
   * @param {string} color
   * @param {string} coreColor
   * @param {number} radius
   */
  _drawAnchorNode(ctx, x, y, color, coreColor, radius) {
    const pulse = 1 + 0.12 * Math.sin(this.time * 5.5 + x * 0.05);
    ctx.beginPath();
    ctx.arc(x, y, (radius + 4) * pulse, 0, Math.PI * 2);
    ctx.fillStyle = color.startsWith('#') ? `${color}33` : 'rgba(56, 189, 248, 0.16)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x - radius * 0.25, y - radius * 0.25, radius * 0.38, 0, Math.PI * 2);
    ctx.fillStyle = coreColor;
    ctx.fill();
  }

  /**
   * Renders expanding shockwave rings from germ bursts.
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawRings(ctx) {
    for (let i = 0; i < this.rings.length; i += 1) {
      const r = this.rings[i];
      const t = Math.min(1, r.life / r.maxLife);
      const ease = 1 - Math.pow(1 - t, 3);
      const radius = r.startRadius + (r.endRadius - r.startRadius) * ease;
      const alpha = Math.max(0, 1 - t);

      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3.5 * (1 - t * 0.6);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(r.x, r.y, radius * 0.78, 0, Math.PI * 2);
      ctx.strokeStyle = r.innerColor || '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  /**
   * Renders antiseptic foam bubbles, 4-point sterile star sparkles, and directional sparks.
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawParticles(ctx) {
    for (let i = 0; i < this.particles.length; i += 1) {
      const p = this.particles[i];
      const t = Math.min(1, p.life / p.maxLife);
      const alpha = Math.max(0, 1 - t);

      ctx.save();
      ctx.globalAlpha = alpha * 0.92;

      if (p.kind === 'spark') {
        const speed = Math.hypot(p.vx, p.vy) || 1;
        const ux = p.vx / speed;
        const uy = p.vy / speed;
        const tailLen = p.length * (1 - t * 0.45);

        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.radius * 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - ux * tailLen, p.y - uy * tailLen);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = p.radius * 0.65;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - ux * tailLen * 0.45, p.y - uy * tailLen * 0.45);
        ctx.stroke();
      } else if (p.kind === 'sparkle') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation || 0);
        const outer = p.radius * (1.25 - t * 0.45);
        const inner = outer * 0.34;

        ctx.fillStyle = p.color;
        ctx.beginPath();
        for (let k = 0; k < 8; k += 1) {
          const rad = k % 2 === 0 ? outer : inner;
          const ang = (k / 8) * Math.PI * 2;
          const sx = Math.cos(ang) * rad;
          const sy = Math.sin(ang) * rad;
          if (k === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        // Antiseptic foam bubble
        const rad = p.radius * (1 - t * 0.32);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.beginPath();
        ctx.arc(p.x - rad * 0.28, p.y - rad * 0.28, rad * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  /**
   * Draws all 5 custom vector surgical instrument cursors (`swab`, `scalpel`, `tweezers`, `suture`, `gel`).
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} tool
   * @param {{x: number, y: number, down: boolean}} pointer
   * @param {object} game
   */
  _drawToolCursor(ctx, tool, pointer, game) {
    ctx.save();
    ctx.translate(pointer.x, pointer.y);

    if (tool === 'swab') {
      ctx.rotate(-0.65);

      // Shadow
      ctx.strokeStyle = 'rgba(2, 8, 12, 0.35)';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(8, 3);
      ctx.lineTo(48, 3);
      ctx.stroke();

      // Sterile applicator stick
      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(48, 0);
      ctx.stroke();

      // Saturated cyan antiseptic cotton head
      const tipGrad = ctx.createRadialGradient(-1, -2, 1, 1, 0, 11);
      tipGrad.addColorStop(0, '#ecfeff');
      tipGrad.addColorStop(0.55, '#22d3ee');
      tipGrad.addColorStop(1, '#0891b2');
      ctx.fillStyle = tipGrad;
      ctx.beginPath();
      ctx.ellipse(2, 0, 10, 6.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 1;
      ctx.stroke();
    } else if (tool === 'scalpel') {
      // Angled brushed-steel #3 surgical handle + razor-sharp #11 bevel blade with glint
      ctx.rotate(pointer.down ? -0.62 : -0.72);

      // Drop shadow
      ctx.fillStyle = 'rgba(2, 8, 12, 0.35)';
      ctx.beginPath();
      ctx.moveTo(0, 3);
      ctx.lineTo(18, -2);
      ctx.lineTo(56, -2);
      ctx.lineTo(56, 6);
      ctx.lineTo(14, 6);
      ctx.closePath();
      ctx.fill();

      // #11 triangular bevel surgical blade tapering to (0, 0)
      const bladeGrad = ctx.createLinearGradient(0, -5, 18, 5);
      bladeGrad.addColorStop(0, '#ffffff');
      bladeGrad.addColorStop(0.55, '#e2e8f0');
      bladeGrad.addColorStop(1, '#94a3b8');
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(18, -5.2);
      ctx.lineTo(20, 2.6);
      ctx.lineTo(8, 3.2);
      ctx.closePath();
      ctx.fillStyle = bladeGrad;
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Razor bevel edge glint
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0.5, 0.2);
      ctx.lineTo(13, 2.7);
      ctx.stroke();

      // Brushed-steel #3 surgical handle
      const handleGrad = ctx.createLinearGradient(18, -5, 58, 5);
      handleGrad.addColorStop(0, '#cbd5e1');
      handleGrad.addColorStop(0.45, '#f8fafc');
      handleGrad.addColorStop(1, '#64748b');
      this._roundedRectPath(ctx, 18, -4.4, 40, 8.2, 3.2);
      ctx.fillStyle = handleGrad;
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Machined grip serrations
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.55)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let gx = 25; gx <= 43; gx += 3.5) {
        ctx.moveTo(gx, -3);
        ctx.lineTo(gx, 2.4);
      }
      ctx.stroke();
    } else if (tool === 'tweezers') {
      // Pinching precision stainless forceps
      const pinch = pointer.down ? 2.0 : 8.2;
      ctx.rotate(-0.55);

      ctx.strokeStyle = 'rgba(2, 8, 12, 0.35)';
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -pinch + 3);
      ctx.lineTo(38, -5 + 3);
      ctx.lineTo(48, 3);
      ctx.lineTo(38, 5 + 3);
      ctx.lineTo(0, pinch + 3);
      ctx.stroke();

      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, -pinch);
      ctx.lineTo(38, -5.5);
      ctx.lineTo(48, 0);
      ctx.lineTo(38, 5.5);
      ctx.lineTo(0, pinch);
      ctx.stroke();

      // Inner metallic bevel & grip ridges
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(5, -pinch * 0.75);
      ctx.lineTo(35, -3.8);
      ctx.moveTo(5, pinch * 0.75);
      ctx.lineTo(35, 3.8);
      ctx.stroke();
    } else if (tool === 'suture') {
      // Curved surgical needle + dynamic trailing blue monofilament thread
      const sway = Math.sin(this.time * 4.5) * 4;

      ctx.beginPath();
      ctx.moveTo(16, -15);
      ctx.bezierCurveTo(30, -26 + sway, 36, -3 - sway, 52, -13 + sway * 0.6);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Curved silver needle tapering to sharp point at (0, 0)
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(3, -16, 17, -15);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      // Needle eye glint
      ctx.beginPath();
      ctx.arc(16.5, -15, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = '#0284c7';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, 2, 0, Math.PI * 2);
      ctx.fillStyle = '#bae6fd';
      ctx.fill();
    } else if (tool === 'gel') {
      // Translucent barrel syringe filled with glowing emerald Bio-Gel + plunger
      ctx.rotate(-0.72);
      const hasGel = (game?.gelCharges ?? 1) > 0;
      const press = pointer.down ? 5 : 0;

      // Cannula nozzle tip at (0, 0)
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(11, 0);
      ctx.stroke();

      if (hasGel) {
        // Glowing emerald Bio-Gel bead at tip
        ctx.beginPath();
        ctx.arc(0, 0, pointer.down ? 4.2 : 2.8, 0, Math.PI * 2);
        ctx.fillStyle = '#34d399';
        ctx.fill();
      }

      // Luer-lock hub
      this._roundedRectPath(ctx, 10, -4, 5, 8, 1.5);
      ctx.fillStyle = '#94a3b8';
      ctx.fill();

      // Translucent polycarbonate barrel
      this._roundedRectPath(ctx, 15, -6.5, 30, 13, 3);
      ctx.fillStyle = 'rgba(226, 232, 240, 0.24)';
      ctx.fill();

      // Glowing emerald Bio-Gel fill inside barrel
      if (hasGel) {
        const fillW = Math.max(8, 22 - press);
        const gelFill = ctx.createLinearGradient(16, -5, 16 + fillW, 5);
        gelFill.addColorStop(0, '#6ee7b7');
        gelFill.addColorStop(0.5, '#10b981');
        gelFill.addColorStop(1, '#059669');
        this._roundedRectPath(ctx, 16.5, -4.8, fillW, 9.6, 2);
        ctx.fillStyle = gelFill;
        ctx.fill();
      }

      // Barrel outline & graduation ticks
      this._roundedRectPath(ctx, 15, -6.5, 30, 13, 3);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let tx = 20; tx <= 38; tx += 5) {
        ctx.moveTo(tx, -6);
        ctx.lineTo(tx, -2.5);
      }
      ctx.stroke();

      // Finger flange wings
      this._roundedRectPath(ctx, 44, -10.5, 3.2, 21, 1.5);
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();

      // Plunger rod & thumb rest
      const plungerEnd = 59 - press;
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(39 - press, 0);
      ctx.lineTo(plungerEnd, 0);
      ctx.stroke();

      this._roundedRectPath(ctx, plungerEnd - 1, -7.5, 3.5, 15, 1.5);
      ctx.fillStyle = '#34d399';
      ctx.fill();
      ctx.strokeStyle = '#065f46';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Draws pulsing critical heartbeat edge vignette (`stability < 30`) and hit damage flash vignette.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} game
   */
  _drawEdgeVignettes(ctx, game) {
    const stability = game ? (game.stability ?? 100) : 100;
    const isCritical = Boolean(game && game.status === 'playing' && stability < 30);

    let alpha = 0;
    if (isCritical) {
      const severity = (30 - Math.max(0, stability)) / 30;
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 7.5);
      alpha = Math.max(alpha, 0.14 + severity * 0.28 * (0.55 + 0.45 * pulse));
    }
    if (this.flashAlpha > 0) {
      alpha = Math.max(alpha, Math.min(0.68, this.flashAlpha * 0.78));
    }

    if (alpha <= 0.005) return;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const cx = LOGICAL_WIDTH / 2;
    const cy = LOGICAL_HEIGHT / 2;
    const vignette = ctx.createRadialGradient(cx, cy, 175, cx, cy, 465);
    vignette.addColorStop(0, 'rgba(220, 38, 38, 0)');
    vignette.addColorStop(0.65, `rgba(220, 38, 38, ${(alpha * 0.35).toFixed(3)})`);
    vignette.addColorStop(1, `rgba(220, 38, 38, ${alpha.toFixed(3)})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    ctx.restore();
  }

  /**
   * Renders crisp arcade floating callout banners on top of the scene.
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawFloatingTexts(ctx) {
    if (!this.floatingTexts.length) return;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    for (let i = 0; i < this.floatingTexts.length; i += 1) {
      const ft = this.floatingTexts[i];
      const t = Math.min(1, ft.life / ft.maxLife);

      // Elastic scale pop in first 0.16s, then steady 1.0
      let scale = 1;
      if (t < 0.12) {
        scale = 0.58 + (t / 0.12) * 0.58;
      } else if (t < 0.24) {
        scale = 1.16 - ((t - 0.12) / 0.12) * 0.16;
      }

      const alpha = t < 0.62 ? 1 : Math.max(0, 1 - (t - 0.62) / 0.38);

      ctx.save();
      ctx.translate(ft.x, ft.y);
      ctx.scale(scale, scale);
      ctx.globalAlpha = alpha;

      ctx.font = '800 13px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const metrics = ctx.measureText(ft.text);
      const padX = 11;
      const pillW = Math.max(64, metrics.width + padX * 2);
      const pillH = 24;

      // Dark translucent arcade pill backdrop
      this._roundedRectPath(ctx, -pillW / 2, -pillH / 2, pillW, pillH, 12);
      ctx.fillStyle = 'rgba(7, 16, 24, 0.84)';
      ctx.fill();
      ctx.strokeStyle = ft.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Crisp text with dark outline
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(2, 6, 12, 0.9)';
      ctx.strokeText(ft.text, 0, 0.5);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0.5);

      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Renders the crisp phosphor ECG monitor trace scaled to `#ecg-canvas` (`168x42`).
   * @param {object} game
   */
  _renderEcg(game) {
    const ctx = this.ecgCtx;
    if (!ctx) return;

    const w = this.ecgWidth || ECG_DEFAULT_WIDTH;
    const h = this.ecgHeight || ECG_DEFAULT_HEIGHT;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Monitor background
    ctx.fillStyle = '#030f0a';
    ctx.fillRect(0, 0, w, h);

    // Subtle phosphor grid
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 14) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = 0; y <= h; y += 10.5) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    const stability = game ? (game.stability ?? 100) : 100;
    const activeBleeders = this._getActiveBleederCount(game);
    const isLost = Boolean(game && game.status === 'lost');
    const isCritical = isLost || stability < 35 || activeBleeders > 0;
    const isWarn = !isCritical && stability < 60;

    const traceColor = isCritical ? '#ef4444' : isWarn ? '#f59e0b' : '#22c55e';
    const dotColor = isCritical ? '#fecaca' : isWarn ? '#fef3c7' : '#dcfce7';
    const midY = h * 0.57;
    const ampY = h * 0.38;

    ctx.strokeStyle = traceColor;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.shadowColor = traceColor;
    ctx.shadowBlur = 6;

    ctx.beginPath();
    const len = this.ecgPoints.length;
    for (let i = 0; i < len; i += 1) {
      const px = (i / Math.max(1, len - 1)) * (w - 5);
      const py = midY - this.ecgPoints[i] * ampY;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Leading phosphor scan dot
    const lastIdx = len - 1;
    const dotX = (lastIdx / Math.max(1, len - 1)) * (w - 5);
    const dotY = midY - this.ecgPoints[lastIdx] * ampY;
    ctx.fillStyle = dotColor;
    ctx.beginPath();
    ctx.arc(dotX, dotY, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Adds a rounded rectangle sub-path to `ctx`.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x
   * @param {number} y
   * @param {number} w
   * @param {number} h
   * @param {number} r
   */
  _roundedRectPath(ctx, x, y, w, h, r) {
    const radius = Math.max(0, Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5));
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }
}
