// File: live_match_ui.js (v1.01.23 — Full-Screen Landscape Arena + Post-Toss Best XI / Bench Selector + Real 5-Day Test Cricket HUD)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  const HQ = window.AbristanHQ;

  let arenaOpen = false;
  let forceRotateLandscape = false;
  let sfxEnabled = true;
  let timingModeEnabled = true;

  let activePanel = null; // null | "scorecard" | "commentary" | "records"
  let plannerOpen = false;
  let impactModalOpen = false;
  let fieldSetupMode = false;
  let selectedFielderIdx = -1;

  let selectedAgg = "balanced";
  let selectedBatPlan = "standard";
  let selectedShot = "";
  let selectedBowlerId = "";
  let selectedBowlPlan = "pitch_exploit";
  let selectedVarNum = "";
  let selectedLength = "good";
  let selectedSimMode = "1";
  let autoSimRunning = false;
  let autoSimTimerId = null;
  let autoSimBallsRemaining = 0;
  let autoSimTargetInningsIdx = -1;
  let autoSimStopAtInnings = true;
  let autoSimSpeed = 1; // 0.5, 0.75, 1, 2, 3, 4
  const AUTO_SIM_SPEEDS = [0.5, 0.75, 1, 2, 3, 4];

  function getAutoSimTimings(spd) {
    const map = {
      0.5:  { stepMs: 2200, animMs: 1800 },
      0.75: { stepMs: 1550, animMs: 1280 },
      1:    { stepMs: 1120, animMs: 920 },
      2:    { stepMs: 600,  animMs: 490 },
      3:    { stepMs: 380,  animMs: 300 },
      4:    { stepMs: 240,  animMs: 185 }
    };
    return map[spd] || map[1];
  }

  function stopAutoSimLoop() {
    autoSimRunning = false;
    if (autoSimTimerId) {
      clearTimeout(autoSimTimerId);
      autoSimTimerId = null;
    }
  }

  function syncArenaViewportVars() {
    const ov = document.getElementById("landscapeArenaOverlay");
    if (!ov) return;
    const vv = window.visualViewport;
    const w = Math.round(vv ? vv.width : window.innerWidth);
    const h = Math.round(vv ? vv.height : window.innerHeight);
    ov.style.setProperty("--arena-w", w + "px");
    ov.style.setProperty("--arena-h", h + "px");
    // Auto-disable forced 90-deg rotation if physical device is already in landscape!
    if (w > h && forceRotateLandscape) {
      forceRotateLandscape = false;
      ov.classList.remove("force-rotate");
    }
  }
  window.addEventListener("resize", syncArenaViewportVars);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", syncArenaViewportVars);

  // Post-Toss Playing XI Selection draft state (per session)
  let xiDraftSessionId = null;
  let xiDraftIds = []; // ordered array of up to 11 player IDs

  let animFrameId = null;
  let currentAnimState = null;

  let timingAnimId = null;
  let timingPos = 0.5;
  let timingDir = 1;
  let lastTimingBadge = "";

  // Offscreen static pitch/stadium cache so 100+ over matches redraw in <1ms (Zero Lag!)
  let staticGroundCache = null;
  let staticGroundCacheKey = "";
  let currentGroundVenue = { name: "", city: "" };
  let scorecardSubMode = "INN_0"; // "INN_0" | "INN_1" | "INN_2" | "INN_3" | "SUMMARY"

  function drawCurvedGroundText(ctx, rawText, cx, cy, rx, ry, isTop, fontSize, fillStyle) {
    const txt = String(rawText || "").trim().toUpperCase();
    if (!txt) return;
    ctx.save();
    ctx.font = "900 " + fontSize + "px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Measure angular span along the oval arc so letters never crowd or clip
    const chars = txt.split("");
    const charWidths = chars.map((ch) => Math.max(3.5, ctx.measureText(ch).width + 1.2));
    const totalPx = charWidths.reduce((a, b) => a + b, 0);
    const avgR = (rx + ry) * 0.52;
    const maxSpan = isTop ? 1.72 : 1.45; // radians max spread along top/bottom arc
    const pxScale = (totalPx / avgR) > maxSpan ? (maxSpan * avgR / totalPx) : 1;
    const totalAngle = (totalPx * pxScale) / avgR;

    let curAngle = isTop ? (-Math.PI / 2 - totalAngle / 2) : (Math.PI / 2 + totalAngle / 2);

    for (let i = 0; i < chars.length; i++) {
      const step = (charWidths[i] * pxScale) / avgR;
      const midA = isTop ? (curAngle + step / 2) : (curAngle - step / 2);
      const x = cx + rx * Math.cos(midA);
      const y = cy + ry * Math.sin(midA);
      // Tangent angle of ellipse at parameter midA
      const tx = -rx * Math.sin(midA);
      const ty = ry * Math.cos(midA);
      let rot = Math.atan2(ty, tx);
      if (!isTop) rot += Math.PI; // keep bottom text upright left-to-right

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = "rgba(4, 24, 14, 0.55)";
      ctx.fillText(chars[i], 0.6, 0.8);
      ctx.fillStyle = fillStyle;
      ctx.fillText(chars[i], 0, 0);
      ctx.restore();

      curAngle = isTop ? (curAngle + step) : (curAngle - step);
    }
    ctx.restore();
  }

  function drawSponsorTurfMat(ctx, x, y, w, h, title, bgCol, accentCol, subTxt) {
    ctx.save();
    // Soft turf shadow under broadcast mat
    ctx.fillStyle = "rgba(4, 18, 10, 0.42)";
    drawRoundedRectPath(ctx, x + 1.2, y + 1.5, w, h, 3.5);
    ctx.fill();

    // Main broadcast sponsor mat painted/laid on grass
    ctx.fillStyle = bgCol;
    drawRoundedRectPath(ctx, x, y, w, h, 3.5);
    ctx.fill();

    // Top & bottom thin accent strips (authentic cricket broadcast mat look)
    ctx.fillStyle = accentCol;
    ctx.fillRect(x + 2, y + 1.2, w - 4, 2);
    ctx.fillRect(x + 2, y + h - 3.2, w - 4, 2);

    // Subtle crisp mat outline
    ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
    ctx.lineWidth = 0.85;
    drawRoundedRectPath(ctx, x, y, w, h, 3.5);
    ctx.stroke();

    // Subtle grass mow transparency overlay so it blends into the turf
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    ctx.fillRect(x + 1, y + 1, w / 2, h - 2);

    // Bold Sponsor Brand Name
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 9.5px system-ui, -apple-system, sans-serif";
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.fillText(title, x + w / 2 + 0.5, y + (subTxt ? h * 0.44 : h * 0.53) + 0.6);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(title, x + w / 2, y + (subTxt ? h * 0.44 : h * 0.53));

    if (subTxt) {
      ctx.font = "800 4.8px system-ui, sans-serif";
      ctx.fillStyle = "#fde047";
      ctx.fillText(subTxt, x + w / 2, y + h * 0.76);
    }
    ctx.restore();
  }

  function getStaticGroundCanvas(W, H, dpr, isLHB, stadiumObj) {
    const vName = (stadiumObj && stadiumObj.name) ? stadiumObj.name : (currentGroundVenue.name || "ABRISTAN CRICKET GROUND");
    const vCity = (stadiumObj && stadiumObj.city) ? stadiumObj.city : (currentGroundVenue.city || "SAMAYUN CITY");
    const key = W + "x" + H + "@" + dpr + "_" + (isLHB ? "L" : "R") + "_" + vName + "_" + vCity;
    if (staticGroundCache && staticGroundCacheKey === key) return staticGroundCache;
    const off = document.createElement("canvas");
    off.width = W * dpr;
    off.height = H * dpr;
    const ctx = off.getContext("2d");
    ctx.scale(dpr, dpr);

    ctx.fillStyle = "#06111f";
    ctx.fillRect(0, 0, W, H);
    ctx.beginPath();
    ctx.ellipse(180, 142, 174, 134, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#0f2138";
    ctx.fill();
    ctx.strokeStyle = "#264066";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(180, 142, 160, 122, 0, 0, Math.PI * 2);
    ctx.clip();
    const grad = ctx.createRadialGradient(180, 142, 18, 180, 142, 164);
    grad.addColorStop(0, "#1f7a42");
    grad.addColorStop(1, "#124c2a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    for (let sx = 12; sx < W; sx += 22) ctx.fillRect(sx, 0, 11, H);
    ctx.restore();

    // Outer White Boundary Rope
    ctx.beginPath();
    ctx.ellipse(180, 142, 156, 118, 0, 0, Math.PI * 2);
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Inner 30-Yard Circle (Dashed)
    ctx.beginPath();
    ctx.ellipse(180, 142, 90, 66, 0, 0, Math.PI * 2);
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.setLineDash([]);

    // Painted Stadium (Maidan) Name along Upper Ground Circle & City Name along Lower Ground Circle!
    const cleanStadiumName = vName.length > 42 ? (vName.slice(0, 41) + "…") : vName;
    const stadFont = cleanStadiumName.length > 30 ? 6.6 : cleanStadiumName.length > 22 ? 7.3 : 8.2;
    drawCurvedGroundText(ctx, cleanStadiumName, 180, 142, 134, 96, true, stadFont, "rgba(255, 255, 255, 0.72)");
    drawCurvedGroundText(ctx, "★ " + vCity + " ★", 180, 142, 130, 93, false, 8.2, "rgba(250, 204, 21, 0.80)");

    // Real Pitch-Side Broadcast Ad Mats inside the 30-Yard Circle: Left = MUSK | Right = M-SAFE!
    drawSponsorTurfMat(ctx, 105, 131, 56, 22, "MUSK", "rgba(11, 40, 88, 0.80)", "#facc15", "ENTERPRISES");
    drawSponsorTurfMat(ctx, 199, 131, 56, 22, "M-SAFE", "rgba(153, 27, 27, 0.82)", "#facc15", "ELECTRIC");

    ctx.font = "bold 9px system-ui, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    ctx.textAlign = "center";
    ctx.fillText(isLHB ? "LEG-SIDE" : "OFF-SIDE", 48, 18);
    ctx.fillText(isLHB ? "OFF-SIDE" : "LEG-SIDE", 312, 18);

    // 22-Yard Cricket Pitch Strip
    ctx.fillStyle = "#d9bc8c";
    ctx.fillRect(171, 102, 18, 80);
    ctx.strokeStyle = "#a38452";
    ctx.lineWidth = 1;
    ctx.strokeRect(171, 102, 18, 80);

    // Crease Markings
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(166, 112); ctx.lineTo(194, 112);
    ctx.moveTo(166, 172); ctx.lineTo(194, 172);
    ctx.stroke();

    // Stumps
    ctx.fillStyle = "#facc15";
    ctx.fillRect(176, 106, 8, 3);
    ctx.fillRect(176, 175, 8, 3);

    staticGroundCache = off;
    staticGroundCacheKey = key;
    return off;
  }

  // ==================== OFFLINE WEB AUDIO STADIUM SFX ====================
  let audioCtx = null;
  function getAudioCtx() {
    if (!sfxEnabled) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      return audioCtx;
    } catch { return null; }
  }

  function playSfx(kind) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const tone = (freq, endFreq, dur, type, vol, delay) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type || "triangle";
        osc.frequency.setValueAtTime(freq, now + (delay || 0));
        if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + (delay || 0) + dur);
        gain.gain.setValueAtTime(vol || 0.14, now + (delay || 0));
        gain.gain.exponentialRampToValueAtTime(0.001, now + (delay || 0) + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + (delay || 0));
        osc.stop(now + (delay || 0) + dur);
      };

      if (kind === "six") {
        tone(220, 90, 0.08, "square", 0.20, 0);
        tone(523, 784, 0.18, "triangle", 0.14, 0.06);
        tone(784, 1046, 0.25, "sine", 0.16, 0.18);
      } else if (kind === "four") {
        tone(240, 110, 0.07, "triangle", 0.18, 0);
        tone(440, 660, 0.16, "triangle", 0.12, 0.06);
      } else if (kind === "wicket") {
        tone(180, 60, 0.14, "sawtooth", 0.20, 0);
        tone(130, 50, 0.22, "square", 0.16, 0.08);
      } else if (kind === "hattrick") {
        tone(523, 659, 0.12, "triangle", 0.18, 0);
        tone(659, 784, 0.14, "triangle", 0.18, 0.10);
        tone(784, 1046, 0.28, "sine", 0.22, 0.22);
      } else if (kind === "super6") {
        tone(523, 659, 0.10, "square", 0.16, 0);
        tone(659, 784, 0.10, "square", 0.16, 0.09);
        tone(784, 1046, 0.14, "triangle", 0.20, 0.18);
        tone(1046, 1318, 0.32, "sine", 0.24, 0.30);
      } else if (kind === "run") {
        tone(280, 150, 0.06, "triangle", 0.12, 0);
      } else {
        tone(190, 110, 0.05, "sine", 0.08, 0);
      }
    } catch {}
  }

  async function requestLandscapeFullscreen() {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement) {
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      }
      if (screen.orientation && screen.orientation.lock) {
        await screen.orientation.lock("landscape");
      }
    } catch {}
  }

  async function exitLandscapeFullscreen() {
    try {
      if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
      if (document.fullscreenElement && document.exitFullscreen) await document.exitFullscreen();
    } catch {}
  }

  // ==================== TIMING METER ====================
  function stopTimingLoop() {
    if (timingAnimId) { cancelAnimationFrame(timingAnimId); timingAnimId = null; }
  }

  function startTimingLoop() {
    stopTimingLoop();
    if (!timingModeEnabled || !arenaOpen) return;
    const bar = document.getElementById("lcTimingCursor");
    const track = bar ? bar.parentElement : null;
    if (!bar || !track) return;
    let trackW = track.clientWidth || 160;
    let lastTs = performance.now();
    function step(now) {
      if (!bar.isConnected || !arenaOpen || !timingModeEnabled) { timingAnimId = null; return; }
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      timingPos += timingDir * dt * 1.45;
      if (timingPos >= 1) { timingPos = 1; timingDir = -1; }
      else if (timingPos <= 0) { timingPos = 0; timingDir = 1; }
      if (trackW < 20) trackW = track.clientWidth || 160;
      bar.style.transform = "translate3d(" + (timingPos * trackW).toFixed(1) + "px,0,0)";
      timingAnimId = requestAnimationFrame(step);
    }
    timingAnimId = requestAnimationFrame(step);
  }

  function evaluateTiming() {
    if (!timingModeEnabled) return { quality: null, label: "" };
    const dist = Math.abs(timingPos - 0.5);
    if (dist <= 0.12) return { quality: "perfect", label: "PERFECT TIMING!" };
    if (dist <= 0.28) return { quality: "good", label: "GOOD TIMING" };
    return { quality: "poor", label: "EARLY / LATE!" };
  }

  // ==================== 2D ANIMATED CRICKET GROUND CANVAS ====================
  function mapShotToCanvas(x, y) { return { cx: 20 + x, cy: 10 + y }; }

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  const BASE_FIELDERS = [
    { name: "Slip",    x: 162, y: 66 },
    { name: "Point",   x: 82,  y: 118 },
    { name: "Cover",   x: 96,  y: 182 },
    { name: "Mid-Off", x: 146, y: 206 },
    { name: "Mid-On",  x: 214, y: 206 },
    { name: "Mid-Wkt", x: 266, y: 174 },
    { name: "Sq Leg",  x: 280, y: 118 },
    { name: "FineLeg", x: 248, y: 64 },
    { name: "3rd Man", x: 110, y: 58 }
  ];

  function drawLiveGround(canvas, inn, anim) {
    if (!canvas || !inn) return;
    const W = 360, H = 280;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }
    const ctx = canvas.getContext("2d");
    ctx.save();
    ctx.scale(dpr, dpr);

    const striker = inn.batters[inn.striker] || { battingHand: "RHB" };
    const isLHB = striker.battingHand === "LHB";
    const bgCanvas = getStaticGroundCanvas(W, H, dpr, isLHB, currentGroundVenue);
    ctx.drawImage(bgCanvas, 0, 0, W, H);

    const batX = 180, batY = 112;
    if (selectedShot) {
      const hand = isLHB ? "LHB" : "RHB";
      const targetShot = HQ.BATTING_SHOT_MAPS[hand].shots.find((s) => String(s.num) === String(selectedShot));
      if (targetShot) {
        const aimPt = mapShotToCanvas(targetShot.x, targetShot.y);
        ctx.beginPath();
        ctx.moveTo(batX, batY);
        ctx.lineTo(aimPt.cx, aimPt.cy);
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = "rgba(250,204,21,0.75)";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(aimPt.cx, aimPt.cy, 7, 0, Math.PI * 2);
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    const shots = inn.shotEvents || [];
    shots.forEach((ev, idx) => {
      const pt = mapShotToCanvas(ev.x, ev.y);
      const isRecent = idx === shots.length - 1;
      const col = ev.runs === 6 ? "rgba(250,204,21,0.58)"
        : ev.runs === 4 ? "rgba(56,189,248,0.55)"
        : "rgba(226,232,240,0.26)";
      ctx.beginPath();
      ctx.moveTo(batX, batY);
      ctx.lineTo(pt.cx, pt.cy);
      ctx.strokeStyle = col;
      ctx.lineWidth = isRecent ? 2.0 : 1.0;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(pt.cx, pt.cy, ev.runs >= 4 ? 2.6 : 1.7, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    });

    const sourceFielders = (inn.fieldPositions && inn.fieldPositions.length === 9) ? inn.fieldPositions : BASE_FIELDERS;
    const fielders = sourceFielders.map((f) => ({ ...f }));
    const wkPos = { x: 180, y: 92 };
    const bowlerPos = { x: 180, y: 194 };
    const strikerPos = { x: 175, y: 114 };
    const nonStrikerPos = { x: 185, y: 170 };
    let batSwingAngle = 0;
    let ballPos = null;
    let ballRadius = 3.5;
    let ballShadowOffset = 0;
    let bannerText = "";
    let bannerColor = "#facc15";
    let activeTrailEnd = null;
    let activeTrailColor = "#38bdf8";

    if (anim && anim.ev) {
      const t = anim.progress;
      const ev = anim.ev;
      const tgt = mapShotToCanvas(ev.targetX, ev.targetY);
      const dx = tgt.cx - batX, dy = tgt.cy - batY;
      const distScale = ev.runs === 6 ? 1.08 : ev.runs === 4 ? 1.0 : ev.runs === 3 ? 0.84 : ev.runs === 2 ? 0.72 : ev.runs === 1 ? 0.56 : 0.22;
      const stopX = batX + dx * distScale;
      const stopY = batY + dy * distScale;

      let chaserIdx = 0, bestD = 1e9;
      fielders.forEach((f, i) => {
        const d = Math.hypot(f.x - stopX, f.y - stopY);
        if (d < bestD) { bestD = d; chaserIdx = i; }
      });

      if (t < 0.24) {
        const p = t / 0.24;
        bowlerPos.y = 200 - p * 22;
        const curve = Math.sin(p * Math.PI) * (ev.bowlerStyle && ev.bowlerStyle.includes("Left") ? -6 : 6);
        ballPos = { x: 180 + curve, y: 176 - p * 64 };
      } else {
        batSwingAngle = Math.min(1, (t - 0.24) * 5) * 1.1;
        if (ev.isWicket) {
          const p = (t - 0.24) / 0.76;
          ballPos = { x: 180 + p * 16, y: 108 - p * 14 };
          bannerText = "OUT! " + String(ev.dismissalType || "WICKET").toUpperCase();
          bannerColor = "#ef4444";
        } else if (ev.runs === 0) {
          const p = (t - 0.24) / 0.76;
          if (p < 0.5) {
            const q = p / 0.5;
            ballPos = { x: batX + (stopX - batX) * q, y: batY + (stopY - batY) * q };
          } else {
            const q = (p - 0.5) / 0.5;
            ballPos = { x: stopX + (bowlerPos.x - stopX) * q, y: stopY + (bowlerPos.y - stopY) * q };
          }
          bannerText = "DOT BALL";
          bannerColor = "#94a3b8";
        } else {
          const p = (t - 0.24) / 0.76;
          activeTrailColor = ev.runs === 6 ? "#facc15" : ev.runs === 4 ? "#38bdf8" : "#4ade80";

          if (ev.runs === 6) {
            const q = Math.min(1, p / 0.74);
            ballPos = { x: batX + (stopX - batX) * q, y: batY + (stopY - batY) * q };
            activeTrailEnd = ballPos;
            const arc = Math.sin(q * Math.PI);
            ballRadius = 3.6 + arc * 4.8;
            ballShadowOffset = arc * 16;
            const ch = fielders[chaserIdx];
            ch.x = ch.x + (stopX - ch.x) * Math.min(0.65, q * 0.72);
            ch.y = ch.y + (stopY - ch.y) * Math.min(0.65, q * 0.72);
            bannerText = "SIX! " + (ev.shot ? ("#" + ev.shot.num + " " + ev.shot.name) : "");
            bannerColor = "#facc15";
          } else if (ev.runs === 4) {
            const q = Math.min(1, p / 0.70);
            ballPos = { x: batX + (stopX - batX) * q, y: batY + (stopY - batY) * q };
            activeTrailEnd = ballPos;
            const ch = fielders[chaserIdx];
            ch.x = ch.x + (stopX - ch.x) * Math.min(0.88, q * 0.96);
            ch.y = ch.y + (stopY - ch.y) * Math.min(0.88, q * 0.96);
            bannerText = "FOUR! " + (ev.shot ? ("#" + ev.shot.num + " " + ev.shot.name) : "");
            bannerColor = "#38bdf8";
          } else {
            const ch = fielders[chaserIdx];
            if (p < 0.52) {
              const q = p / 0.52;
              ballPos = { x: batX + (stopX - batX) * q, y: batY + (stopY - batY) * q };
              activeTrailEnd = ballPos;
              ch.x = ch.x + (stopX - ch.x) * q;
              ch.y = ch.y + (stopY - ch.y) * q;
            } else {
              const q = (p - 0.52) / 0.48;
              ch.x = stopX;
              ch.y = stopY;
              activeTrailEnd = { x: stopX, y: stopY };
              ballPos = { x: stopX + (wkPos.x - stopX) * q, y: stopY + (wkPos.y - stopY) * q };
            }

            const crossings = ev.runs;
            const runPhase = Math.min(crossings, p * crossings * 1.15);
            const legIdx = Math.floor(runPhase);
            const legFrac = runPhase - legIdx;
            const evenLeg = legIdx % 2 === 0;
            const topY = 114, botY = 170;
            if (runPhase >= crossings) {
              const swapped = crossings % 2 === 1;
              strikerPos.y = swapped ? botY : topY;
              nonStrikerPos.y = swapped ? topY : botY;
            } else {
              strikerPos.y = evenLeg ? (topY + (botY - topY) * legFrac) : (botY - (botY - topY) * legFrac);
              nonStrikerPos.y = evenLeg ? (botY - (botY - topY) * legFrac) : (topY + (botY - topY) * legFrac);
            }
            const completedNow = Math.min(ev.runs, Math.floor(runPhase) + 1);
            bannerText = "+" + completedNow + " RUN" + (ev.runs > 1 ? "S" : "") + " (" + (ev.shot ? ev.shot.name : "Run") + ")";
            bannerColor = "#4ade80";
          }
        }
      }
    }

    if (activeTrailEnd) {
      ctx.beginPath();
      ctx.moveTo(batX, batY);
      ctx.lineTo(activeTrailEnd.x, activeTrailEnd.y);
      ctx.strokeStyle = activeTrailColor;
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }

    const drawMiniPlayer = (x, y, jerseyCol, capCol, label, withBat, swing) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.beginPath();
      ctx.ellipse(0, 4, 6, 2.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.8, 3.8, 0, 0, Math.PI * 2);
      ctx.fillStyle = jerseyCol;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -1, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = capCol;
      ctx.fill();
      if (withBat) {
        ctx.rotate(swing || 0.3);
        ctx.fillStyle = "#e8c488";
        ctx.fillRect(3, -1, 8, 2.2);
      }
      ctx.restore();
      if (label) {
        ctx.font = "bold 7px system-ui, sans-serif";
        ctx.fillStyle = "#f1f5f9";
        ctx.textAlign = "center";
        ctx.fillText(label, x, y + 12);
      }
    };

    const isTestWhites = inn.maxOvers > 60;
    const fieldCol = isTestWhites ? "#f1f5f9" : (inn.bowlTeamCode === "ABR" ? "#1d4ed8" : "#dc2626");
    const fieldCap = inn.bowlTeamCode === "ABR" ? "#1d4ed8" : "#dc2626";
    const batCol   = isTestWhites ? "#ffffff" : (inn.teamCode === "ABR" ? "#2563eb" : "#e11d48");
    const batCap   = "#facc15";

    fielders.forEach((f, fi) => {
      const showLbl = fieldSetupMode ? f.name : "";
      drawMiniPlayer(f.x, f.y, fieldCol, fieldCap, showLbl, false, 0);
      if (fieldSetupMode) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, fi === selectedFielderIdx ? 11 : 8.5, 0, Math.PI * 2);
        ctx.strokeStyle = fi === selectedFielderIdx ? "#facc15" : "rgba(56, 189, 248, 0.7)";
        ctx.lineWidth = fi === selectedFielderIdx ? 2.2 : 1.2;
        ctx.stroke();
      }
    });
    drawMiniPlayer(wkPos.x, wkPos.y, fieldCol, "#facc15", "WK", false, 0);
    drawMiniPlayer(bowlerPos.x, bowlerPos.y, fieldCol, fieldCap, "BWL", false, 0);
    drawMiniPlayer(strikerPos.x, strikerPos.y, batCol, batCap, "", true, batSwingAngle);
    drawMiniPlayer(nonStrikerPos.x, nonStrikerPos.y, batCol, "#93c5fd", "", true, 0.2);

    if (ballPos) {
      if (ballShadowOffset > 1) {
        ctx.beginPath();
        ctx.arc(ballPos.x + 3, ballPos.y + ballShadowOffset, 3, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(ballPos.x, ballPos.y - ballShadowOffset * 0.4, ballRadius, 0, Math.PI * 2);
      ctx.fillStyle = isTestWhites ? "#dc2626" : "#ffffff";
      ctx.fill();
      ctx.strokeStyle = isTestWhites ? "#fca5a5" : "#dc2626";
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    if (anim && anim.ev && anim.ev.streakTriggered) {
      const st = anim.ev.streakTriggered;
      bannerText = (st.tier === "SUPER6" ? "SUPER-6! " : "HAT-TRICK! ") + st.kind;
      bannerColor = st.tier === "SUPER6" ? "#e879f9" : "#facc15";
    }
    if (bannerText) {
      ctx.fillStyle = "rgba(6, 14, 26, 0.94)";
      drawRoundedRectPath(ctx, 56, 246, 248, 24, 12);
      ctx.fill();
      ctx.strokeStyle = bannerColor;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.font = "bold 10.5px system-ui, sans-serif";
      ctx.fillStyle = bannerColor;
      ctx.textAlign = "center";
      ctx.fillText(bannerText.slice(0, 38), 180, 262);
    }

    ctx.restore();
  }

  function startGroundAnimation(inn, ev, customDurMs) {
    if (animFrameId) { cancelAnimationFrame(animFrameId); animFrameId = null; }
    const fastAuto = autoSimRunning && autoSimSpeed >= 3;
    if (ev.streakTriggered) playSfx(ev.streakTriggered.tier === "SUPER6" ? "super6" : "hattrick");
    else if (ev.isWicket) playSfx("wicket");
    else if (ev.runs === 6) playSfx("six");
    else if (ev.runs === 4) playSfx("four");
    else if (!fastAuto && ev.runs > 0) playSfx("run");
    else if (!fastAuto) playSfx("dot");

    const duration = customDurMs || ((ev.runs >= 1 && ev.runs <= 3) ? 1200 : 950);
    const startTs = performance.now();
    currentAnimState = { inn, ev, progress: 0 };

    let lastFrameTs = 0;
    const minFrameGap = fastAuto ? 32 : 16;
    function tick(now) {
      const canvas = document.getElementById("liveGroundCanvas");
      if (!canvas) { animFrameId = null; return; }
      const p = Math.min(1, (now - startTs) / duration);
      if (p < 1 && (now - lastFrameTs) < minFrameGap) {
        animFrameId = requestAnimationFrame(tick);
        return;
      }
      lastFrameTs = now;
      currentAnimState.progress = p;
      drawLiveGround(canvas, inn, currentAnimState);
      if (p < 1) animFrameId = requestAnimationFrame(tick);
      else animFrameId = null;
    }
    animFrameId = requestAnimationFrame(tick);
  }

  // ==================== SIDE DRAWER CONTENT (SCORECARD / COMMENTARY / RECORD BOOK) ====================
  function buildDrawerInnerHTML(session, appState) {
    if (activePanel === "scorecard") {
      const bc = HQ.BroadcastUI;
      const ordLbl = (i) => i === 0 ? "1st Inn" : i === 1 ? "2nd Inn" : i === 2 ? "3rd Inn" : "4th Inn";
      if (!scorecardSubMode || (scorecardSubMode.startsWith("INN_") && Number(scorecardSubMode.split("_")[1]) >= session.innings.length)) {
        scorecardSubMode = "INN_" + Math.max(0, session.innings.length - 1);
      }
      const innTabs = session.innings.map((inn, idx) => {
        const key = "INN_" + idx;
        return '<button class="pill ' + (scorecardSubMode === key ? "active" : "") + ' bc-sc-tab" data-mode="' + key + '" type="button">' + ordLbl(idx) + ' (' + inn.teamCode + ')</button>';
      }).join("");
      const navBtns = '<div class="pill-row" style="margin-bottom:8px;">'
        + innTabs
        + '<button class="pill ' + (scorecardSubMode === "SUMMARY" ? "active" : "") + ' bc-sc-tab" data-mode="SUMMARY" type="button">Match Summary</button>'
        + '</div>';

      let content = "";
      if (bc) {
        if (scorecardSubMode === "SUMMARY") {
          content = bc.buildMatchSummaryHTML(session);
        } else {
          const selIdx = Math.max(0, Math.min(session.innings.length - 1, Number(scorecardSubMode.split("_")[1]) || 0));
          const selInn = session.innings[selIdx];
          const fUrl = HQ.Flags ? HQ.Flags.getFlagUrl(selInn.teamCode) : "";
          const boldBanner = '<div class="inn-bold-banner">'
            + '<div style="display:flex;align-items:center;gap:8px;">'
            + (fUrl ? '<img class="flag-circle" src="' + fUrl + '" style="width:28px;height:28px;" />' : '')
            + '<div><div class="muted" style="font-size:0.65rem;font-weight:800;">' + ordLbl(selIdx).toUpperCase() + (selInn.isFollowOn ? " (FOLLOW-ON)" : "") + '</div>'
            + '<b style="font-size:0.95rem;color:#fff;">' + selInn.team.toUpperCase() + '</b></div></div>'
            + '<div class="inn-bold-score">' + selInn.runs + '/' + selInn.wickets + (selInn.declared ? 'd' : '') + ' <span style="font-size:0.75rem;color:#cbd5e1;font-weight:700;">(' + selInn.oversText + ' ov)</span></div>'
            + '</div>';
          content = boldBanner
            + bc.buildBattingScorecardHTML(selInn, session, selIdx + 1)
            + bc.buildBowlingScorecardHTML(selInn, session, selIdx + 1);
        }
      }
      const benchHtml = (session.benchA && session.benchA.length)
        ? '<div class="mc-rec-card" style="margin-top:8px;"><b class="gold">Bench / Reserves (' + session.benchA.length + ')</b>'
          + '<div class="muted" style="margin-top:4px;font-size:0.72rem;line-height:1.5;">'
          + session.benchA.map((p) => p.fullName + ' (' + p.role + ')').join(' · ')
          + '</div></div>'
        : "";
      return { title: "TV Broadcast Scorecard", body: navBtns + content + benchHtml };
    }

    if (activePanel === "commentary") {
      const comm = session.innings.slice().reverse().flatMap((inn) => [
        { type: "milestone-near", text: "=== " + inn.team + (inn.isFollowOn ? " (f/o)" : "") + ": " + inn.runs + "/" + inn.wickets + (inn.declared ? "d" : "") + " (" + inn.oversText + " ov) ===" },
        ...inn.commentary
      ]);
      const rows = comm.length
        ? comm.map((c) => "<div class=\"comm-line " + (c.type || "") + "\">" + c.text + "</div>").join("")
        : "<div class=\"muted\">Ball-by-ball commentary match start hote hi yahan dikhegi.</div>";
      return { title: "Live Ball-by-Ball Commentary", body: "<div class=\"commentary-box\" style=\"max-height:none;\">" + rows + "</div>" };
    }

    if (activePanel === "records") {
      const fmt = session.format;
      const st = appState.stadiums.find((s) => s.id === session.stadium.id) || session.stadium;
      const sortedCodes = [session.teamA.code, session.teamB.code].sort();
      const h2h = appState.h2h[sortedCodes[0] + "_" + sortedCodes[1] + "_" + fmt];
      const uCodeRec = session.userCode || (appState && appState.controlledCountry) || "ABR";
      const abrPlayers = appState.playersByCountry[uCodeRec] || [];
      const getR = (p) => (p.career && p.career[fmt]) ? p.career[fmt].runs : 0;
      const getHS = (p) => (p.career && p.career[fmt]) ? p.career[fmt].hs : 0;
      const getW = (p) => (p.career && p.career[fmt]) ? p.career[fmt].wickets : 0;

      const topBatHtml = [...abrPlayers].sort((a, b) => getR(b) - getR(a)).slice(0, 5)
        .map((p, i) => "<div class=\"muted\" style=\"font-size:0.72rem;margin-top:3px;\">" + (i + 1) + ". <b>" + p.fullName + "</b> — " + getR(p) + " runs (HS " + getHS(p) + ")</div>").join("");
      const topBowlHtml = [...abrPlayers].sort((a, b) => getW(b) - getW(a)).slice(0, 5)
        .map((p, i) => "<div class=\"muted\" style=\"font-size:0.72rem;margin-top:3px;\">" + (i + 1) + ". <b>" + p.fullName + "</b> — " + getW(p) + " wkts</div>").join("");
      const h2hText = h2h
        ? ("Played: <b>" + h2h.p + "</b><br/>" + h2h.team1 + " Wins: <b class=\"green\">" + h2h.w1 + "</b> · " + h2h.team2 + " Wins: <b class=\"blue\">" + h2h.w2 + "</b> · Draw/Tie: <b>" + h2h.d + "</b>")
        : "First official meeting in this format!";

      const html = "<div class=\"mc-rec-grid\">"
        + "<div class=\"mc-rec-card\"><b class=\"gold\">Venue — " + st.name + "</b>"
        + "<div class=\"muted\" style=\"margin-top:4px;line-height:1.5;\">City: <b>" + st.city + "</b> (" + st.region + ")<br/>"
        + "Matches: <b>" + st.records.matches + "</b> · High Total: <b class=\"gold\">" + st.records.highestTotal + "</b> (" + st.records.highestTeam + ")<br/>"
        + "Top Scorer: <b class=\"green\">" + st.records.topScorer + "</b></div></div>"
        + "<div class=\"mc-rec-card\"><b class=\"gold\">Head-to-Head (" + session.teamA.code + " vs " + session.teamB.code + " · " + fmt + ")</b>"
        + "<div class=\"muted\" style=\"margin-top:4px;line-height:1.5;\">" + h2hText + "</div></div></div>"
        + "<div class=\"mc-rec-grid\" style=\"margin-top:8px;\">"
        + "<div class=\"mc-rec-card\"><b class=\"gold\">ABRISTAN Top " + fmt + " Batters</b>" + topBatHtml + "</div>"
        + "<div class=\"mc-rec-card\"><b class=\"gold\">ABRISTAN Top " + fmt + " Bowlers</b>" + topBowlHtml + "</div></div>";
      // v1.01.24: Live Milestones & Cheer 👏 System
      const curI = session.innings[session.currentInningsIdx];
      const liveMilestones = [];
      if (curI) {
        [curI.batters[curI.striker], curI.batters[curI.nonStriker]].forEach((b) => {
          if (!b || b.out) return;
          if (b.runs >= 35 && b.runs < 50) liveMilestones.push({ id: "M50_" + b.id, pId: b.id, role: "bat", name: b.name, text: (50 - b.runs) + " runs needed for Fifty (50)!" });
          else if (b.runs >= 80 && b.runs < 100) liveMilestones.push({ id: "M100_" + b.id, pId: b.id, role: "bat", name: b.name, text: (100 - b.runs) + " runs needed for Century (100)!" });
          else if (b.runs >= 100) liveMilestones.push({ id: "M100H_" + b.id, pId: b.id, role: "bat", name: b.name, text: "Scored a Century (" + b.runs + "*) — Celebrate!" });
          else if (b.runs >= 50) liveMilestones.push({ id: "M50H_" + b.id, pId: b.id, role: "bat", name: b.name, text: "Scored a Fifty (" + b.runs + "*) — Celebrate!" });
          if (b.targetCareerM && (b.targetCareerM - (b.priorRuns + b.runs)) > 0 && (b.targetCareerM - (b.priorRuns + b.runs)) <= 35) {
            liveMilestones.push({ id: "MC_" + b.id, pId: b.id, role: "bat", name: b.name, text: (b.targetCareerM - (b.priorRuns + b.runs)) + " runs away from " + b.targetCareerM + " career " + fmt + " runs!" });
          }
        });
        const actB = curI.bowlers[curI.activeBowlerIdx];
        if (actB) {
          if (actB.wickets === 3 || actB.wickets === 4) liveMilestones.push({ id: "M5W_" + actB.id, pId: actB.id, role: "bowl", name: actB.name, text: (5 - actB.wickets) + " wicket(s) needed for 5-Wicket Haul!" });
          else if (actB.wickets >= 5) liveMilestones.push({ id: "M5WH_" + actB.id, pId: actB.id, role: "bowl", name: actB.name, text: "5-Wicket Haul (" + actB.wickets + "/" + actB.runs + ") — Celebrate!" });
        }
      }
      const cheered = session.cheeredMilestones || {};
      const cheerSectionHtml = '<div class="mc-rec-card" style="margin-bottom:8px;border-color:rgba(234,179,8,0.5);">'
        + '<b class="gold">Live Milestones &amp; Records (Cheer 👏)</b>'
        + '<div style="margin-top:6px;">'
        + (liveMilestones.length
            ? liveMilestones.map((m) => {
                const done = !!cheered[m.id];
                return '<div class="cheer-row"><div><b>' + m.name + '</b><div class="muted" style="font-size:0.67rem;">' + m.text + '</div></div>'
                  + '<button class="btn-cheer btn-live-cheer" data-mid="' + m.id + '" data-pid="' + m.pId + '" data-role="' + m.role + '" data-pname="' + m.name + '" type="button"' + (done ? ' disabled' : '') + '>' + (done ? 'Cheered ✓' : '👏 Cheer') + '</button></div>';
              }).join("")
            : '<div class="muted" style="font-size:0.71rem;">Jaise hi koi player 50, 100, 5-fer ya career milestone ke kareeb aayega, yahan dikhega aur aap use Cheer 👏 kar sakenge!</div>')
        + '</div></div>';

      return { title: "Match Record Book (" + fmt + ")", body: cheerSectionHtml + html };
    }

    if (activePanel === "scout") {
      const curI = session.innings[session.currentInningsIdx];
      const striker = curI ? (curI.batters[curI.striker] || curI.batters[0]) : null;
      const bowler = curI ? (curI.bowlers[curI.activeBowlerIdx] || curI.bowlers[0]) : null;
      const tip = HQ.MatchEngine.getLiveMatchupTip ? HQ.MatchEngine.getLiveMatchupTip(striker, bowler) : "";

      const renderScoutPlayer = (p, isHighlight) => {
        const rep = HQ.MatchEngine.getPlayerScoutReport ? HQ.MatchEngine.getPlayerScoutReport(p) : { strengths: [], weaknesses: [] };
        return '<div class="scout-card' + (isHighlight ? ' highlight' : '') + '">'
          + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;"><b>' + (p.name || p.fullName) + '</b><span class="muted" style="font-size:0.65rem;">' + (p.battingHand || "RHB") + (p.bowlingStyle && p.bowlingStyle !== "None (Non-Bowler)" ? (' · ' + p.bowlingStyle) : '') + '</span></div>'
          + '<div><span class="muted" style="font-size:0.64rem;font-weight:700;">Takat: </span>' + rep.strengths.map((s) => '<span class="scout-tag-str">' + s + '</span>').join("") + '</div>'
          + '<div style="margin-top:2px;"><span class="muted" style="font-size:0.64rem;font-weight:700;">Kamzori: </span>' + rep.weaknesses.map((w) => '<span class="scout-tag-wk">' + w + '</span>').join("") + '</div>'
          + '</div>';
      };

      const activeDuel = (striker && bowler)
        ? '<div class="mc-rec-card" style="margin-bottom:8px;border-color:#eab308;"><b class="gold">Live Matchup Tip</b><div style="font-size:0.73rem;margin-top:3px;color:#fef08a;">' + tip + '</div></div>'
          + renderScoutPlayer(striker, true) + renderScoutPlayer(bowler, true)
        : '';

      const batListHtml = curI ? curI.batters.map((b) => renderScoutPlayer(b, false)).join("") : "";
      const bowlListHtml = curI ? curI.bowlers.map((bw) => renderScoutPlayer(bw, false)).join("") : "";

      const scoutHtml = activeDuel
        + '<div class="gold" style="font-size:0.76rem;font-weight:800;margin:8px 0 5px;">' + (curI ? curI.team : 'Batting') + ' — Batting Lineup</div>' + batListHtml
        + '<div class="blue" style="font-size:0.76rem;font-weight:800;margin:8px 0 5px;">' + (curI ? curI.bowlTeam : 'Bowling') + ' — Bowling Attack</div>' + bowlListHtml;
      return { title: "Scout Report (Takat & Kamzori)", body: scoutHtml };
    }
    return null;
  }

  // ==================== OVER-BY-OVER BOWLING PLANNER OVERLAY ====================
  function validateBowlingPlan(session, inn) {
    const cap = HQ.MatchEngine.getBowlerOverCap(session);
    const counts = {};
    inn.bowlers.forEach((b) => { counts[b.id] = Math.floor(b.balls / 6); });
    const startOver = Math.floor(inn.balls / 6) + 1;
    const endOver = session.format === "TEST" ? Math.min(450, startOver + 29) : inn.maxOvers;
    const warnings = [];
    let prevId = (inn.lastOverBowlerIdx >= 0 && inn.bowlers[inn.lastOverBowlerIdx]) ? inn.bowlers[inn.lastOverBowlerIdx].id : null;

    for (let ov = startOver; ov <= endOver; ov++) {
      const bid = inn.overPlan[String(ov)];
      if (!bid) continue;
      if (ov === startOver && inn.balls % 6 !== 0) { prevId = bid; continue; }
      if (bid === prevId) warnings.push("Over " + ov + ": Consecutive over not allowed!");
      counts[bid] = (counts[bid] || 0) + 1;
      if (counts[bid] > cap) {
        const found = inn.bowlers.find((b) => b.id === bid);
        warnings.push((found ? found.name : bid) + " max " + cap + " ov limit cross!");
      }
      prevId = bid;
    }
    return { cap, warnings, startOver, endOver };
  }

  function buildPlannerModalHTML(session, inn, activeBowler) {
    const info = validateBowlingPlan(session, inn);
    const cells = [];
    for (let ov = info.startOver; ov <= info.endOver; ov++) {
      const locked = (ov === info.startOver && inn.balls % 6 !== 0);
      const assignedId = inn.overPlan[String(ov)] || (locked ? activeBowler.id : "");
      const opts = inn.bowlers.map((b) => {
        const sel = assignedId === b.id ? " selected" : "";
        return "<option value=\"" + b.id + "\"" + sel + ">" + b.name + " (" + Math.floor(b.balls / 6) + "/" + info.cap + ")</option>";
      }).join("");
      cells.push(
        "<div class=\"planner-over-cell\"><label>Over " + ov + (locked ? " (Live)" : "") + "</label>"
        + "<select class=\"planner-sel\" data-over=\"" + ov + "\"" + (locked ? " disabled" : "") + ">"
        + "<option value=\"\">Auto</option>" + opts + "</select></div>"
      );
    }
    const statusBanner = info.warnings.length
      ? "<div class=\"planner-warn\">" + info.warnings.slice(0, 3).join(" · ") + "</div>"
      : "<div class=\"planner-ok\">Plan ready! Run Plan dabate hi aapke bowlers ke hisaab se innings auto-sim ho jayegi.</div>";

    return "<div class=\"lc-overlay-modal\">"
      + "<div class=\"lc-overlay-card\">"
      + "<div class=\"mc-panel-head\"><span>Over-by-Over Bowling Planner (Overs " + info.startOver + "–" + info.endOver + (session.format === "TEST" ? " · No Bowler Cap" : (" · Max " + info.cap + " ov/bowler")) + ")</span>"
      + "<button class=\"btn btn-sm\" id=\"btnClosePlannerModal\" type=\"button\">Close</button></div>"
      + statusBanner
      + "<div class=\"planner-grid\" style=\"max-height:52vh;\">" + cells.join("") + "</div>"
      + "<div style=\"display:flex;gap:8px;justify-content:flex-end;margin-top:10px;flex-wrap:wrap;\">"
      + "<button class=\"btn btn-sm\" id=\"btnAutoFillPlan\" type=\"button\">Auto-Fill Smart Plan</button>"
      + "<button class=\"btn btn-gold btn-sm\" id=\"btnRunBowlingPlan\" type=\"button\">Run Plan (Auto-Sim)</button>"
      + "</div></div></div>";
  }

  // ==================== POST-TOSS PLAYING XI vs BENCH/RESERVES SELECTOR ====================
  function autoPickBestXI(pool) {
    const scored = [...pool];
    const isWK = (p) => (p.role || "").toLowerCase().includes("keep") || (p.role || "").toLowerCase().includes("wk");
    const isAll = (p) => (p.role || "").toLowerCase().includes("all");
    const isBowl = (p) => ((p.role || "").toLowerCase().includes("bowl") && !isAll(p));
    const isBat = (p) => !isWK(p) && !isAll(p) && !isBowl(p);

    const chosen = [];
    const take = (arr, n) => {
      arr.forEach((p) => {
        if (chosen.length < 11 && n > 0 && !chosen.includes(p)) { chosen.push(p); n--; }
      });
    };

    const wks = scored.filter(isWK).sort((a, b) => (b.batSkill || 0) - (a.batSkill || 0));
    const bats = scored.filter(isBat).sort((a, b) => (b.batSkill || 0) - (a.batSkill || 0));
    const alls = scored.filter(isAll).sort((a, b) => ((b.batSkill || 0) + (b.bowlSkill || 0)) - ((a.batSkill || 0) + (a.bowlSkill || 0)));
    const bowls = scored.filter(isBowl).sort((a, b) => (b.bowlSkill || 0) - (a.bowlSkill || 0));

    take(bats, 4);
    take(wks, 1);
    take(alls, 2);
    take(bowls, 4);
    // Fill any leftover spots up to 11
    scored
      .sort((a, b) => Math.max(b.batSkill || 0, b.bowlSkill || 0) - Math.max(a.batSkill || 0, a.bowlSkill || 0))
      .forEach((p) => { if (chosen.length < 11 && !chosen.includes(p)) chosen.push(p); });

    // Order cleanly: Batters -> WK -> All-Rounders -> Bowlers
    chosen.sort((a, b) => {
      const rank = (p) => isBat(p) ? 1 : isWK(p) ? 2 : isAll(p) ? 3 : 4;
      return rank(a) - rank(b) || (b.batSkill || 0) - (a.batSkill || 0);
    });
    return chosen.map((p) => p.id);
  }

  function renderSelectXIScreen({ overlay, container, session, appState, DB, onStateChanged, onMatchFinished, onStreakEvent, showToast }) {
    const fmt = (session.format === "TEST" || session.format === "ODI" || session.format === "T20I") ? session.format : "ODI";
    const activeUC = session.userCode || (appState && appState.controlledCountry) || "ABR";
    const rawPool = (session.aclContext || session.domesticContext)
      ? (session.squadA || [])
      : ((appState.playersByCountry && appState.playersByCountry[activeUC] && appState.playersByCountry[activeUC].length) ? appState.playersByCountry[activeUC] : (session.squadA || []));
    const pool = [...rawPool].sort((a, b) => {
      const oa = (a.orderByFormat && typeof a.orderByFormat[fmt] === "number") ? a.orderByFormat[fmt] : 999;
      const ob = (b.orderByFormat && typeof b.orderByFormat[fmt] === "number") ? b.orderByFormat[fmt] : 999;
      if (oa !== ob) return oa - ob;
      return HQ.MatchEngine.batRoleRank(a) - HQ.MatchEngine.batRoleRank(b) || (b.batSkill || 0) - (a.batSkill || 0);
    });
    if (xiDraftSessionId !== session.id) {
      xiDraftSessionId = session.id;
      const preset = (session.aclContext || session.domesticContext)
        ? pool.slice(0, 11).map((p) => p.id)
        : pool.filter((p) => p.xiByFormat ? p.xiByFormat[fmt] : p.inXI).slice(0, 11).map((p) => p.id);
      xiDraftIds = preset.length ? preset : HQ.MatchEngine.sortBattingOrder(pool).slice(0, 11).map((p) => p.id);
    }
    // Keep only valid IDs present in pool
    xiDraftIds = xiDraftIds.filter((id) => pool.some((p) => p.id === id));

    const xiPlayers = xiDraftIds.map((id) => pool.find((p) => p.id === id)).filter(Boolean);
    const benchPlayers = pool.filter((p) => !xiDraftIds.includes(p.id));
    const targetCount = Math.min(11, pool.length);

    const wkCnt = xiPlayers.filter((p) => (p.role || "").toLowerCase().includes("keep")).length;
    const bowlCnt = xiPlayers.filter((p) => p.bowlingStyle && p.bowlingStyle !== "None (Non-Bowler)").length;
    const batCnt = xiPlayers.length - bowlCnt;

    const xiRowsHtml = xiPlayers.length
      ? xiPlayers.map((p, idx) => {
          return "<div class=\"xi-row\">"
            + "<span class=\"xi-ord\">" + (idx + 1) + "</span>"
            + "<div class=\"xi-info\"><b>" + p.fullName + "</b>"
            + "<div class=\"muted\" style=\"font-size:0.64rem;\">" + p.role + " · " + (p.battingHand || "RHB") + " · " + (p.bowlingStyle || "Non-Bowler") + " · BAT " + p.batSkill + " / BWL " + p.bowlSkill + "</div></div>"
            + "<div class=\"xi-btns\">"
            + "<button class=\"lc-mini-btn xi-up\" data-idx=\"" + idx + "\" type=\"button\" title=\"Move Up\"" + (idx === 0 ? " disabled" : "") + ">▲</button>"
            + "<button class=\"lc-mini-btn xi-dn\" data-idx=\"" + idx + "\" type=\"button\" title=\"Move Down\"" + (idx === xiPlayers.length - 1 ? " disabled" : "") + ">▼</button>"
            + "<button class=\"lc-mini-btn danger xi-rem\" data-id=\"" + p.id + "\" type=\"button\" title=\"Send to Bench\">Bench</button>"
            + "</div></div>";
        }).join("")
      : "<div class=\"muted\" style=\"padding:12px;text-align:center;\">Right side Bench se 11 players select karein ya Auto Best XI dabayein.</div>";

    const benchRowsHtml = benchPlayers.length
      ? benchPlayers.map((p) => {
          const full = xiPlayers.length >= 11;
          return "<div class=\"xi-row bench\">"
            + "<div class=\"xi-info\"><b>" + p.fullName + "</b> <span class=\"muted\" style=\"font-size:0.64rem;\">" + (p.jerseyNumber ? ("#" + p.jerseyNumber) : "") + "</span>"
            + "<div class=\"muted\" style=\"font-size:0.64rem;\">" + p.role + " · " + (p.battingHand || "RHB") + " · " + (p.bowlingStyle || "Non-Bowler") + " · BAT " + p.batSkill + " / BWL " + p.bowlSkill + "</div></div>"
            + "<button class=\"lc-mini-btn on xi-add\" data-id=\"" + p.id + "\" type=\"button\"" + (full ? " disabled" : "") + ">+ Pick XI</button>"
            + "</div>";
        }).join("")
      : "<div class=\"muted\" style=\"padding:12px;text-align:center;\">Saare available players Playing XI me selected hain.</div>";

    const canConfirm = xiPlayers.length === targetCount;

    overlay.innerHTML = "<div class=\"lc-topbar\">"
      + "<div class=\"lc-tb-left\"><span class=\"fmt-pill-tag " + session.format + "\">" + session.format + "</span>"
      + "<span class=\"lc-score-pill\"><b>" + session.toss + "</b></span>"
      + "<span class=\"muted\" style=\"font-size:0.68rem;\">" + session.stadium.name + " (Bat " + session.stadium.pitch.batting + " · Pace " + session.stadium.pitch.pace + " · Spin " + session.stadium.pitch.spin + ")</span></div>"
      + "<div class=\"lc-tb-right\">"
      + "<button class=\"lc-mini-btn " + (forceRotateLandscape ? "on" : "") + "\" id=\"btnArenaRotate\" type=\"button\">Rotate</button>"
      + "<button class=\"lc-mini-btn\" id=\"btnArenaFull\" type=\"button\">Full</button>"
      + "<button class=\"lc-mini-btn danger\" id=\"btnArenaExit\" type=\"button\">Exit</button></div></div>"

      + "<div class=\"xi-select-body\">"
      + "<div class=\"xi-pane\">"
      + "<div class=\"xi-pane-head\"><b class=\"gold\">PLAYING XI — BATTING ORDER (" + xiPlayers.length + "/11)</b>"
      + "<span class=\"muted\" style=\"font-size:0.68rem;\">WK: " + wkCnt + " · Bowl Options: " + bowlCnt + " · Pure Bat: " + batCnt + "</span></div>"
      + "<div class=\"xi-scroll\">" + xiRowsHtml + "</div></div>"

      + "<div class=\"xi-pane\">"
      + "<div class=\"xi-pane-head\"><b class=\"blue\">BENCH &amp; IMPACT SUBS (" + benchPlayers.length + " Players · Top 5 = Impact Subs)</b>"
      + "<span class=\"muted\" style=\"font-size:0.68rem;\">Pitch &amp; Toss ke hisaab se swap karein</span></div>"
      + "<div class=\"xi-scroll\">" + benchRowsHtml + "</div></div></div>"

      + "<div class=\"xi-footer\">"
      + "<div style=\"display:flex;gap:6px;flex-wrap:wrap;\">"
      + "<button class=\"btn btn-sm\" id=\"btnXIAutoBest\" type=\"button\">Auto Best XI</button>"
      + "<button class=\"btn btn-danger btn-sm\" id=\"btnXIClear\" type=\"button\">Clear All</button></div>"
      + "<div style=\"display:flex;align-items:center;gap:8px;\">"
      + "<span class=\"" + (canConfirm ? "green" : "gold") + "\" style=\"font-size:0.74rem;font-weight:700;\">"
      + (canConfirm ? "Best XI Ready! Baki Bench/Reserves par rahenge." : ("Abhi " + (targetCount - xiPlayers.length) + " aur player select karein"))
      + "</span>"
      + "<button class=\"btn btn-gold\" id=\"btnXIConfirmStart\" type=\"button\"" + (canConfirm ? "" : " disabled") + ">Confirm XI &amp; Start Match</button>"
      + "</div></div>";

    const rerender = () => renderMatchCentre({ container, session, appState, DB, onStateChanged, onMatchFinished, onStreakEvent, showToast });

    document.getElementById("btnArenaExit").onclick = () => { closeArenaOverlay(); rerender(); };
    document.getElementById("btnArenaFull").onclick = () => requestLandscapeFullscreen();
    document.getElementById("btnArenaRotate").onclick = () => { forceRotateLandscape = !forceRotateLandscape; overlay.classList.toggle("force-rotate", forceRotateLandscape); };

    overlay.querySelectorAll(".xi-add").forEach((b) => {
      b.onclick = () => {
        if (xiDraftIds.length < 11 && !xiDraftIds.includes(b.dataset.id)) {
          xiDraftIds.push(b.dataset.id);
          rerender();
        }
      };
    });
    overlay.querySelectorAll(".xi-rem").forEach((b) => {
      b.onclick = () => {
        xiDraftIds = xiDraftIds.filter((id) => id !== b.dataset.id);
        rerender();
      };
    });
    overlay.querySelectorAll(".xi-up").forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.idx);
        if (i > 0) {
          const tmp = xiDraftIds[i - 1];
          xiDraftIds[i - 1] = xiDraftIds[i];
          xiDraftIds[i] = tmp;
          rerender();
        }
      };
    });
    overlay.querySelectorAll(".xi-dn").forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.idx);
        if (i < xiDraftIds.length - 1) {
          const tmp = xiDraftIds[i + 1];
          xiDraftIds[i + 1] = xiDraftIds[i];
          xiDraftIds[i] = tmp;
          rerender();
        }
      };
    });
    document.getElementById("btnXIAutoBest").onclick = () => {
      const picked = autoPickBestXI(pool).map((id) => pool.find((p) => p.id === id)).filter(Boolean);
      xiDraftIds = HQ.MatchEngine.sortBattingOrder(picked).map((p) => p.id);
      showToast("Balanced Best XI sorted in proper batting order!");
      rerender();
    };
    document.getElementById("btnXIClear").onclick = () => {
      xiDraftIds = [];
      rerender();
    };
    document.getElementById("btnXIConfirmStart").onclick = () => {
      const chosenXI = xiDraftIds.map((id) => pool.find((p) => p.id === id)).filter(Boolean);
      const bench = pool.filter((p) => !xiDraftIds.includes(p.id));
      // Also persist user's chosen XI flags for this format so next match remembers it!
      if (!session.aclContext && !session.domesticContext && (fmt === "TEST" || fmt === "ODI" || fmt === "T20I")) {
        const abrList = appState.playersByCountry[activeUC] || [];
        let benchOrd = 12;
        abrList.forEach((pl) => {
          if (!pl.xiByFormat) pl.xiByFormat = { TEST: !!pl.inXI, ODI: !!pl.inXI, T20I: !!pl.inXI };
          if (!pl.orderByFormat) pl.orderByFormat = { TEST: 99, ODI: 99, T20I: 99 };
          const xiIdx = xiDraftIds.indexOf(pl.id);
          pl.xiByFormat[fmt] = xiIdx !== -1;
          pl.orderByFormat[fmt] = xiIdx !== -1 ? (xiIdx + 1) : (benchOrd++);
        });
      }
      HQ.MatchEngine.confirmPlayingXIAndStart(session, chosenXI, bench);
      onStateChanged(false);
      showToast("Playing XI Locked (" + chosenXI.length + ") · Bench (" + bench.length + ")! Match Begins!");
      rerender();
    };
  }

  function getArenaOverlayEl() {
    let el = document.getElementById("landscapeArenaOverlay");
    if (!el) {
      el = document.createElement("div");
      el.id = "landscapeArenaOverlay";
      el.className = "lc-arena-overlay";
      document.body.appendChild(el);
    }
    return el;
  }

  function closeArenaOverlay() {
    arenaOpen = false;
    stopAutoSimLoop();
    stopTimingLoop();
    if (animFrameId) { cancelAnimationFrame(animFrameId); animFrameId = null; }
    document.body.classList.remove("match-arena-open");
    const el = document.getElementById("landscapeArenaOverlay");
    if (el) el.classList.remove("open", "force-rotate");
    exitLandscapeFullscreen();
  }

  // ==================== MAIN MATCH CENTRE RENDERER ====================
  async function renderMatchCentre({ container, session, appState, DB, onStateChanged, onMatchFinished, onStreakEvent, showToast }) {
    if (!container) return;

    if (!session) {
      closeArenaOverlay();
      container.innerHTML = "<div class=\"muted\" style=\"text-align:center;padding:16px;line-height:1.6;\">"
        + "Upar se <b>Format (5-Day TEST / ODI / T20I)</b>, <b>Opponent</b> aur <b>Host Stadium</b> select karke <b>Start Live International Match</b> dabayein.<br/>"
        + "Toss ke baad apni <b>Best Playing XI &amp; Bench/Reserves</b> select karein aur Full-Screen Landscape Arena me khele!</div>";
      return;
    }

    const liveSt = (appState && Array.isArray(appState.stadiums) && session.stadium)
      ? (appState.stadiums.find((s) => s.id === session.stadium.id) || session.stadium)
      : session.stadium;
    if (liveSt) {
      currentGroundVenue = { name: liveSt.name || "ABRISTAN CRICKET GROUND", city: liveSt.city || "SAMAYUN CITY" };
    }
    const firstInn = session.innings[0];
    const secondInn = session.innings[1];
    const curInn = session.innings[session.currentInningsIdx];
    const isFinished = session.status === "FINISHED";
    const isTest = session.format === "TEST";
    const tm = isTest ? session.testMeta : null;

    const statusLabel = isFinished ? session.summary
      : session.status === "TOSS_DECISION" ? "Toss Ready"
      : session.status === "SELECT_XI" ? "Select Playing XI & Bench"
      : session.status === "FOLLOW_ON_DECISION" ? "Follow-On Decision Pending"
      : (isTest && tm ? ("LIVE · Day " + tm.day + " · Session " + tm.session + " (" + HQ.MatchEngine.fmtOvers(tm.totalMatchBalls) + "/450 ov)") : "LIVE MATCH IN PROGRESS");

    if (!arenaOpen || isFinished) {
    const fA = HQ.Flags ? HQ.Flags.getFlagUrl(firstInn ? firstInn.teamCode : session.teamA.code) : "";
    const fB = HQ.Flags ? HQ.Flags.getFlagUrl(secondInn ? secondInn.teamCode : (firstInn && firstInn.teamCode === session.teamA.code ? session.teamB.code : session.teamA.code)) : "";
    container.innerHTML = (isFinished && HQ.BroadcastUI
      ? (HQ.BroadcastUI.buildMatchSummaryHTML(session) + "<div style=\"display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px;\"><button class=\"btn btn-gold\" id=\"btnOpenLandscapeArena\" type=\"button\">View Full Broadcast Scorecards</button></div>")
      : ("<div class=\"scoreboard\" style=\"margin:0;\">"
        + "<div class=\"sb-top\"><span><b>" + session.format + "</b> · " + session.stadium.name + ", " + session.stadium.city + "</span>"
        + "<span class=\"gold\"><b>" + statusLabel + "</b></span></div>"
        + "<div class=\"sb-teams\">"
        + "<div><img class=\"flag-circle\" src=\"" + fA + "\" style=\"width:24px;height:24px;vertical-align:middle;margin-right:5px;\" /><b>" + (firstInn ? firstInn.team : session.teamA.name) + "</b><div class=\"sb-score\">" + (firstInn ? (firstInn.runs + "/" + firstInn.wickets + (firstInn.declared ? "d" : "")) : "-") + "</div><div class=\"sb-meta\">" + (firstInn ? (firstInn.oversText + " ov") : "") + "</div></div>"
        + "<div class=\"muted\"><b>VS</b></div>"
        + "<div><img class=\"flag-circle\" src=\"" + fB + "\" style=\"width:24px;height:24px;vertical-align:middle;margin-right:5px;\" /><b>" + (secondInn ? secondInn.team : (firstInn && firstInn.teamCode === session.teamA.code ? session.teamB.name : session.teamA.name)) + "</b><div class=\"sb-score\">" + (secondInn ? (secondInn.runs + "/" + secondInn.wickets + (secondInn.declared ? "d" : "")) : "-") + "</div><div class=\"sb-meta\">" + (secondInn ? (secondInn.oversText + " ov") : "") + "</div></div></div>"
        + "<div style=\"display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px;\">"
        + "<button class=\"btn btn-gold\" id=\"btnOpenLandscapeArena\" type=\"button\">Open Full-Screen Landscape Match Arena</button>"
        + "</div></div>"));

    const btnOpenLA = document.getElementById("btnOpenLandscapeArena");
    if (btnOpenLA) btnOpenLA.onclick = () => {
      arenaOpen = true;
      requestLandscapeFullscreen();
      renderMatchCentre({ container, session, appState, DB, onStateChanged, onMatchFinished, onStreakEvent, showToast });
    };
    }

    if (!arenaOpen) { stopTimingLoop(); return; }

    document.body.classList.add("match-arena-open");
    const overlay = getArenaOverlayEl();
    const wasOpen = overlay.classList.contains("open");
    if (!wasOpen) {
      overlay.classList.add("open");
      syncArenaViewportVars();
    }
    overlay.classList.toggle("force-rotate", forceRotateLandscape);

    const rerender = () => renderMatchCentre({ container, session, appState, DB, onStateChanged, onMatchFinished, onStreakEvent, showToast });

    // 0. TV BROADCAST MATCH START INTRO SCREEN (Flags + VS + Green Stadium Ribbon!)
    if (session.status === "INTRO" && HQ.BroadcastUI) {
      stopTimingLoop();
      overlay.innerHTML = HQ.BroadcastUI.buildIntroScreenHTML(session);
      document.getElementById("btnIntroProceed").onclick = () => {
        HQ.MatchEngine.proceedFromIntro(session);
        onStateChanged(true);
        rerender();
      };
      document.getElementById("btnIntroExit").onclick = () => { closeArenaOverlay(); rerender(); };
      return;
    }

    // 1. TOSS DECISION SCREEN
    if (session.status === "TOSS_DECISION") {
      stopTimingLoop();
      overlay.innerHTML = "<div class=\"lc-topbar\">"
        + "<div class=\"lc-tb-left\"><span class=\"fmt-pill-tag " + session.format + "\">" + session.format + "</span> <b>" + session.teamA.code + " vs " + session.teamB.code + "</b> · <span class=\"muted\">" + session.stadium.name + "</span></div>"
        + "<div class=\"lc-tb-right\">"
        + "<button class=\"lc-mini-btn\" id=\"btnArenaRotate\" type=\"button\">Rotate</button>"
        + "<button class=\"lc-mini-btn\" id=\"btnArenaFull\" type=\"button\">Full</button>"
        + "<button class=\"lc-mini-btn danger\" id=\"btnArenaExit\" type=\"button\">Exit</button></div></div>"
        + "<div class=\"lc-toss-center\"><div class=\"lc-toss-card\">"
        + "<div class=\"gold\" style=\"font-size:0.82rem;font-weight:800;letter-spacing:0.6px;\">OFFICIAL COIN TOSS</div>"
        + "<h2 style=\"margin:6px 0;\">" + session.tossWinnerName + " Won The Toss!</h2>"
        + "<div class=\"muted\" style=\"font-size:0.78rem;margin-bottom:14px;\">"
        + session.stadium.name + ", " + session.stadium.city + "<br/>"
        + "Pitch: Bat " + session.stadium.pitch.batting + "/10 · Pace " + session.stadium.pitch.pace + "/10 · Spin " + session.stadium.pitch.spin + "/10 · Dew " + session.stadium.pitch.dew + "/10<br/>"
        + "<span class=\"gold\">Agle step me aap apni Best Playing XI &amp; Bench choose karenge!</span></div>"
        + "<div style=\"display:flex;gap:12px;justify-content:center;\">"
        + "<button class=\"btn btn-gold\" id=\"btnTossBat\" type=\"button\" style=\"min-width:120px;\">Bat First</button>"
        + "<button class=\"btn btn-primary\" id=\"btnTossBowl\" type=\"button\" style=\"min-width:120px;\">Bowl First</button>"
        + "</div></div></div>";

      document.getElementById("btnArenaExit").onclick = () => { closeArenaOverlay(); rerender(); };
      document.getElementById("btnArenaFull").onclick = () => requestLandscapeFullscreen();
      document.getElementById("btnArenaRotate").onclick = () => { forceRotateLandscape = !forceRotateLandscape; overlay.classList.toggle("force-rotate", forceRotateLandscape); };
      document.getElementById("btnTossBat").onclick = () => { HQ.MatchEngine.setTossDecision(session, "Bat", false); onStateChanged(false); rerender(); };
      document.getElementById("btnTossBowl").onclick = () => { HQ.MatchEngine.setTossDecision(session, "Bowl", false); onStateChanged(false); rerender(); };
      return;
    }

    // 2. POST-TOSS PLAYING XI vs BENCH/RESERVES SCREEN
    if (session.status === "SELECT_XI") {
      stopTimingLoop();
      renderSelectXIScreen({ overlay, container, session, appState, DB, onStateChanged, onMatchFinished, onStreakEvent, showToast });
      return;
    }

    // 3. ICC FOLLOW-ON DECISION SCREEN (Test Match 200+ Run Lead)
    if (session.status === "FOLLOW_ON_DECISION") {
      stopTimingLoop();
      const lead = session.innings[0].runs - session.innings[1].runs;
      const remOv = tm ? Math.floor((tm.maxMatchBalls - tm.totalMatchBalls) / 6) : 0;
      overlay.innerHTML = "<div class=\"lc-topbar\">"
        + "<div class=\"lc-tb-left\"><span class=\"fmt-pill-tag TEST\">TEST</span> <b>Day " + tm.day + " · Session " + tm.session + "</b> · <span class=\"gold\">Follow-On Decision</span></div>"
        + "<div class=\"lc-tb-right\"><button class=\"lc-mini-btn danger\" id=\"btnArenaExit\" type=\"button\">Exit</button></div></div>"
        + "<div class=\"lc-toss-center\"><div class=\"lc-toss-card\">"
        + "<div class=\"gold\" style=\"font-size:0.84rem;font-weight:800;\">ICC TEST FOLLOW-ON RULE (200+ RUN LEAD)</div>"
        + "<h2 style=\"margin:8px 0;\">" + session.innings[0].team + " Lead by " + lead + " Runs!</h2>"
        + "<div class=\"muted\" style=\"font-size:0.78rem;margin-bottom:14px;line-height:1.5;\">"
        + session.innings[0].team + ": <b>" + session.innings[0].runs + "/" + session.innings[0].wickets + (session.innings[0].declared ? "d" : "") + "</b> · "
        + session.innings[1].team + ": <b>" + session.innings[1].runs + "/" + session.innings[1].wickets + "</b><br/>"
        + "Remaining Match Overs: <b class=\"gold\">" + remOv + " overs</b> (Day " + tm.day + "/5)<br/>"
        + "Kya aap opponent ko dobara batting karwana chahte hain (Follow-On) ya khud bat karke lead badhana chahte hain?</div>"
        + "<div style=\"display:flex;gap:12px;justify-content:center;flex-wrap:wrap;\">"
        + "<button class=\"btn btn-gold\" id=\"btnEnforceFO\" type=\"button\">Enforce Follow-On (Bowl Again)</button>"
        + "<button class=\"btn btn-primary\" id=\"btnBatAgainFO\" type=\"button\">Bat Again (Innings 3)</button>"
        + "</div></div></div>";

      document.getElementById("btnArenaExit").onclick = () => { closeArenaOverlay(); rerender(); };
      document.getElementById("btnEnforceFO").onclick = () => {
        HQ.MatchEngine.chooseFollowOn(session, true);
        onStateChanged(false);
        showToast("Follow-On Enforced! Opponent bats again.");
        rerender();
      };
      document.getElementById("btnBatAgainFO").onclick = () => {
        HQ.MatchEngine.chooseFollowOn(session, false);
        onStateChanged(false);
        showToast("ABRISTAN batting again in Innings 3!");
        rerender();
      };
      return;
    }

    // 4. LIVE OR FINISHED 3-COLUMN LANDSCAPE BROADCAST ARENA
    const inn = curInn;
    const userSideCode = session.userCode || (session.aclContext ? session.aclContext.userTeamId : (session.domesticContext ? session.domesticContext.userTeamId : "ABR"));
    const isUserBatting = !isFinished && inn.teamCode === userSideCode;
    const isUserBowling = !isFinished && inn.bowlTeamCode === userSideCode;

    const striker = inn.batters[inn.striker] || inn.batters[0];
    const nonStriker = inn.batters[inn.nonStriker] || inn.batters[1];
    const activeBowler = inn.bowlers[inn.activeBowlerIdx] || inn.bowlers[0];

    const strikerPhoto = HQ.Flags ? HQ.Flags.getFlagUrl(inn.teamCode) : "";
    const aclCaps = (session.aclContext && HQ.ACLModule && appState && appState.acl) ? HQ.ACLModule.getSeasonCapHolders(appState.acl) : { orange: null, purple: null };
    const strikerCapTag = (aclCaps.orange && aclCaps.orange.name === striker.name) ? ' <span class="acl-cap-mini orange">🧢</span>' : "";
    const bowlerCapTag = (aclCaps.purple && aclCaps.purple.name === (inn.bowlers[inn.activeBowlerIdx] || inn.bowlers[0]).name) ? ' <span class="acl-cap-mini purple">🟣</span>' : "";
    const bowlerPhoto  = HQ.Flags ? HQ.Flags.getFlagUrl(inn.bowlTeamCode) : "";

    const crr = inn.balls > 0 ? (inn.runs / (inn.balls / 6)).toFixed(2) : "0.00";
    let statusBadgeHtml = "";
    let testLeadBannerHtml = "";
    if (isTest && tm) {
      const sessLabel = tm.session === 1 ? "S1 (Pre-Lunch)" : tm.session === 2 ? "S2 (Pre-Tea)" : "S3 (Final)";
      const tMeta = HQ.MatchEngine.getTestStatusMeta(session);
      const badgeCls = tMeta && tMeta.kind === "lead" ? "lead" : (tMeta && tMeta.kind === "trail" ? "trail" : (tMeta && tMeta.kind === "target" ? "target" : ""));
      statusBadgeHtml = "<span class=\"lc-test-pill\"><b>Day " + tm.day + "/5</b> · " + sessLabel + " · Day " + HQ.MatchEngine.fmtOvers(tm.dayBalls) + "/90 · Total " + HQ.MatchEngine.fmtOvers(tm.totalMatchBalls) + "/450</span>"
        + (tMeta ? ("<span class=\"lc-lead-pill " + badgeCls + "\"><b>" + tMeta.badge + "</b></span>") : "");
      if (tMeta && !isFinished) {
        testLeadBannerHtml = "<div class=\"lc-test-strip " + badgeCls + "\"><b>" + tMeta.badge + "</b> · " + tMeta.text + "</div>";
      }
    } else if (!isFinished && inn.target !== null) {
      const needRuns = Math.max(0, inn.target - inn.runs);
      const remBalls = Math.max(0, inn.maxBalls - inn.balls);
      const rrr = remBalls > 0 ? (needRuns / (remBalls / 6)).toFixed(2) : "0.00";
      statusBadgeHtml = "<span class=\"lc-chase-pill\">Target <b>" + inn.target + "</b> · Need <b>" + needRuns + "</b> (" + remBalls + "b) · RRR <b>" + rrr + "</b></span>";
    }

    const last6 = inn.lastBalls.slice(-6);
    const last6Html = last6.length
      ? last6.map((b) => "<span class=\"ball-chip sm " + b.kind + "\">" + b.label + "</span>").join("")
      : "<span class=\"muted\" style=\"font-size:0.65rem;\">Ready</span>";

    // Live Ball-by-Ball Auto-Sim targets + Speeds (0.50x, 0.75x, 1x, 2x, 3x, 4x)
    const simList = isTest
      ? [["1", "1 Over"], ["5", "5 Overs"], ["10", "10 Overs"], ["SESSION", "Session (30ov)"], ["DAY", "Day (90ov)"], ["INNINGS", "Full Innings"], ["MATCH", "Full Match"]]
      : [["1", "1 Over"], ["5", "5 Overs"], ["10", "10 Overs"], ["20", "20 Overs"], ["INNINGS", "Full Innings"], ["MATCH", "Full Match"]];
    if (!simList.some(([k]) => k === selectedSimMode)) selectedSimMode = "1";
    const simOpts = simList.map(([k, lbl]) => "<option value=\"" + k + "\"" + (selectedSimMode === k ? " selected" : "") + ">" + lbl + "</option>").join("");
    const speedOpts = AUTO_SIM_SPEEDS.map((sp) => {
      const lbl = sp === 0.5 ? "0.50x" : sp === 0.75 ? "0.75x" : (sp + "x");
      return "<option value=\"" + sp + "\"" + (autoSimSpeed === sp ? " selected" : "") + ">" + lbl + "</option>";
    }).join("");

    const buildAutoSimWidget = (prefix) => {
      return "<div class=\"lc-autosim-box" + (autoSimRunning ? " running" : "") + "\">"
        + "<div class=\"lc-autosim-row\">"
        + "<select id=\"lc" + prefix + "SimSelect\" title=\"Auto-Sim Target\">" + simOpts + "</select>"
        + "<select id=\"lc" + prefix + "SpeedSelect\" class=\"lc-spd-sel\" title=\"Speed\">" + speedOpts + "</select>"
        + "<button class=\"btn btn-sm " + (autoSimRunning ? "btn-danger" : "btn-green") + "\" id=\"btn" + prefix + "AutoToggle\" type=\"button\" title=\"Live Ball-by-Ball Auto-Sim\">"
        + (autoSimRunning ? "⏸" : "▶") + "</button>"
        + "<button class=\"btn btn-sm\" id=\"btn" + prefix + "SimInstant\" type=\"button\" title=\"Instant Skip\">⚡</button>"
        + "</div></div>";
    };

    // ---- LEFT COLUMN: BATSMAN SIDE (STRATEGY PLAN + AGGRESSION + SHOT + SETTLEDNESS) ----
    const hand = striker.battingHand === "LHB" ? "LHB" : "RHB";
    const shotOpts = HQ.BATTING_SHOT_MAPS[hand].shots.map((s) => {
      const sel = String(selectedShot) === String(s.num) ? " selected" : "";
      return "<option value=\"" + s.num + "\"" + sel + ">#" + s.num + " " + s.name + "</option>";
    }).join("");
    const aggOpts = [["defensive", "Defensive"], ["balanced", "Balanced"], ["attacking", "Attacking"], ["loft", "Loft / Slog"]]
      .map(([k, lbl]) => "<option value=\"" + k + "\"" + (selectedAgg === k ? " selected" : "") + ">" + lbl + "</option>").join("");
    const batPlanOpts = Object.entries(HQ.MatchEngine.BATTING_PLANS || {}).map(([k, p]) => {
      return "<option value=\"" + k + "\"" + (selectedBatPlan === k ? " selected" : "") + ">" + p.label + "</option>";
    }).join("");

    const settledLabel = striker.balls >= 22 ? "SETTLED ✓" : striker.balls >= 9 ? "EYE-IN" : "NEW BAT";
    const settledCls = striker.balls >= 22 ? "green" : striker.balls >= 9 ? "gold" : "red";
    const dotPres = Math.round(Number(inn.dotPressure) || 0);
    const batStreakChip = (striker.streak6s >= 2)
      ? ("<span class=\"lc-streak-pulse\">" + striker.streak6s + "×6s! " + (striker.streak6s === 2 ? "6s HT BALL!" : (striker.streak6s === 5 ? "SUPER-6 BALL!" : "ON FIRE!")) + "</span>")
      : (striker.streak4s >= 2)
      ? ("<span class=\"lc-streak-pulse\">" + striker.streak4s + "×4s! " + (striker.streak4s === 2 ? "4s HT BALL!" : (striker.streak4s === 5 ? "SUPER-6 BALL!" : "ON FIRE!")) + "</span>")
      : "";

    const timingBarHtml = timingModeEnabled
      ? "<div class=\"lc-timing-wrap\">"
        + "<div class=\"lc-timing-track\">"
        + "<div class=\"lc-zone red\"></div><div class=\"lc-zone yellow\"></div><div class=\"lc-zone green\"></div><div class=\"lc-zone yellow\"></div><div class=\"lc-zone red\"></div>"
        + "<div class=\"lc-timing-cursor\" id=\"lcTimingCursor\" style=\"left:0;transform:translate3d(50%,0,0);\"></div></div>"
        + "<div class=\"lc-timing-hint\">" + (lastTimingBadge || "Green par tap = Perfect Timing") + "</div></div>"
      : "";

    const canDeclare = isTest && isUserBatting && session.currentInningsIdx < 3 && inn.balls >= 6;
    const batColHtml = "<div class=\"lc-col lc-bat-col " + (isUserBatting ? "active-turn" : "passive-turn") + "\">"
      + "<div class=\"lc-col-head\"><span>BATSMAN</span><span class=\"lc-turn-tag " + (isUserBatting ? "gold" : "") + "\">" + (isUserBatting ? "YOUR TURN" : (isFinished ? "DONE" : "AI BAT")) + "</span></div>"
      + "<div class=\"lc-col-scroll\">"
      + "<div class=\"lc-player-mini compact\">"
      + (strikerPhoto ? "<img class=\"lc-avatar sm\" src=\"" + strikerPhoto + "\" alt=\"\" />" : "<div class=\"lc-avatar-ph\">" + hand + "</div>")
      + "<div class=\"lc-pinfo\"><div class=\"lc-pname\">" + striker.name + "*" + strikerCapTag + " <span class=\"" + settledCls + "\" style=\"font-size:0.55rem;\">[" + settledLabel + "]</span></div>"
      + "<div class=\"lc-pstat\"><b>" + striker.runs + "</b>(" + striker.balls + ") · " + striker.fours + "×4 " + striker.sixes + "×6 · NS " + nonStriker.name.split(" ")[0] + " " + nonStriker.runs + "</div>"
      + "<div class=\"lc-mental-row\"><span>Pship <b>" + ((inn.partnerships && inn.partnerships.length) ? inn.partnerships[inn.partnerships.length - 1].runs : 0) + "</b></span><span>Conf <b>" + (typeof striker.confidence === "number" ? striker.confidence : 70) + "%</b></span><span>Pres <b class=\"" + (dotPres >= 60 ? "red" : "blue") + "\">" + dotPres + "%</b></span></div></div></div>"
      + batStreakChip

      + "<div class=\"lc-dd-grid-2\">"
      + "<div class=\"lc-dd-group\"><label>Bat Plan</label><select id=\"lcBatPlanSelect\"" + (isUserBatting ? "" : " disabled") + ">" + batPlanOpts + "</select></div>"
      + "<div class=\"lc-dd-group\"><label>Aggression</label><select id=\"lcAggSelect\"" + (isUserBatting ? "" : " disabled") + ">" + aggOpts + "</select></div>"
      + "</div>"
      + "<div class=\"lc-dd-group\"><label>Shot (" + hand + " · Ground Tap)</label><select id=\"lcShotSelect\"" + (isUserBatting ? "" : " disabled") + "><option value=\"\">Auto (Best Shot)</option>" + shotOpts + "</select></div>"
      + (!isFinished && isUserBatting ? buildAutoSimWidget("Bat") : "")
      + "</div>"

      + "<div class=\"lc-action-dock\">"
      + (isUserBatting ? timingBarHtml : "")
      + (isUserBatting
          ? "<div style=\"display:flex;gap:4px;\">"
            + "<button class=\"btn btn-gold lc-action-btn\" id=\"btnPlayNextBall\" type=\"button\" style=\"flex:1;\">PLAY BALL</button>"
            + (!session.impactUsedA ? "<button class=\"btn btn-sm\" id=\"btnBatSubQuick\" type=\"button\" title=\"Choose Substitute\">🔄Sub</button>" : "")
            + (canDeclare ? "<button class=\"btn btn-danger btn-sm\" id=\"btnDeclareInnings\" type=\"button\" title=\"Declare Test Innings\">Decl</button>" : "")
            + "</div>"
          : "<div class=\"lc-wait-pill\">" + (isFinished ? "Innings Finished" : "Bowling Turn ->") + "</div>")
      + "</div></div>";

    // ---- RIGHT COLUMN: BOWLER SIDE (BOWLING STRATEGY PLAN + PITCH SYNERGY METER + DROPDOWNS) ----
    const overStart = inn.balls % 6 === 0;
    const cap = HQ.MatchEngine.getBowlerOverCap(session);
    if (!selectedBowlerId || !overStart || !isUserBowling) selectedBowlerId = activeBowler.id;
    const curBowlObj = inn.bowlers.find((b) => b.id === selectedBowlerId) || activeBowler;

    const bowlOpts = inn.bowlers.map((b, bi) => {
      const isGen = HQ.MatchEngine.isGenuineBowler(b);
      const ok = isGen && (!overStart || HQ.MatchEngine.isBowlerEligible(session, inn, bi));
      const sel = b.id === curBowlObj.id ? " selected" : "";
      const dis = ok ? "" : " disabled";
      const ovInfo = isTest ? (HQ.MatchEngine.fmtOvers(b.balls) + " ov") : (HQ.MatchEngine.fmtOvers(b.balls) + "/" + cap);
      return "<option value=\"" + b.id + "\"" + sel + dis + ">" + b.name + " (" + ovInfo + ")</option>";
    }).join("");

    const bowlPlanOpts = Object.entries(HQ.MatchEngine.BOWLING_PLANS || {}).map(([k, p]) => {
      return "<option value=\"" + k + "\"" + (selectedBowlPlan === k ? " selected" : "") + ">" + p.label + "</option>";
    }).join("");

    const varOpts = (curBowlObj.varList || []).map((v) => {
      const sel = String(selectedVarNum) === String(v.num) ? " selected" : "";
      return "<option value=\"" + v.num + "\"" + sel + ">#" + v.num + " " + v.name + "</option>";
    }).join("");

    const lenOpts = [["yorker", "Yorker"], ["full", "Full Length"], ["good", "Good Length"], ["short", "Short / Bouncer"]]
      .map(([k, lbl]) => "<option value=\"" + k + "\"" + (selectedLength === k ? " selected" : "") + ">" + lbl + "</option>").join("");

    const planEval = HQ.MatchEngine.evaluateBowlingPlanSynergy(session, inn, curBowlObj, selectedBowlPlan, selectedLength);
    const synCls = planEval.tier === "LETHAL" ? "lethal" : planEval.tier === "GOOD" ? "good" : "weak";
    const bowlStreakChip = (curBowlObj.streakWkts >= 2)
      ? ("<span class=\"lc-streak-pulse wkt\">" + (curBowlObj.streakWkts === 2 ? "ON HAT-TRICK! (2W)" : (curBowlObj.streakWkts === 5 ? "ON SUPER-6 WICKETS! (5W)" : (curBowlObj.streakWkts + " Wkts in a Row!"))) + "</span>")
      : (curBowlObj.streakMaidens >= 2)
      ? ("<span class=\"lc-streak-pulse\">" + curBowlObj.streakMaidens + " Maidens in a Row!</span>")
      : "";

    const bowlColHtml = "<div class=\"lc-col lc-bowl-col " + (isUserBowling ? "active-turn" : "passive-turn") + "\">"
      + "<div class=\"lc-col-head\"><span>BOWLER</span><span class=\"lc-turn-tag " + (isUserBowling ? "cyan" : "") + "\">" + (isUserBowling ? "YOUR TURN" : (isFinished ? "DONE" : "AI BOWL")) + "</span></div>"
      + "<div class=\"lc-col-scroll\">"
      + "<div class=\"lc-player-mini compact\">"
      + (bowlerPhoto ? "<img class=\"lc-avatar sm\" src=\"" + bowlerPhoto + "\" alt=\"\" />" : "<div class=\"lc-avatar-ph\">BWL</div>")
      + "<div class=\"lc-pinfo\"><div class=\"lc-pname\">" + curBowlObj.name + bowlerCapTag + " <b class=\"gold\">" + curBowlObj.wickets + "/" + curBowlObj.runs + "</b></div>"
      + "<div class=\"lc-pstat muted\">" + HQ.MatchEngine.fmtOvers(curBowlObj.balls) + " ov (" + (curBowlObj.maidens || 0) + "M) · " + curBowlObj.bowlingStyle.replace("Right Arm ", "RA ").replace("Left Arm ", "LA ") + "</div>"
      + "<div class=\"lc-mental-row\"><span>Conf <b>" + (typeof curBowlObj.confidence === "number" ? curBowlObj.confidence : 70) + "%</b></span><span>Form <b>" + (typeof curBowlObj.formScore === "number" ? curBowlObj.formScore : 60) + "%</b></span><b class=\"" + ((curBowlObj.skillBonus || 0) >= 0 ? "green" : "red") + "\">" + ((curBowlObj.skillBonus || 0) >= 0 ? ("+" + (curBowlObj.skillBonus || 0)) : curBowlObj.skillBonus) + "</b></div></div></div>"
      + bowlStreakChip

      + (isUserBowling ? ("<div class=\"lc-synergy-box compact " + synCls + "\" id=\"lcSynBadge\" title=\"" + String(planEval.tip || "").replace(/"/g, "&quot;") + "\"><div class=\"lc-syn-head\"><span>⚡ " + planEval.label + " (" + Math.round(planEval.synergy * 100) + "%)</span><span class=\"lc-syn-info\">ℹ</span></div></div>") : "")
      + "<div class=\"lc-dd-grid-2\">"
      + "<div class=\"lc-dd-group\"><label>Bowl Plan</label><select id=\"lcBowlPlanSelect\"" + (isUserBowling ? "" : " disabled") + ">" + bowlPlanOpts + "</select></div>"
      + "<div class=\"lc-dd-group\"><label>Bowler" + (isUserBowling && overStart ? " ★" : "") + "</label><select id=\"lcBowlerSelect\"" + (isUserBowling && overStart ? "" : " disabled") + ">" + bowlOpts + "</select></div>"
      + "</div>"
      + "<div class=\"lc-dd-grid-2\">"
      + "<div class=\"lc-dd-group\"><label>Variation</label><select id=\"lcVarSelect\"" + (isUserBowling ? "" : " disabled") + "><option value=\"\">Auto Var</option>" + varOpts + "</select></div>"
      + "<div class=\"lc-dd-group\"><label>Length</label><select id=\"lcLenSelect\"" + (isUserBowling ? "" : " disabled") + ">" + lenOpts + "</select></div>"
      + "</div>"
      + (!isFinished && isUserBowling ? buildAutoSimWidget("Bowl") : "")
      + "</div>"

      + "<div class=\"lc-action-dock\">"
      + (isUserBowling ? timingBarHtml : "")
      + (isUserBowling
          ? "<div style=\"display:flex;gap:4px;\">"
            + "<button class=\"btn btn-gold lc-action-btn\" id=\"btnBowlNextBall\" type=\"button\" style=\"flex:1;\">BOWL</button>"
            + (!session.impactUsedA ? "<button class=\"btn btn-sm\" id=\"btnBowlSubQuick\" type=\"button\" title=\"Choose Substitute\">🔄Sub</button>" : "")
            + "<button class=\"btn btn-sm " + (fieldSetupMode ? "btn-green" : "") + "\" id=\"btnToggleFieldSetup\" type=\"button\" title=\"Set Custom Field\">" + (fieldSetupMode ? "Fld:ON" : "Field") + "</button>"
            + "<button class=\"btn btn-primary btn-sm\" id=\"btnOpenPlanner\" type=\"button\" title=\"Over-by-Over Bowling Plan\">Plan</button></div>"
          : "<div class=\"lc-wait-pill\">" + (isFinished ? "Match Finished" : "<- Batting Turn") + "</div>")
      + "</div></div>";

    // ---- CENTER COLUMN: LIVE GROUND + HAT-TRICK/SUPER-6 CELEBRATION + TEST BREAK BANNER ----
    const latestComm = inn.commentary[0] ? inn.commentary[0].text : "Ready! Ground par tap karke shot aim karein ya Play Ball dabayein.";
    const stAlert = session.latestStreakAlert;
    const streakBannerHtml = (!isFinished && stAlert)
      ? ("<div class=\"lc-streak-banner " + (stAlert.tier === "SUPER6" ? "super6" : "hattrick") + "\"><b>" + stAlert.title + "</b> — " + stAlert.playerName + " (" + stAlert.detail + ")</div>")
      : "";
    const freeHitBannerHtml = (!isFinished && inn.isFreeHit)
      ? "<div class=\"lc-freehit-banner\">🔥 <b>FREE HIT!</b> Batter cannot be out (except Run Out) — Swing big!</div>"
      : "";
    const drsPending = !isFinished ? inn.pendingDrs : null;
    const drsLeftCnt = drsPending ? (drsPending.type === "BAT" ? (inn.drsBatLeft || 0) : (inn.drsBowlLeft || 0)) : 0;
    const drsBannerHtml = (drsPending && drsLeftCnt > 0)
      ? "<div class=\"lc-drs-banner\"><span>📺 <b>DRS AVAILABLE:</b> " + (drsPending.type === "BAT" ? (drsPending.batterName + " given " + drsPending.dismissalType) : (drsPending.appealKind + " vs " + drsPending.batterName)) + "</span><button class=\"btn btn-gold btn-sm\" id=\"btnLiveDrsReview\" type=\"button\">📺 Review (" + drsLeftCnt + " left)</button></div>"
      : "";

    const finishBanner = isFinished
      ? "<div class=\"lc-finish-banner\"><b>" + session.summary + "</b> · POTM: <span class=\"gold\">" + session.motm + "</span> <button class=\"lc-mini-btn on\" id=\"btnOpenSummaryCard\" type=\"button\" style=\"margin-left:6px;\">Full Scorecard</button></div>"
      : (freeHitBannerHtml + drsBannerHtml + (streakBannerHtml
          ? streakBannerHtml
          : (isTest && tm && tm.breakBanner
              ? "<div class=\"lc-break-banner\"><b>" + tm.breakBanner.title + "</b> — " + tm.breakBanner.sub + "</div>"
              : testLeadBannerHtml)));

    let fieldBarHtml = "";
    if (fieldSetupMode && isUserBowling) {
      const fList = (inn.fieldPositions && inn.fieldPositions.length === 9) ? inn.fieldPositions : BASE_FIELDERS;
      const counts = HQ.MatchEngine.countFieldersInsideCircle(fList);
      const isPowerplayNow = (session.format === "T10" && inn.balls < 18) || (session.format === "T25" && inn.balls < 30) || (session.format === "T20I" && inn.balls < 36) || (session.format === "ODI" && inn.balls < 60);
      const nonPpWarn = !isPowerplayNow && session.format !== "TEST" && counts.outside > 5;
      const ppWarn = (isPowerplayNow && counts.outside > 2) || nonPpWarn;
      const presetBtns = Object.entries(HQ.MatchEngine.FIELD_PRESETS).map(([k, pr]) => {
        const act = (inn.fieldPreset === k) ? " on" : "";
        return "<button class=\"lc-mini-btn field-preset-btn" + act + "\" data-preset=\"" + k + "\" type=\"button\">" + pr.label + "</button>";
      }).join("");
      const selHint = selectedFielderIdx >= 0 && fList[selectedFielderIdx]
        ? ("Moving: <b>" + fList[selectedFielderIdx].name + "</b> — Ground par tap karein")
        : "Fielder par tap karein, phir ground par jahan rakhna ho wahan tap karein";
      fieldBarHtml = "<div class=\"lc-field-bar\">"
        + "<div class=\"lc-field-row\">" + presetBtns
        + "<span class=\"lc-field-cnt " + (ppWarn ? "warn" : "") + "\">In:" + counts.inside + " Out:" + counts.outside + (isPowerplayNow ? " (PP<=2)" : (session.format !== "TEST" ? " (Max 5)" : "")) + "</span>"
        + "<button class=\"lc-mini-btn on\" id=\"btnDoneFieldSetup\" type=\"button\">Done</button></div>"
        + "<div class=\"lc-field-hint\">" + selHint + "</div></div>";
    }

    const centerMainHtml = isFinished && HQ.BroadcastUI
      ? "<div class=\"lc-summary-scroll\">" + HQ.BroadcastUI.buildMatchSummaryHTML(session) + "</div>"
      : "<div class=\"lc-canvas-wrap\"><canvas id=\"liveGroundCanvas\"></canvas></div>";

    const centerColHtml = "<div class=\"lc-center-col\">"
      + finishBanner
      + fieldBarHtml
      + centerMainHtml
      + "<div class=\"lc-ticker\">" + latestComm + "</div></div>";

    const sideRailHtml = "<div class=\"lc-side-rail\">"
      + "<button class=\"lc-rail-btn " + (activePanel === "scorecard" ? "active" : "") + "\" data-panel=\"scorecard\" type=\"button\"><span>Scorecard</span></button>"
      + "<button class=\"lc-rail-btn " + (activePanel === "commentary" ? "active" : "") + "\" data-panel=\"commentary\" type=\"button\"><span>Commentary</span></button>"
      + "<button class=\"lc-rail-btn " + (activePanel === "records" ? "active" : "") + "\" data-panel=\"records\" type=\"button\"><span>Record Book</span></button>"
      + "<button class=\"lc-rail-btn " + (activePanel === "scout" ? "active" : "") + "\" data-panel=\"scout\" type=\"button\"><span>Scout</span></button>"
      + "</div>";

    const drawerObj = activePanel ? buildDrawerInnerHTML(session, appState) : null;
    const drawerHtml = drawerObj
      ? "<div class=\"lc-drawer-backdrop\" id=\"lcDrawerBackdrop\">"
        + "<div class=\"lc-drawer-panel\" id=\"lcDrawerPanel\">"
        + "<div class=\"mc-panel-head\"><span>" + drawerObj.title + "</span>"
        + "<button class=\"btn btn-sm\" id=\"btnCloseSidePanel\" type=\"button\">Close</button></div>"
        + "<div class=\"lc-drawer-scroll\">" + drawerObj.body + "</div></div></div>"
      : "";

    const plannerModalHtml = (plannerOpen && isUserBowling) ? buildPlannerModalHTML(session, inn, activeBowler) : "";

    // Gather ALL available Bench / Substitute players for user's team (works in ACL T10, T20I, ODI, TEST & resumed matches!)
    const xiIdsA = new Set((session.squadA || []).map((p) => p.id));
    let availSubsA = Array.isArray(session.impactSubsA) ? session.impactSubsA.filter((p) => p && !xiIdsA.has(p.id)) : [];
    if (!availSubsA.length && appState) {
      let fullRoster = [];
      if (session.aclContext && appState.acl && HQ.ACLModule && HQ.ACLModule.buildACLFullSquad) {
        const myAclTm = (appState.acl.teams || []).find((t) => t.id === session.teamA.code);
        if (myAclTm) fullRoster = HQ.ACLModule.buildACLFullSquad(myAclTm, appState);
      } else if (appState.playersByCountry && appState.playersByCountry[session.teamA.code]) {
        fullRoster = appState.playersByCountry[session.teamA.code];
      }
      availSubsA = fullRoster.filter((p) => p && !xiIdsA.has(p.id));
      if (availSubsA.length) session.impactSubsA = availSubsA.map((p) => ({ ...p }));
    }

    const canImpactSub = !isFinished && !session.impactUsedA && availSubsA.length > 0;
    const impactBtnHtml = canImpactSub
      ? "<button class=\"lc-mini-btn on\" id=\"btnOpenImpactSub\" type=\"button\" title=\"Choose Match Substitute / Impact Player\">🔄Sub</button>"
      : (session.impactUsedA ? "<span class=\"lc-mini-btn\" style=\"opacity:0.65;\" title=\"" + String(session.impactSubSummaryA || "Substitute Used").replace(/"/g, "") + "\">🔄Sub✓</span>" : "");

    let impactModalHtml = "";
    if (impactModalOpen && canImpactSub) {
      const subOpts = availSubsA.map((p) => {
        const bwlTag = (p.bowlingStyle && p.bowlingStyle !== "None (Non-Bowler)") ? (" · " + p.bowlingStyle.replace("Right Arm ", "RA ").replace("Left Arm ", "LA ")) : "";
        return "<option value=\"" + p.id + "\">" + (p.fullName || p.name) + " (" + p.role + " · BAT " + (p.batSkill || 70) + "/BWL " + (p.bowlSkill || 35) + bwlTag + ")</option>";
      }).join("");
      const outOpts = (session.squadA || []).map((p) => {
        const batRec = inn.teamCode === session.teamA.code ? inn.batters.find((b) => b.id === p.id) : null;
        const bwlRec = inn.bowlTeamCode === session.teamA.code ? inn.bowlers.find((b) => b.id === p.id) : null;
        const stTag = batRec ? (batRec.out ? " [OUT]" : batRec.balls > 0 ? (" [" + batRec.runs + "*]") : " [Yet to Bat]")
                    : bwlRec ? (" [" + HQ.MatchEngine.fmtOvers(bwlRec.balls) + " ov]") : "";
        return "<option value=\"" + p.id + "\">" + (p.fullName || p.name) + " (" + p.role + ")" + stTag + "</option>";
      }).join("");
      const subTitle = (session.format === "T10" || session.format === "T25" || session.format === "T20I")
        ? "🔄 MATCH SUBSTITUTE / IMPACT PLAYER (" + availSubsA.length + " Bench Options)"
        : "🔄 MATCH SUBSTITUTE SELECTOR (" + availSubsA.length + " Bench Options)";
      impactModalHtml = "<div class=\"lc-overlay-modal\"><div class=\"lc-overlay-card\" style=\"max-width:460px;\">"
        + "<div class=\"mc-panel-head\"><span>" + subTitle + "</span><button class=\"btn btn-sm\" id=\"btnCloseImpactModal\" type=\"button\">Close</button></div>"
        + "<div class=\"muted\" style=\"font-size:0.72rem;margin-bottom:8px;\">Match ke dauran apni Bench se kisi bhi player (extra batter ya bowler) ko andar layein aur Playing XI ke player ko replace karein.</div>"
        + "<div class=\"field\"><label>Bring IN (Bench Substitute)</label><select id=\"impactInSel\" style=\"width:100%;background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:7px;padding:7px;font-size:0.76rem;\">" + subOpts + "</select></div>"
        + "<div class=\"field\"><label>Replace OUT (Playing XI Player)</label><select id=\"impactOutSel\" style=\"width:100%;background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:7px;padding:7px;font-size:0.76rem;\">" + outOpts + "</select></div>"
        + "<div style=\"display:flex;justify-content:flex-end;gap:8px;margin-top:10px;\"><button class=\"btn btn-sm\" id=\"btnCancelImpactSub\" type=\"button\">Cancel</button><button class=\"btn btn-gold btn-sm\" id=\"btnConfirmImpactSub\" type=\"button\">🔄 Confirm Substitute</button></div>"
        + "</div></div>";
    }

    const autoPillHtml = autoSimRunning
      ? "<button class=\"lc-mini-btn danger\" id=\"btnTopAutoPause\" type=\"button\">⏸ Auto " + (autoSimSpeed === 0.5 ? "0.50x" : autoSimSpeed === 0.75 ? "0.75x" : (autoSimSpeed + "x")) + "</button>"
      : "";
    const isPhysLandscape = (window.visualViewport ? window.visualViewport.width : window.innerWidth) > (window.visualViewport ? window.visualViewport.height : window.innerHeight);

    const reusedCanvas = document.getElementById("liveGroundCanvas");
    if (reusedCanvas && reusedCanvas.parentNode) reusedCanvas.parentNode.removeChild(reusedCanvas);
    overlay.innerHTML = "<div class=\"lc-topbar\">"
      + "<div class=\"lc-tb-row1\">"
      + "<div class=\"lc-tb-scoregrp\">"
      + "<span class=\"fmt-pill-tag " + session.format + "\">" + session.format + "</span>"
      + "<span class=\"lc-score-pill\"><b>" + inn.teamCode + " " + inn.runs + "/" + inn.wickets + (inn.declared ? "d" : "") + "</b> <span class=\"muted\">(" + inn.oversText + (isTest ? "" : ("/" + inn.maxOvers)) + ")</span></span>"
      + "<span class=\"lc-crr-pill\">CRR " + crr + "</span>"
      + "<span class=\"lc-test-pill\" title=\"Match Difficulty\">" + String(session.difficulty || "MEDIUM") + "</span>"
      + "<span class=\"lc-test-pill\" title=\"Pitch · Weather · Ball Age\">" + (session.pitchType || "Balanced").split(" ")[0] + " · " + (session.weather || "Sunny") + " · " + (HQ.MatchEngine.getBallAgeInfo ? HQ.MatchEngine.getBallAgeInfo(session, inn).phase : "NEW") + "</span>" 
      + statusBadgeHtml
      + "</div>"
      + "<div class=\"lc-tb-mid\">" + last6Html + "</div>"
      + "<div class=\"lc-tb-right\">"
      + autoPillHtml
      + impactBtnHtml
      + "<button class=\"lc-mini-btn " + (timingModeEnabled ? "on" : "") + "\" id=\"btnToggleTiming\" type=\"button\">" + (timingModeEnabled ? "Tmg:ON" : "Tmg:OFF") + "</button>"
      + "<button class=\"lc-mini-btn " + (sfxEnabled ? "on" : "") + "\" id=\"btnToggleSfx\" type=\"button\">" + (sfxEnabled ? "SFX:ON" : "SFX:OFF") + "</button>"
      + (!isPhysLandscape ? ("<button class=\"lc-mini-btn " + (forceRotateLandscape ? "on" : "") + "\" id=\"btnArenaRotate\" type=\"button\">Rot</button>") : "")
      + "<button class=\"lc-mini-btn\" id=\"btnArenaFull\" type=\"button\">Full</button>"
      + "<button class=\"lc-mini-btn danger\" id=\"btnArenaExit\" type=\"button\">Exit</button>"
      + "</div></div></div>"
      + "<div class=\"lc-arena-body\">"
      + batColHtml + centerColHtml + bowlColHtml + sideRailHtml
      + "</div>"
      + drawerHtml + plannerModalHtml + impactModalHtml;

    let canvas = document.getElementById("liveGroundCanvas");
    if (canvas && reusedCanvas && canvas !== reusedCanvas) {
      canvas.parentNode.replaceChild(reusedCanvas, canvas);
      canvas = reusedCanvas;
    }
    if (canvas) drawLiveGround(canvas, inn, (currentAnimState && currentAnimState.inn === inn) ? currentAnimState : null);

    if (!isFinished && timingModeEnabled && !autoSimRunning && !activePanel && !plannerOpen && !fieldSetupMode) startTimingLoop();
    else stopTimingLoop();

    if (canvas && isUserBatting) {
      canvas.onclick = (e) => {
        const rect = canvas.getBoundingClientRect();
        const cx = ((e.clientX - rect.left) / rect.width) * 360;
        const cy = ((e.clientY - rect.top) / rect.height) * 280;
        const shots = HQ.BATTING_SHOT_MAPS[hand].shots;
        let best = shots[0], bestD = 1e9;
        shots.forEach((s) => {
          const pt = mapShotToCanvas(s.x, s.y);
          const d = Math.hypot(pt.cx - cx, pt.cy - cy);
          if (d < bestD) { bestD = d; best = s; }
        });
        selectedShot = String(best.num);
        const ss = document.getElementById("lcShotSelect");
        if (ss) ss.value = selectedShot;
        drawLiveGround(canvas, inn, null);
        showToast("Shot Aim: #" + best.num + " " + best.name);
      };
    } else if (canvas && isUserBowling && fieldSetupMode) {
      canvas.onclick = (e) => {
        const rect = canvas.getBoundingClientRect();
        let cx = ((e.clientX - rect.left) / rect.width) * 360;
        let cy = ((e.clientY - rect.top) / rect.height) * 280;
        if (!inn.fieldPositions || inn.fieldPositions.length !== 9) {
          HQ.MatchEngine.applyFieldPreset(inn, inn.fieldPreset || "balanced");
        }
        // Check if user tapped directly on an existing fielder
        let tappedIdx = -1, bestD = 22;
        inn.fieldPositions.forEach((f, idx) => {
          const d = Math.hypot(f.x - cx, f.y - cy);
          if (d < bestD) { bestD = d; tappedIdx = idx; }
        });

        if (tappedIdx !== -1) {
          selectedFielderIdx = (selectedFielderIdx === tappedIdx) ? -1 : tappedIdx;
          rerender();
          return;
        }

        // If a fielder is selected, move them to the tapped ground spot (clamped inside boundary oval)
        if (selectedFielderIdx >= 0 && inn.fieldPositions[selectedFielderIdx]) {
          const rx = 148, ry = 110;
          const nx = (cx - 180) / rx;
          const ny = (cy - 142) / ry;
          const mag = Math.hypot(nx, ny);
          if (mag > 1) {
            cx = 180 + (nx / mag) * rx;
            cy = 142 + (ny / mag) * ry;
          }
          // Keep off the center pitch strip
          if (cx > 164 && cx < 196 && cy > 96 && cy < 186) {
            cx = cx < 180 ? 156 : 204;
          }
          inn.fieldPositions[selectedFielderIdx].x = Math.round(cx);
          inn.fieldPositions[selectedFielderIdx].y = Math.round(cy);
          inn.fieldPreset = "custom";
          const movedName = inn.fieldPositions[selectedFielderIdx].name;
          selectedFielderIdx = -1;
          onStateChanged(false);
          showToast(movedName + " moved!");
          rerender();
        } else {
          showToast("Pehle kisi blue fielder par tap karein!");
        }
      };
    }

    document.getElementById("btnArenaExit").onclick = () => { stopAutoSimLoop(); onStateChanged(true); closeArenaOverlay(); rerender(); };
    document.getElementById("btnArenaFull").onclick = () => requestLandscapeFullscreen();
    const rotBtn = document.getElementById("btnArenaRotate");
    if (rotBtn) {
      rotBtn.onclick = () => {
        const vw = window.visualViewport ? window.visualViewport.width : window.innerWidth;
        const vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
        if (vw > vh) { forceRotateLandscape = false; overlay.classList.remove("force-rotate"); showToast("Phone pehle se Landscape me hai!"); return; }
        forceRotateLandscape = !forceRotateLandscape;
        syncArenaViewportVars();
        overlay.classList.toggle("force-rotate", forceRotateLandscape);
        rerender();
      };
    }
    const topPauseBtn = document.getElementById("btnTopAutoPause");
    if (topPauseBtn) topPauseBtn.onclick = () => { stopAutoSimLoop(); onStateChanged(true); showToast("Auto-Sim Paused!"); rerender(); };
    document.getElementById("btnToggleSfx").onclick = () => { sfxEnabled = !sfxEnabled; rerender(); };
    document.getElementById("btnToggleTiming").onclick = () => { timingModeEnabled = !timingModeEnabled; lastTimingBadge = ""; rerender(); };

    overlay.querySelectorAll(".lc-rail-btn").forEach((btn) => {
      btn.onclick = () => { stopAutoSimLoop(); activePanel = activePanel === btn.dataset.panel ? null : btn.dataset.panel; rerender(); };
    });
    overlay.querySelectorAll(".bc-sc-tab").forEach((btn) => {
      btn.onclick = () => { scorecardSubMode = btn.dataset.mode; rerender(); };
    });
    const openSumBtn = document.getElementById("btnOpenSummaryCard");
    if (openSumBtn) openSumBtn.onclick = () => { activePanel = "scorecard"; scorecardSubMode = "INN_0"; rerender(); };
    overlay.querySelectorAll(".btn-live-cheer").forEach((btn) => {
      btn.onclick = () => {
        if (!session.cheeredMilestones) session.cheeredMilestones = {};
        const mid = btn.dataset.mid;
        if (session.cheeredMilestones[mid]) return;
        session.cheeredMilestones[mid] = true;
        const pId = btn.dataset.pid;
        const role = btn.dataset.role;
        const curI = session.innings[session.currentInningsIdx];
        if (curI) {
          const list = role === "bowl" ? curI.bowlers : curI.batters;
          const pl = list.find((x) => x.id === pId);
          if (pl) pl.confidence = Math.min(100, (pl.confidence || 70) + 3);
        }
        playSfx("six");
        showToast("👏 Crowd cheers for " + btn.dataset.pname + "! (+3 Confidence)");
        onStateChanged(false);
        rerender();
      };
    });
    const closeSide = document.getElementById("btnCloseSidePanel");
    if (closeSide) closeSide.onclick = () => { activePanel = null; rerender(); };
    const backdrop = document.getElementById("lcDrawerBackdrop");
    if (backdrop) backdrop.onclick = (e) => { if (e.target === backdrop) { activePanel = null; rerender(); } };

    async function afterAction(lastEv, animateNow, customAnimMs, saveImmediately) {
      const activeInn = session.innings[session.currentInningsIdx];
      if (lastEv && lastEv.streakTriggered && typeof onStreakEvent === "function") {
        onStreakEvent(lastEv.streakTriggered, session, activeInn);
      }
      if (session.status === "FINISHED" && !session.recorded) {
        stopAutoSimLoop();
        session.recorded = true;
        onMatchFinished(HQ.MatchEngine.toRecordableResult(session));
      } else {
        const criticalEv = !!(lastEv && (lastEv.isWicket || lastEv.overComplete || lastEv.inningsComplete || lastEv.streakTriggered));
        if (saveImmediately === true || criticalEv) onStateChanged(true);
        else if (!autoSimRunning) onStateChanged(false);
      }
      await rerender();
      if (animateNow && lastEv && !lastEv.skipped && session.status === "LIVE") {
        startGroundAnimation(activeInn, lastEv, customAnimMs);
      }
    }

    function calcBallsForAutoMode(mode) {
      const curI = session.innings[session.currentInningsIdx];
      if (!curI) return 6;
      if (mode === "1") return Math.max(1, 6 - (curI.balls % 6));
      if (mode === "SESSION" && isTest && tm) {
        const nextMark = (Math.floor(tm.dayBalls / 180) + 1) * 180;
        return Math.max(1, nextMark - tm.dayBalls);
      }
      if (mode === "DAY" && isTest && tm) {
        return Math.max(1, 540 - tm.dayBalls);
      }
      if (mode === "INNINGS" || mode === "MATCH") return 6000;
      return Math.max(1, Number(mode) * 6);
    }

    function runOneAutoSimStep() {
      if (!autoSimRunning || !arenaOpen || session.status !== "LIVE" || activePanel || plannerOpen || fieldSetupMode) {
        stopAutoSimLoop();
        rerender();
        return;
      }
      const curI = session.innings[session.currentInningsIdx];
      if (!curI || autoSimBallsRemaining <= 0) {
        stopAutoSimLoop();
        onStateChanged(true);
        showToast("Auto-Sim Target Complete!");
        rerender();
        return;
      }
      if (autoSimStopAtInnings && session.currentInningsIdx !== autoSimTargetInningsIdx) {
        stopAutoSimLoop();
        onStateChanged(true);
        showToast("Innings Complete! Auto-Sim Paused.");
        rerender();
        return;
      }

      const uSide = session.userCode || (session.aclContext ? session.aclContext.userTeamId : "ABR");
      const batNow = curI.teamCode === uSide;
      const playOpts = batNow
        ? { aggression: selectedAgg, batPlan: selectedBatPlan, shotNum: selectedShot ? Number(selectedShot) : null }
        : { bowlerId: selectedBowlerId || null, bowlPlan: selectedBowlPlan, variationNum: selectedVarNum ? Number(selectedVarNum) : null, length: selectedLength };

      const timings = getAutoSimTimings(autoSimSpeed);
      const ev = HQ.MatchEngine.playBall(session, playOpts);
      autoSimBallsRemaining--;

      const shouldStopNow = !ev || session.status !== "LIVE" || autoSimBallsRemaining <= 0
        || (autoSimStopAtInnings && ev.inningsComplete);

      if (shouldStopNow) {
        stopAutoSimLoop();
      }

      afterAction(ev, true, timings.animMs, shouldStopNow).then(() => {
        if (autoSimRunning && session.status === "LIVE" && arenaOpen) {
          const nextTimings = getAutoSimTimings(autoSimSpeed);
          autoSimTimerId = setTimeout(runOneAutoSimStep, nextTimings.stepMs);
        }
      });
    }

    function toggleLiveAutoSim(mode) {
      if (autoSimRunning) {
        stopAutoSimLoop();
        onStateChanged(true);
        showToast("Auto-Sim Paused!");
        rerender();
        return;
      }
      if (session.status !== "LIVE") return;
      autoSimRunning = true;
      autoSimBallsRemaining = calcBallsForAutoMode(mode);
      autoSimTargetInningsIdx = session.currentInningsIdx;
      autoSimStopAtInnings = (mode !== "MATCH");
      lastTimingBadge = "";
      showToast("Live Auto-Sim ON (" + (autoSimSpeed === 0.5 ? "0.50x" : autoSimSpeed === 0.75 ? "0.75x" : (autoSimSpeed + "x")) + ")!");
      runOneAutoSimStep();
    }

    // Batsman events
    const batPlanSel = document.getElementById("lcBatPlanSelect");
    if (batPlanSel) batPlanSel.onchange = (e) => {
      selectedBatPlan = e.target.value;
      if (selectedBatPlan === "power_surge") selectedAgg = "loft";
      else if (selectedBatPlan === "anchor") selectedAgg = "defensive";
      else if (selectedBatPlan === "counter_attack") selectedAgg = "attacking";
      rerender();
    };
    const aggSel = document.getElementById("lcAggSelect");
    if (aggSel) aggSel.onchange = (e) => { selectedAgg = e.target.value; };
    const shotSel = document.getElementById("lcShotSelect");
    if (shotSel) shotSel.onchange = (e) => { selectedShot = e.target.value; drawLiveGround(document.getElementById("liveGroundCanvas"), inn, null); };
    const btnPlayBall = document.getElementById("btnPlayNextBall");
    if (btnPlayBall) {
      btnPlayBall.onclick = () => {
        const tRes = evaluateTiming();
        lastTimingBadge = tRes.label;
        const ev = HQ.MatchEngine.playBall(session, {
          aggression: selectedAgg,
          batPlan: selectedBatPlan,
          shotNum: selectedShot ? Number(selectedShot) : null,
          timingQuality: tRes.quality,
          timingRole: "bat"
        });
        afterAction(ev, true);
      };
    }
    const btnDeclare = document.getElementById("btnDeclareInnings");
    if (btnDeclare) {
      btnDeclare.onclick = () => {
        HQ.MatchEngine.declareInnings(session);
        showToast(inn.team + " Innings Declared at " + inn.runs + "/" + inn.wickets + "d!");
        afterAction(null, false);
      };
    }
    const batSimSel = document.getElementById("lcBatSimSelect");
    if (batSimSel) batSimSel.onchange = (e) => { selectedSimMode = e.target.value; };
    const batSpdSel = document.getElementById("lcBatSpeedSelect");
    if (batSpdSel) batSpdSel.onchange = (e) => { autoSimSpeed = Number(e.target.value) || 1; showToast("Speed: " + (autoSimSpeed === 0.5 ? "0.50x" : autoSimSpeed === 0.75 ? "0.75x" : (autoSimSpeed + "x"))); };
    const btnBatAuto = document.getElementById("btnBatAutoToggle");
    if (btnBatAuto) btnBatAuto.onclick = () => toggleLiveAutoSim(selectedSimMode);
    const btnBatInst = document.getElementById("btnBatSimInstant");
    if (btnBatInst) {
      btnBatInst.onclick = () => {
        stopAutoSimLoop();
        lastTimingBadge = "";
        const mode = selectedSimMode;
        const res = HQ.MatchEngine.simOvers(session, mode, {
          stopAtInningsEnd: mode !== "MATCH",
          ballOpts: { aggression: selectedAgg, batPlan: selectedBatPlan }
        });
        afterAction(res.lastEvent, mode === "1", null, true);
      };
    }

    // Bowler events
    const synB = document.getElementById("lcSynBadge");
    if (synB) synB.onclick = () => showToast(planEval.label + " (" + Math.round(planEval.synergy * 100) + "%): " + planEval.tip);
    const bowlPlanSel = document.getElementById("lcBowlPlanSelect");
    if (bowlPlanSel) bowlPlanSel.onchange = (e) => {
      selectedBowlPlan = e.target.value;
      if (selectedBowlPlan === "short_ball_trap") selectedLength = "short";
      else if (selectedBowlPlan === "yorker_squeeze") selectedLength = "yorker";
      else if (selectedBowlPlan === "off_stump_corridor" || selectedBowlPlan === "spin_choke") selectedLength = "good";
      rerender();
    };
    const bowlSel = document.getElementById("lcBowlerSelect");
    if (bowlSel) bowlSel.onchange = (e) => { selectedBowlerId = e.target.value; selectedVarNum = ""; rerender(); };
    const varSel = document.getElementById("lcVarSelect");
    if (varSel) varSel.onchange = (e) => { selectedVarNum = e.target.value; };
    const lenSel = document.getElementById("lcLenSelect");
    if (lenSel) lenSel.onchange = (e) => { selectedLength = e.target.value; rerender(); };
    const btnBowlBall = document.getElementById("btnBowlNextBall");
    if (btnBowlBall) {
      btnBowlBall.onclick = () => {
        const tRes = evaluateTiming();
        lastTimingBadge = tRes.label;
        const ev = HQ.MatchEngine.playBall(session, {
          bowlerId: selectedBowlerId || null,
          bowlPlan: selectedBowlPlan,
          variationNum: selectedVarNum ? Number(selectedVarNum) : null,
          length: selectedLength,
          timingQuality: tRes.quality,
          timingRole: "bowl"
        });
        afterAction(ev, true);
      };
    }
    const bowlSimSel = document.getElementById("lcBowlSimSelect");
    if (bowlSimSel) bowlSimSel.onchange = (e) => { selectedSimMode = e.target.value; };
    const bowlSpdSel = document.getElementById("lcBowlSpeedSelect");
    if (bowlSpdSel) bowlSpdSel.onchange = (e) => { autoSimSpeed = Number(e.target.value) || 1; showToast("Speed: " + (autoSimSpeed === 0.5 ? "0.50x" : autoSimSpeed === 0.75 ? "0.75x" : (autoSimSpeed + "x"))); };
    const btnBowlAuto = document.getElementById("btnBowlAutoToggle");
    if (btnBowlAuto) btnBowlAuto.onclick = () => toggleLiveAutoSim(selectedSimMode);
    const btnBowlInst = document.getElementById("btnBowlSimInstant");
    if (btnBowlInst) {
      btnBowlInst.onclick = () => {
        stopAutoSimLoop();
        lastTimingBadge = "";
        const mode = selectedSimMode;
        const res = HQ.MatchEngine.simOvers(session, mode, {
          stopAtInningsEnd: mode !== "MATCH",
          ballOpts: { bowlPlan: selectedBowlPlan, length: selectedLength }
        });
        afterAction(res.lastEvent, mode === "1", null, true);
      };
    }

    // Field Setup events
    const btnToggleField = document.getElementById("btnToggleFieldSetup");
    if (btnToggleField) {
      btnToggleField.onclick = () => {
        stopAutoSimLoop();
        fieldSetupMode = !fieldSetupMode;
        selectedFielderIdx = -1;
        rerender();
      };
    }
    const btnDoneField = document.getElementById("btnDoneFieldSetup");
    if (btnDoneField) {
      btnDoneField.onclick = () => {
        fieldSetupMode = false;
        selectedFielderIdx = -1;
        onStateChanged(false);
        showToast("Custom Field Saved!");
        rerender();
      };
    }
    overlay.querySelectorAll(".field-preset-btn").forEach((b) => {
      b.onclick = () => {
        HQ.MatchEngine.applyFieldPreset(inn, b.dataset.preset);
        selectedFielderIdx = -1;
        onStateChanged(false);
        showToast("Field Preset: " + HQ.MatchEngine.FIELD_PRESETS[b.dataset.preset].label);
        rerender();
      };
    });

    // Planner events
    const btnOpenPlan = document.getElementById("btnOpenPlanner");
    if (btnOpenPlan) btnOpenPlan.onclick = () => { stopAutoSimLoop(); plannerOpen = true; rerender(); };
    const btnClosePlan = document.getElementById("btnClosePlannerModal");
    if (btnClosePlan) btnClosePlan.onclick = () => { plannerOpen = false; rerender(); };
    const btnAutoFill = document.getElementById("btnAutoFillPlan");
    if (btnAutoFill) {
      btnAutoFill.onclick = () => {
        HQ.MatchEngine.autoFillBowlingPlan(session);
        onStateChanged(false);
        showToast("Smart Over-by-Over Bowling Plan set!");
        rerender();
      };
    }
    overlay.querySelectorAll(".planner-sel").forEach((sel) => {
      sel.onchange = (e) => { inn.overPlan[String(sel.dataset.over)] = e.target.value; onStateChanged(false); rerender(); };
    });
    const btnRunPlan = document.getElementById("btnRunBowlingPlan");
    if (btnRunPlan) {
      btnRunPlan.onclick = () => {
        plannerOpen = false;
        lastTimingBadge = "";
        const res = HQ.MatchEngine.simOvers(session, "INNINGS", { stopAtInningsEnd: true });
        showToast("Bowling Plan executed (" + res.ballsSimulated + " balls simulated)!");
        afterAction(res.lastEvent, true);
      };
    }
    const btnLiveDrs = document.getElementById("btnLiveDrsReview");
    if (btnLiveDrs) {
      btnLiveDrs.onclick = () => {
        stopAutoSimLoop();
        const res = HQ.MatchEngine.useDrsReview ? HQ.MatchEngine.useDrsReview(session) : null;
        if (res) {
          playSfx(res.overturned ? "six" : "wicket");
          showToast(res.overturned ? "📺 DRS OVERTURNED! Decision Reversed!" : "📺 DRS: Umpire Decision Stands!");
          onStateChanged(true);
          rerender();
        }
      };
    }
    const openSubModal = () => {
      if (session.impactUsedA) return showToast("Is match ka Substitute pehle hi use ho chuka hai!");
      if (!availSubsA.length) return showToast("Bench par koi extra substitute player nahi hai!");
      stopAutoSimLoop();
      impactModalOpen = true;
      rerender();
    };
    const btnOpenImp = document.getElementById("btnOpenImpactSub");
    if (btnOpenImp) btnOpenImp.onclick = openSubModal;
    const btnBatSubQ = document.getElementById("btnBatSubQuick");
    if (btnBatSubQ) btnBatSubQ.onclick = openSubModal;
    const btnBowlSubQ = document.getElementById("btnBowlSubQuick");
    if (btnBowlSubQ) btnBowlSubQ.onclick = openSubModal;

    const btnCloseImp = document.getElementById("btnCloseImpactModal");
    if (btnCloseImp) btnCloseImp.onclick = () => { impactModalOpen = false; rerender(); };
    const btnCancelImp = document.getElementById("btnCancelImpactSub");
    if (btnCancelImp) btnCancelImp.onclick = () => { impactModalOpen = false; rerender(); };
    const btnConfirmImp = document.getElementById("btnConfirmImpactSub");
    if (btnConfirmImp) {
      btnConfirmImp.onclick = () => {
        const inId = document.getElementById("impactInSel").value;
        const outId = document.getElementById("impactOutSel").value;
        const pickedObj = availSubsA.find((p) => p.id === inId) || null;
        const res = HQ.MatchEngine.applyImpactSub ? HQ.MatchEngine.applyImpactSub(session, session.teamA.code, outId, inId, pickedObj) : null;
        impactModalOpen = false;
        if (res && res.ok) {
          playSfx("four");
          showToast(res.msg);
          onStateChanged(true);
        } else if (res) {
          showToast(res.msg);
        }
        rerender();
      };
    }
  }

  window.AbristanHQ.LiveMatchUI = {
    render: renderMatchCentre,
    isArenaOpen() { return arenaOpen; },
    handleBackPress() {
      if (!arenaOpen) return false;
      if (autoSimRunning) { stopAutoSimLoop(); return "rerender"; }
      if (impactModalOpen) { impactModalOpen = false; return "rerender"; }
      if (plannerOpen) { plannerOpen = false; return "rerender"; }
      if (activePanel) { activePanel = null; return "rerender"; }
      if (fieldSetupMode) { fieldSetupMode = false; selectedFielderIdx = -1; return "rerender"; }
      closeArenaOverlay();
      return "closed";
    },
    openArena() {
      arenaOpen = true;
      try { window.history.pushState({ abristanView: "arena" }, ""); } catch {}
      requestLandscapeFullscreen();
    },
    closeArena: closeArenaOverlay,
    resetUI() {
      activePanel = null;
      plannerOpen = false;
      impactModalOpen = false;
      fieldSetupMode = false;
      selectedFielderIdx = -1;
      currentAnimState = null;
      lastTimingBadge = "";
      xiDraftSessionId = null;
      xiDraftIds = [];
      stopAutoSimLoop();
      stopTimingLoop();
      if (animFrameId) { cancelAnimationFrame(animFrameId); animFrameId = null; }
    }
  };
})();
