// Safe polyfill for older mobile browsers without ctx.roundRect
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    const rad = typeof r === 'number' ? r : 4;
    this.moveTo(x + rad, y);
    this.arcTo(x + w, y, x + w, y + h, rad);
    this.arcTo(x + w, y + h, x, y + h, rad);
    this.arcTo(x, y + h, x, y, rad);
    this.arcTo(x, y, x + w, y, rad);
    this.closePath();
    return this;
  };
}

// File: match2d.js
// 2D Top-Down Broadcast Cricket Pitch & Dot Animation Canvas (Matches RHB & LHB Shot Map PDFs 1-to-1)
window.Match2D = (() => {
  let canvas = null;
  let ctx = null;
  let rafId = null;
  let bannerTimeout = null;

  const W = 720;
  const H = 495;
  const CX = W / 2;
  const CY = H / 2;
  const RX = 320;
  const RY = 222;

  const PITCH_TOP = CY - 62;
  const PITCH_BOT = CY + 62;
  const CREASE_TOP = CY - 48;
  const CREASE_BOT = CY + 48;

  const FIELD_PRESETS_RHB = {
    ATTACKING: [
      { id: 'F1', name: 'Slip',     dx: -24,  dy: -94 },
      { id: 'F2', name: 'Gully',    dx: -76,  dy: -72 },
      { id: 'F3', name: 'Point',    dx: -138, dy: -12 },
      { id: 'F4', name: 'Cover',    dx: -135, dy: 68 },
      { id: 'F5', name: 'Mid-Off',  dx: -68,  dy: 124 },
      { id: 'F6', name: 'Mid-On',   dx: 68,   dy: 124 },
      { id: 'F7', name: 'Mid-Wkt',  dx: 138,  dy: 42 },
      { id: 'F8', name: 'Sq Leg',   dx: 132,  dy: -38 },
      { id: 'F9', name: 'Fine Leg', dx: 108,  dy: -145 }
    ],
    BALANCED: [
      { id: 'F1', name: 'Slip',      dx: -28,  dy: -96 },
      { id: 'F2', name: 'Point',     dx: -168, dy: -22 },
      { id: 'F3', name: 'Cover',     dx: -186, dy: 70 },
      { id: 'F4', name: 'Long-Off',  dx: -96,  dy: 188 },
      { id: 'F5', name: 'Long-On',   dx: 96,   dy: 188 },
      { id: 'F6', name: 'Mid-Wkt',   dx: 185,  dy: 50 },
      { id: 'F7', name: 'Deep Sq',   dx: 226,  dy: -48 },
      { id: 'F8', name: 'Third Man', dx: -175, dy: -148 },
      { id: 'F9', name: 'Fine Leg',  dx: 145,  dy: -162 }
    ],
    DEFENSIVE: [
      { id: 'F1', name: 'Third Man', dx: -178, dy: -160 },
      { id: 'F2', name: 'Deep Pt',   dx: -268, dy: -24 },
      { id: 'F3', name: 'Deep Cov',  dx: -254, dy: 96 },
      { id: 'F4', name: 'Long-Off',  dx: -108, dy: 196 },
      { id: 'F5', name: 'Long-On',   dx: 108,  dy: 196 },
      { id: 'F6', name: 'Deep MW',   dx: 256,  dy: 78 },
      { id: 'F7', name: 'Deep Sq',   dx: 266,  dy: -48 },
      { id: 'F8', name: 'Fine Leg',  dx: 170,  dy: -160 },
      { id: 'F9', name: 'Mid-Off',   dx: -84,  dy: 92 }
    ]
  };

  const scene = {
    batColor: '#1d4ed8',
    batAccent: '#facc15',
    bowlColor: '#dc2626',
    bowlAccent: '#ffffff',
    pitchTint: '#d6b88a',
    ballColor: '#ffffff',
    batHand: 'RHB',
    fieldPreset: 'BALANCED',
    showWagon: false,
    showPitchDots: false,
    wagonShots: [],
    pitchPoints: [],

    striker: { x: CX + 7, y: CREASE_TOP, swing: 0 },
    nonStriker: { x: CX - 11, y: CREASE_BOT },
    bowler: { x: CX + 7, y: PITCH_BOT + 36, homeX: CX + 7, homeY: PITCH_BOT + 36 },
    keeper: { x: CX, y: PITCH_TOP - 34 },
    fielders: [],

    ball: { x: CX + 7, y: PITCH_BOT + 36, z: 0, visible: false, trail: [] },
    lastBounceSpot: null,
    boundaryFlash: null,
    stumpsBroken: false,
    runCounterText: '',
    deliveryTag: '',
    chaserIdx: -1,
    anim: null
  };

  function initFielders(presetName = 'BALANCED', batHand = scene.batHand) {
    const layout = FIELD_PRESETS_RHB[presetName] || FIELD_PRESETS_RHB.BALANCED;
    const mirror = batHand === 'LHB' ? -1 : 1;
    scene.fieldPreset = presetName;
    scene.batHand = batHand;

    if (scene.fielders.length === 0) {
      scene.fielders = layout.map(p => ({
        id: p.id, name: p.name,
        x: CX + p.dx * mirror, y: CY + p.dy,
        homeX: CX + p.dx * mirror, homeY: CY + p.dy
      }));
    } else {
      layout.forEach((p, i) => {
        if (scene.fielders[i]) {
          scene.fielders[i].name = p.name;
          scene.fielders[i].homeX = CX + p.dx * mirror;
          scene.fielders[i].homeY = CY + p.dy;
        }
      });
    }
    scene.striker.x = batHand === 'LHB' ? CX - 7 : CX + 7;
  }

  function attach(canvasId = 'pitch-canvas') {
    canvas = document.getElementById(canvasId);
    if (!canvas) return;
    canvas.width = W;
    canvas.height = H;
    ctx = canvas.getContext('2d');
    if (scene.fielders.length === 0) initFielders(scene.fieldPreset, scene.batHand);
    if (!rafId) loop();
  }

  function configure({ batColor, batAccent, bowlColor, bowlAccent, pitchTint, isTest, batHand, fieldPreset, wagonShots, pitchPoints }) {
    if (batColor) scene.batColor = batColor;
    if (batAccent) scene.batAccent = batAccent;
    if (bowlColor) scene.bowlColor = bowlColor;
    if (bowlAccent) scene.bowlAccent = bowlAccent;
    if (pitchTint) scene.pitchTint = pitchTint;
    scene.ballColor = isTest ? '#dc2626' : '#f8fafc';
    initFielders(fieldPreset || scene.fieldPreset, batHand || scene.batHand);
    if (Array.isArray(wagonShots)) scene.wagonShots = wagonShots;
    if (Array.isArray(pitchPoints)) scene.pitchPoints = pitchPoints;
  }

  function setField(presetName) { initFielders(presetName, scene.batHand); }
  function toggleWagon() { scene.showWagon = !scene.showWagon; return scene.showWagon; }
  function togglePitchDots() { scene.showPitchDots = !scene.showPitchDots; return scene.showPitchDots; }

  function showBanner(text, cls) {
    const el = document.getElementById('canvas-banner');
    if (!el) return;
    clearTimeout(bannerTimeout);
    el.className = `canvas-banner ${cls} show`;
    el.textContent = text;
    bannerTimeout = setTimeout(() => { el.classList.remove('show'); }, 1350);
  }

  function computeShotTarget(outcome, shotDeg, wicketType, isLoft) {
    const jitter = (Math.random() - 0.5) * 16;
    let angle = ((shotDeg + jitter) * Math.PI) / 180;

    let distRatio = 0.45;
    if (outcome === 0) distRatio = 0.22 + Math.random() * 0.16;
    else if (outcome === 1) distRatio = 0.50 + Math.random() * 0.22;
    else if (outcome === 2) distRatio = 0.74 + Math.random() * 0.14;
    else if (outcome === 3) distRatio = 0.87 + Math.random() * 0.08;
    else if (outcome === 4) distRatio = 1.03;
    else if (outcome === 6) distRatio = 1.11;

    let tx = CX + Math.cos(angle) * RX * distRatio;
    let ty = CY + Math.sin(angle) * RY * distRatio;

    let catcherIdx = -1;
    if (outcome === 'W' && wicketType === 'Caught') {
      let best = 0, bestD = Infinity;
      scene.fielders.forEach((f, idx) => {
        const d = Math.hypot(f.homeX - tx, f.homeY - ty);
        if (d < bestD) { bestD = d; best = idx; }
      });
      catcherIdx = best;
      const f = scene.fielders[catcherIdx];
      tx = f.homeX + (Math.random() * 24 - 12);
      ty = f.homeY + (Math.random() * 24 - 12);
      angle = Math.atan2(ty - CREASE_TOP, tx - CX);
    }

    return { tx, ty, angle, catcherIdx, isLoft };
  }

  function findNearestFielder(tx, ty) {
    let best = 0, bestD = Infinity;
    scene.fielders.forEach((f, idx) => {
      const d = Math.hypot(f.homeX - tx, f.homeY - ty);
      if (d < bestD) { bestD = d; best = idx; }
    });
    return best;
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp01(t) { return Math.max(0, Math.min(1, t)); }

  function resetPositions() {
    scene.striker.x = scene.batHand === 'LHB' ? CX - 7 : CX + 7;
    scene.striker.y = CREASE_TOP;
    scene.striker.swing = 0;
    scene.nonStriker.x = CX - 11;
    scene.nonStriker.y = CREASE_BOT;
    scene.bowler.x = scene.bowler.homeX;
    scene.bowler.y = scene.bowler.homeY;
    scene.ball.visible = false;
    scene.ball.trail = [];
    scene.ball.z = 0;
    scene.stumpsBroken = false;
    scene.runCounterText = '';
    scene.chaserIdx = -1;
  }

  function animateBall(evt, onComplete) {
    if (scene.anim && scene.anim.onComplete) {
      const prevCb = scene.anim.onComplete;
      scene.anim = null;
      prevCb();
    }

    resetPositions();
    const {
      outcome, shotDeg = 90, isLoft = false, wicketType = '',
      varCurve = 0, varBounce = 3, pitchYFrac = 0.45, pitchXOff = 0,
      deliveryTag = '', speedMult = 1
    } = evt;

    const { tx, ty, angle, catcherIdx } = computeShotTarget(outcome, shotDeg, wicketType, isLoft);

    let chaserIdx = catcherIdx >= 0 ? catcherIdx : findNearestFielder(tx, ty);
    if (outcome === 'W' && (wicketType === 'Bowled' || wicketType === 'LBW' || wicketType === 'Stumped')) {
      chaserIdx = -1;
    }

    const runsToTake = typeof outcome === 'number' && outcome >= 1 && outcome <= 3
      ? outcome
      : (outcome === 'W' && wicketType === 'Run Out' ? 1 : 0);

    const mirror = scene.batHand === 'LHB' ? -1 : 1;
    const bounceX = CX + pitchXOff * mirror;
    const bounceY = lerp(CREASE_TOP + 4, CREASE_BOT - 8, pitchYFrac);

    const s = 1 / Math.max(0.5, speedMult);
    const dRunup = 310 * s;
    const dBowl = 360 * s;
    let dOutfield = 700 * s;
    let dReturn = 460 * s;

    if (outcome === 4) { dOutfield = 840 * s; dReturn = 250 * s; }
    else if (outcome === 6) { dOutfield = 1040 * s; dReturn = 250 * s; }
    else if (outcome === 1) { dOutfield = 720 * s; dReturn = 520 * s; }
    else if (outcome === 2) { dOutfield = 940 * s; dReturn = 640 * s; }
    else if (outcome === 3) { dOutfield = 1140 * s; dReturn = 750 * s; }
    else if (outcome === 'W' && (wicketType === 'Bowled' || wicketType === 'LBW' || wicketType === 'Stumped')) {
      dOutfield = 500 * s; dReturn = 0;
    }

    scene.chaserIdx = chaserIdx;
    scene.deliveryTag = deliveryTag;
    scene.anim = {
      start: performance.now(), outcome, wicketType, isLoft,
      varCurve: varCurve * mirror, varBounce, bounceX, bounceY, pitchYFrac,
      tx, ty, angle, chaserIdx, runsToTake, dRunup, dBowl, dOutfield, dReturn,
      bounceMarked: false, bannerShown: false, onComplete: onComplete || null
    };

    return { angle, tx, ty, bounceX, bounceY };
  }

  function updateAnimation(now) {
    scene.fielders.forEach((f, idx) => {
      if (!scene.anim || idx !== scene.anim.chaserIdx) {
        f.x = lerp(f.x, f.homeX, 0.1);
        f.y = lerp(f.y, f.homeY, 0.1);
      }
    });

    const a = scene.anim;
    if (!a) return;

    const elapsed = now - a.start;
    const t1 = a.dRunup;
    const t2 = t1 + a.dBowl;
    const t3 = t2 + a.dOutfield;
    const t4 = t3 + a.dReturn;

    if (elapsed < t1) {
      const p = clamp01(elapsed / a.dRunup);
      scene.bowler.y = lerp(scene.bowler.homeY, CREASE_BOT + 2, p);
      scene.ball.visible = true;
      scene.ball.x = scene.bowler.x - 3;
      scene.ball.y = scene.bowler.y - 4;
      scene.ball.z = 0;
      return;
    }

    if (elapsed < t2) {
      const p = clamp01((elapsed - t1) / a.dBowl);
      scene.bowler.y = CREASE_BOT + 2;
      const split = Math.max(0.22, Math.min(0.88, 1 - a.pitchYFrac));
      if (p < split) {
        const q = p / split;
        const airSwing = Math.sin(q * Math.PI) * (a.varCurve * 0.45);
        scene.ball.x = lerp(scene.bowler.x - 3, a.bounceX, q) + airSwing;
        scene.ball.y = lerp(CREASE_BOT, a.bounceY, q);
        scene.ball.z = Math.sin(q * Math.PI) * 3.5;
      } else {
        if (!a.bounceMarked) {
          a.bounceMarked = true;
          scene.lastBounceSpot = { x: a.bounceX, y: a.bounceY, until: now + 1800 };
        }
        const q = (p - split) / Math.max(0.05, 1 - split);
        const turnShift = q * (a.varCurve * 0.7);
        scene.ball.x = lerp(a.bounceX, CX, q) + turnShift;
        scene.ball.y = lerp(a.bounceY, CREASE_TOP, q);
        scene.ball.z = Math.sin(q * Math.PI) * a.varBounce;
      }
      scene.ball.trail.push({ x: scene.ball.x, y: scene.ball.y });
      if (scene.ball.trail.length > 14) scene.ball.trail.shift();
      if (p > 0.78) scene.striker.swing = (p - 0.78) / 0.22;
      return;
    }

    if (a.outcome === 'W' && (a.wicketType === 'Bowled' || a.wicketType === 'LBW' || a.wicketType === 'Stumped')) {
      if (!a.bannerShown) {
        a.bannerShown = true;
        if (a.wicketType === 'Bowled' || a.wicketType === 'Stumped') scene.stumpsBroken = 'top';
        showBanner(a.wicketType.toUpperCase() + '!', 'banner-W');
      }
      scene.ball.x = CX + (a.wicketType === 'Bowled' ? -6 : 0);
      scene.ball.y = a.wicketType === 'Bowled' ? PITCH_TOP - 10 : CREASE_TOP;
      scene.ball.z = 0;
      if (elapsed >= t3) finishAnim();
      return;
    }

    if (elapsed < t3) {
      const p = clamp01((elapsed - t2) / a.dOutfield);
      const ballP = a.outcome === 6 ? p : (1 - Math.pow(1 - p, 1.85));
      scene.ball.x = lerp(CX, a.tx, ballP);
      scene.ball.y = lerp(CREASE_TOP, a.ty, ballP);
      scene.ball.z = a.outcome === 6
        ? Math.sin(p * Math.PI) * 28
        : (a.outcome === 'W' && a.wicketType === 'Caught'
          ? Math.sin(p * Math.PI) * 19
          : (a.isLoft ? Math.sin(p * Math.PI) * 14 : Math.sin(p * Math.PI * 2) * 2));

      scene.ball.trail.push({ x: scene.ball.x, y: scene.ball.y });
      if (scene.ball.trail.length > 22) scene.ball.trail.shift();

      if (a.chaserIdx >= 0 && scene.fielders[a.chaserIdx]) {
        const f = scene.fielders[a.chaserIdx];
        if (a.outcome === 4 || a.outcome === 6) {
          const ropeX = CX + Math.cos(a.angle) * (RX - 8);
          const ropeY = CY + Math.sin(a.angle) * (RY - 8);
          f.x = lerp(f.homeX, ropeX, clamp01(p * 1.05));
          f.y = lerp(f.homeY, ropeY, clamp01(p * 1.05));
        } else {
          f.x = lerp(f.homeX, a.tx, clamp01(p * 1.1));
          f.y = lerp(f.homeY, a.ty, clamp01(p * 1.1));
        }
      }

      if (a.runsToTake > 0) {
        const totalRunDur = a.dOutfield + a.dReturn * 0.85;
        const runProgress = clamp01((elapsed - t2) / totalRunDur) * a.runsToTake;
        updateBatsmenRunning(runProgress, a.outcome === 'W' && a.wicketType === 'Run Out');
      }

      if (!a.bannerShown && p > 0.72) {
        if (a.outcome === 4) {
          a.bannerShown = true;
          scene.boundaryFlash = { color: '#38bdf8', until: now + 900 };
          showBanner('FOUR!', 'banner-4');
        } else if (a.outcome === 6) {
          a.bannerShown = true;
          scene.boundaryFlash = { color: '#facc15', until: now + 1000 };
          showBanner('HUGE SIX!', 'banner-6');
        } else if (a.outcome === 'W' && a.wicketType === 'Caught' && p > 0.9) {
          a.bannerShown = true;
          showBanner('CAUGHT OUT!', 'banner-W');
        }
      }
      return;
    }

    if (elapsed < t4) {
      const p = clamp01((elapsed - t3) / a.dReturn);

      if (a.outcome !== 4 && a.outcome !== 6 && a.chaserIdx >= 0) {
        const f = scene.fielders[a.chaserIdx];
        const throwToKeeper = a.runsToTake % 2 === 1;
        const retX = throwToKeeper ? scene.keeper.x : CX;
        const retY = throwToKeeper ? PITCH_TOP : PITCH_BOT;
        scene.ball.x = lerp(f.x, retX, p);
        scene.ball.y = lerp(f.y, retY, p);
        scene.ball.z = Math.sin(p * Math.PI) * 9;
        scene.ball.trail.push({ x: scene.ball.x, y: scene.ball.y });
        if (scene.ball.trail.length > 14) scene.ball.trail.shift();
      }

      if (a.runsToTake > 0) {
        const totalRunDur = a.dOutfield + a.dReturn * 0.85;
        const runProgress = clamp01((elapsed - t2) / totalRunDur) * a.runsToTake;
        updateBatsmenRunning(runProgress, a.outcome === 'W' && a.wicketType === 'Run Out');
      }

      if (!a.bannerShown && p > 0.55) {
        if (a.outcome === 'W' && a.wicketType === 'Run Out') {
          a.bannerShown = true;
          scene.stumpsBroken = 'bot';
          showBanner('RUN OUT!', 'banner-W');
        } else if (typeof a.outcome === 'number' && a.outcome >= 1 && a.outcome <= 3) {
          a.bannerShown = true;
          showBanner(`${a.outcome} RUN${a.outcome > 1 ? 'S' : ''}!`, 'banner-RUN');
        }
      }
      return;
    }

    finishAnim();
  }

  function updateBatsmenRunning(runProgress, isRunOut) {
    const leg = Math.floor(runProgress);
    let frac = runProgress - leg;
    if (isRunOut && frac > 0.62) frac = 0.62;

    const goingDown = leg % 2 === 0;
    scene.striker.y = lerp(goingDown ? CREASE_TOP : CREASE_BOT, goingDown ? CREASE_BOT : CREASE_TOP, frac);
    scene.nonStriker.y = lerp(goingDown ? CREASE_BOT : CREASE_TOP, goingDown ? CREASE_TOP : CREASE_BOT, frac);

    const completed = Math.min(Math.floor(runProgress + 0.05), 3);
    scene.runCounterText = isRunOut ? 'DIRECT HIT!' : `RUNNING: ${Math.max(1, completed)}`;
  }

  function finishAnim() {
    const a = scene.anim;
    scene.anim = null;
    scene.runCounterText = '';
    scene.chaserIdx = -1;
    scene.striker.y = CREASE_TOP;
    scene.nonStriker.y = CREASE_BOT;
    scene.striker.swing = 0;
    scene.bowler.y = scene.bowler.homeY;
    scene.ball.visible = false;
    scene.ball.trail = [];
    if (a && a.onComplete) a.onComplete();
  }

  function drawStumps(x, y, broken) {
    ctx.save();
    if (broken) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.4;
      [-7, 0, 7].forEach((dx, i) => {
        ctx.beginPath();
        ctx.moveTo(x + dx, y);
        ctx.lineTo(x + dx + (i - 1) * 9, y + (i === 1 ? -10 : 8));
        ctx.stroke();
      });
    } else {
      ctx.fillStyle = '#fde68a';
      [-6, 0, 6].forEach(dx => {
        ctx.beginPath();
        ctx.arc(x + dx, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - 6, y); ctx.lineTo(x + 6, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPlayerDot(x, y, fill, ring, label, radius = 8.5, highlight = false) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 4, radius, radius * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();

    if (highlight) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(x, y, radius + 4.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = fill;
    ctx.strokeStyle = ring;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (label) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 8px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x, y + 0.5);
    }
    ctx.restore();
  }

  function drawGround(now) {
    ctx.fillStyle = '#071b10';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(CX, CY, RX + 16, RY + 14, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#14532d';
    ctx.fill();

    [1.0, 0.84, 0.68, 0.52, 0.36].forEach((r, idx) => {
      ctx.beginPath();
      ctx.ellipse(CX, CY, RX * r, RY * r, 0, 0, Math.PI * 2);
      ctx.fillStyle = idx % 2 === 0 ? '#166534' : '#15803d';
      ctx.fill();
    });
    ctx.restore();

    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.font = '900 13px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(scene.batHand === 'LHB' ? 'LEG-SIDE' : 'OFF-SIDE', CX - 220, CY - 165);
    ctx.fillText(scene.batHand === 'LHB' ? 'OFF-SIDE' : 'LEG-SIDE', CX + 220, CY - 165);
    ctx.restore();

    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(CX, CY, RX * 0.48, RY * 0.50, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const flashing = scene.boundaryFlash && now < scene.boundaryFlash.until;
    ctx.save();
    ctx.strokeStyle = flashing ? scene.boundaryFlash.color : '#f8fafc';
    ctx.lineWidth = flashing ? 5.5 : 3;
    if (flashing) { ctx.shadowColor = scene.boundaryFlash.color; ctx.shadowBlur = 16; }
    ctx.beginPath();
    ctx.ellipse(CX, CY, RX, RY, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = scene.pitchTint;
    ctx.strokeStyle = 'rgba(120, 88, 45, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(CX - 22, PITCH_TOP - 10, 44, (PITCH_BOT - PITCH_TOP) + 20, 5);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(CX - 20, CREASE_TOP); ctx.lineTo(CX + 20, CREASE_TOP);
    ctx.moveTo(CX - 20, CREASE_BOT); ctx.lineTo(CX + 20, CREASE_BOT);
    ctx.stroke();
    ctx.restore();

    if (scene.showPitchDots && scene.pitchPoints.length > 0) {
      ctx.save();
      scene.pitchPoints.slice(-40).forEach(pt => {
        const lenObj = window.GameData.PITCH_LENGTHS.find(l => l.id === pt.length) || window.GameData.PITCH_LENGTHS[2];
        const lineObj = window.GameData.PITCH_LINES.find(l => l.id === pt.line) || window.GameData.PITCH_LINES[1];
        const px = CX + lineObj.xOffset * (scene.batHand === 'LHB' ? -1 : 1);
        const py = lerp(CREASE_TOP + 4, CREASE_BOT - 8, lenObj.yFrac);
        ctx.fillStyle = pt.outcome === 'W' ? '#ef4444' : (pt.outcome >= 4 ? '#facc15' : (pt.outcome === 0 ? '#38bdf8' : '#ffffff'));
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    if (scene.lastBounceSpot && now < scene.lastBounceSpot.until) {
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(scene.lastBounceSpot.x, scene.lastBounceSpot.y, 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (scene.showWagon && scene.wagonShots.length > 0) {
      ctx.save();
      scene.wagonShots.forEach(s => {
        ctx.strokeStyle = s.runs === 6 ? '#facc15' : (s.runs === 4 ? '#38bdf8' : 'rgba(248,250,252,0.48)');
        ctx.lineWidth = s.runs >= 4 ? 2.2 : 1.2;
        ctx.beginPath();
        ctx.moveTo(CX, CREASE_TOP);
        ctx.lineTo(s.tx, s.ty);
        ctx.stroke();
      });
      ctx.restore();
    }

    drawStumps(CX, PITCH_TOP, scene.stumpsBroken === 'top');
    drawStumps(CX, PITCH_BOT, scene.stumpsBroken === 'bot');
  }

  function drawEntities() {
    scene.fielders.forEach((f, idx) => {
      const isChasing = scene.anim && idx === scene.chaserIdx;
      drawPlayerDot(f.x, f.y, scene.bowlColor, scene.bowlAccent, f.id, 8.5, isChasing);
    });

    drawPlayerDot(scene.keeper.x, scene.keeper.y, scene.bowlColor, '#facc15', 'WK', 9, false);
    drawPlayerDot(scene.bowler.x, scene.bowler.y, scene.bowlColor, '#ffffff', 'BWL', 9.2, false);
    drawPlayerDot(scene.nonStriker.x, scene.nonStriker.y, scene.batColor, scene.batAccent, 'NS', 9, false);

    ctx.save();
    ctx.strokeStyle = '#e7cba9';
    ctx.lineWidth = 3.2;
    const baseAng = scene.batHand === 'LHB' ? 0.5 : Math.PI - 0.5;
    const batAngle = baseAng + (scene.batHand === 'LHB' ? 1 : -1) * scene.striker.swing * 2.1;
    ctx.beginPath();
    ctx.moveTo(scene.striker.x, scene.striker.y);
    ctx.lineTo(scene.striker.x + Math.cos(batAngle) * 15, scene.striker.y + Math.sin(batAngle) * 15);
    ctx.stroke();
    ctx.restore();
    drawPlayerDot(scene.striker.x, scene.striker.y, scene.batColor, scene.batAccent, 'BAT', 9.6, false);

    if (scene.runCounterText) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(CX + 32, CY - 14, 98, 26, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#86efac';
      ctx.font = 'bold 11px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(scene.runCounterText, CX + 81, CY - 1);
      ctx.restore();
    }

    if (scene.ball.visible) {
      ctx.save();
      if (scene.ball.trail.length > 1) {
        for (let i = 1; i < scene.ball.trail.length; i++) {
          const alpha = (i / scene.ball.trail.length) * 0.65;
          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
          ctx.lineWidth = (i / scene.ball.trail.length) * 3.8;
          ctx.beginPath();
          ctx.moveTo(scene.ball.trail[i - 1].x, scene.ball.trail[i - 1].y);
          ctx.lineTo(scene.ball.trail[i].x, scene.ball.trail[i].y);
          ctx.stroke();
        }
      }
      if (scene.ball.z > 1) {
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.beginPath();
        ctx.ellipse(scene.ball.x + scene.ball.z * 0.45, scene.ball.y + scene.ball.z * 0.65, 5, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const r = 4.6 + scene.ball.z * 0.16;
      ctx.fillStyle = scene.ballColor;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(scene.ball.x, scene.ball.y - scene.ball.z * 0.6, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.fillStyle = 'rgba(7, 13, 24, 0.78)';
    ctx.beginPath();
    ctx.roundRect(10, 10, 198, 24, 6);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 10px Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`BAT: ${scene.batHand}  •  FIELD: ${scene.fieldPreset}`, 18, 22);
    ctx.restore();

    if (scene.deliveryTag) {
      ctx.save();
      ctx.fillStyle = 'rgba(7, 13, 24, 0.78)';
      ctx.beginPath();
      ctx.roundRect(W - 220, 10, 210, 24, 6);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 10px Segoe UI, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(scene.deliveryTag, W - 18, 22);
      ctx.restore();
    }
  }

  function loop(now = performance.now()) {
    rafId = requestAnimationFrame(loop);
    if (!ctx) return;
    updateAnimation(now);
    drawGround(now);
    drawEntities();
  }

  return { attach, configure, setField, toggleWagon, togglePitchDots, animateBall, resetPositions, showBanner };
})();
