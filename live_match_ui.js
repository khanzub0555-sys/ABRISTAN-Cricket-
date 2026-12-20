// File: live_match_ui.js (v9 — Live 2D Animated Ground, 3 Expandable Side Panels, Turn Controls & Bowling Planner)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  const HQ = window.AbristanHQ;
  let activePanel = null; // null | "scorecard" | "commentary" | "records"
  let plannerOpen = false;
  let selectedAgg = "balanced";
  let selectedShot = "";
  let selectedBowlerId = "";
  let selectedVarNum = "";
  let selectedLength = "good";
  let animFrameId = null;
  let currentAnimState = null;

  function mapShotToCanvas(x, y) {
    return { cx: 20 + x, cy: 10 + y };
  }

  // Universal rounded-rectangle helper (safe on ALL mobile browsers & older WebViews)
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
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }
    const ctx = canvas.getContext("2d");
    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Outer backdrop
    ctx.fillStyle = "#06111f";
    ctx.fillRect(0, 0, W, H);

    // 2. Lush mowed grass outfield oval
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(180, 144, 162, 124, 0, 0, Math.PI * 2);
    ctx.clip();
    const grad = ctx.createRadialGradient(180, 144, 20, 180, 144, 165);
    grad.addColorStop(0, "#1d6f3d");
    grad.addColorStop(1, "#124929");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,0.035)";
    for (let sx = 10; sx < W; sx += 24) {
      ctx.fillRect(sx, 0, 12, H);
    }
    ctx.restore();

    // Boundary rope & 30-yard circle
    ctx.beginPath();
    ctx.ellipse(180, 144, 158, 120, 0, 0, Math.PI * 2);
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(180, 144, 92, 68, 0, 0, Math.PI * 2);
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = "rgba(255,255,255,0.38)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.setLineDash([]);

    // OFF-SIDE / LEG-SIDE labels mirrored for RHB/LHB
    const striker = inn.batters[inn.striker] || { battingHand: "RHB" };
    const isLHB = striker.battingHand === "LHB";
    ctx.font = "bold 9.5px system-ui, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.textAlign = "center";
    ctx.fillText(isLHB ? "LEG-SIDE" : "OFF-SIDE", 52, 20);
    ctx.fillText(isLHB ? "OFF-SIDE" : "LEG-SIDE", 308, 20);

    // 3. Center pitch, creases & stumps
    ctx.fillStyle = "#d9bc8c";
    ctx.fillRect(171, 104, 18, 80);
    ctx.strokeStyle = "#a38452";
    ctx.lineWidth = 1;
    ctx.strokeRect(171, 104, 18, 80);

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(166, 114); ctx.lineTo(194, 114);
    ctx.moveTo(166, 174); ctx.lineTo(194, 174);
    ctx.stroke();

    ctx.fillStyle = "#facc15";
    ctx.fillRect(176, 108, 8, 3);
    ctx.fillRect(176, 177, 8, 3);

    // 4. Innings Wagon Wheel shot trails
    const shots = inn.shotEvents || [];
    const batX = 180, batY = 114;
    shots.forEach((ev, idx) => {
      const pt = mapShotToCanvas(ev.x, ev.y);
      const isRecent = idx === shots.length - 1;
      const col = ev.runs === 6 ? "rgba(250,204,21,0.58)"
        : ev.runs === 4 ? "rgba(56,189,248,0.55)"
        : "rgba(226,232,240,0.28)";
      ctx.beginPath();
      ctx.moveTo(batX, batY);
      ctx.lineTo(pt.cx, pt.cy);
      ctx.strokeStyle = col;
      ctx.lineWidth = isRecent ? 2.1 : 1.1;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(pt.cx, pt.cy, ev.runs >= 4 ? 2.8 : 1.8, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    });

    // 5. Dynamic positions (fielders chasing, batters running, ball moving)
    const fielders = BASE_FIELDERS.map((f) => ({ ...f }));
    const wkPos = { x: 180, y: 94 };
    const bowlerPos = { x: 180, y: 194 };
    const strikerPos = { x: 175, y: 116 };
    const nonStrikerPos = { x: 185, y: 172 };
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
        bowlerPos.y = 198 - p * 18;
        const curve = Math.sin(p * Math.PI) * (ev.bowlerStyle && ev.bowlerStyle.includes("Left") ? -5 : 5);
        ballPos = { x: 180 + curve, y: 178 - p * 64 };
      } else if (ev.isWicket) {
        const p = (t - 0.24) / 0.76;
        ballPos = { x: 180 + p * 14, y: 112 - p * 12 };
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
          const q = Math.min(1, p / 0.75);
          ballPos = { x: batX + (stopX - batX) * q, y: batY + (stopY - batY) * q };
          activeTrailEnd = ballPos;
          const arc = Math.sin(q * Math.PI);
          ballRadius = 3.5 + arc * 4.5;
          ballShadowOffset = arc * 16;
          const ch = fielders[chaserIdx];
          ch.x = ch.x + (stopX - ch.x) * Math.min(0.65, q * 0.7);
          ch.y = ch.y + (stopY - ch.y) * Math.min(0.65, q * 0.7);
          bannerText = "SIX! " + (ev.shot ? ("#" + ev.shot.num + " " + ev.shot.name) : "");
          bannerColor = "#facc15";
        } else if (ev.runs === 4) {
          const q = Math.min(1, p / 0.72);
          ballPos = { x: batX + (stopX - batX) * q, y: batY + (stopY - batY) * q };
          activeTrailEnd = ballPos;
          const ch = fielders[chaserIdx];
          ch.x = ch.x + (stopX - ch.x) * Math.min(0.85, q * 0.95);
          ch.y = ch.y + (stopY - ch.y) * Math.min(0.85, q * 0.95);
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

          // Batters physically sprint back & forth between creases
          const crossings = ev.runs;
          const runPhase = Math.min(crossings, p * crossings * 1.15);
          const legIdx = Math.floor(runPhase);
          const legFrac = runPhase - legIdx;
          const evenLeg = legIdx % 2 === 0;
          const topY = 116, botY = 172;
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

    if (activeTrailEnd) {
      ctx.beginPath();
      ctx.moveTo(batX, batY);
      ctx.lineTo(activeTrailEnd.x, activeTrailEnd.y);
      ctx.strokeStyle = activeTrailColor;
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }

    const drawPlayerDot = (x, y, fill, ring, label) => {
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = ring;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      if (label) {
        ctx.font = "bold 7px system-ui, sans-serif";
        ctx.fillStyle = "#e2e8f0";
        ctx.textAlign = "center";
        ctx.fillText(label, x, y + 12);
      }
    };

    const fieldCol = inn.bowlTeamCode === "ABR" ? "#2563eb" : "#e11d48";
    const batCol   = inn.teamCode === "ABR" ? "#facc15" : "#38bdf8";

    fielders.forEach((f) => drawPlayerDot(f.x, f.y, fieldCol, "#ffffff", ""));
    drawPlayerDot(wkPos.x, wkPos.y, fieldCol, "#facc15", "WK");
    drawPlayerDot(bowlerPos.x, bowlerPos.y, fieldCol, "#ffffff", "BWL");
    drawPlayerDot(strikerPos.x, strikerPos.y, batCol, "#09111d", "");
    drawPlayerDot(nonStrikerPos.x, nonStrikerPos.y, batCol, "#09111d", "");

    if (ballPos) {
      if (ballShadowOffset > 1) {
        ctx.beginPath();
        ctx.arc(ballPos.x + 3, ballPos.y + ballShadowOffset, 3, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0,0,0,0.42)";
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(ballPos.x, ballPos.y - ballShadowOffset * 0.4, ballRadius, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    if (bannerText) {
      ctx.fillStyle = "rgba(6, 14, 26, 0.90)";
      drawRoundedRectPath(ctx, 72, 246, 216, 24, 12);
      ctx.fill();
      ctx.strokeStyle = bannerColor;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.font = "bold 10.5px system-ui, sans-serif";
      ctx.fillStyle = bannerColor;
      ctx.textAlign = "center";
      ctx.fillText(bannerText.slice(0, 34), 180, 262);
    }

    ctx.restore();
  }

  function startGroundAnimation(inn, ev) {
    if (animFrameId) { cancelAnimationFrame(animFrameId); animFrameId = null; }
    const duration = (ev.runs >= 1 && ev.runs <= 3) ? 1350 : 1050;
    const startTs = performance.now();
    currentAnimState = { inn, ev, progress: 0 };

    function tick(now) {
      const canvas = document.getElementById("liveGroundCanvas");
      if (!canvas) { animFrameId = null; return; }
      const p = Math.min(1, (now - startTs) / duration);
      currentAnimState.progress = p;
      drawLiveGround(canvas, inn, currentAnimState);
      if (p < 1) {
        animFrameId = requestAnimationFrame(tick);
      } else {
        animFrameId = null;
      }
    }
    animFrameId = requestAnimationFrame(tick);
  }

  // ==================== 3 EXPANDABLE SIDE PANELS (POINT 7) ====================
  function buildScorecardPanelHTML(session) {
    const blocks = session.innings.map((inn, idx) => {
      const batRows = inn.batters
        .filter((b, bi) => b.balls > 0 || b.out || bi === inn.striker || bi === inn.nonStriker)
        .map((b) => {
          const sr = b.balls ? ((b.runs / b.balls) * 100).toFixed(1) : "0.0";
          const star = b.out ? "" : "*";
          const statusTxt = b.out ? b.howOut : "not out";
          return "<tr><td><b>" + b.name + "</b>" + star + " <span class=\"muted\">(" + b.battingHand + ")</span></td>"
            + "<td class=\"muted\">" + statusTxt + "</td>"
            + "<td><b>" + b.runs + "</b></td><td>" + b.balls + "</td><td>" + b.fours + "</td><td>" + b.sixes + "</td><td>" + sr + "</td></tr>";
        }).join("");

      const bowlFiltered = inn.bowlers.filter((bw) => bw.balls > 0);
      const bowlRows = bowlFiltered.length
        ? bowlFiltered.map((bw) => {
            const econ = bw.balls ? (bw.runs / (bw.balls / 6)).toFixed(2) : "0.00";
            return "<tr><td><b>" + bw.name + "</b></td><td class=\"muted\">" + bw.bowlingStyle + "</td>"
              + "<td>" + HQ.MatchEngine.fmtOvers(bw.balls) + "</td><td>" + bw.runs + "</td>"
              + "<td><b class=\"gold\">" + bw.wickets + "</b></td><td>" + econ + "</td></tr>";
          }).join("")
        : "<tr><td colspan=\"6\" class=\"muted\">No overs bowled yet</td></tr>";

      return "<div style=\"margin-bottom:10px;\">"
        + "<div class=\"gold\" style=\"font-size:0.78rem;font-weight:800;margin-bottom:4px;\">"
        + "Innings " + (idx + 1) + ": " + inn.team + " — " + inn.runs + "/" + inn.wickets + " (" + inn.oversText + " ov)</div>"
        + "<div class=\"table-wrap\" style=\"margin-bottom:6px;\"><table>"
        + "<thead><tr><th>Batter</th><th>Status</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr></thead>"
        + "<tbody>" + batRows + "</tbody></table></div>"
        + "<div class=\"table-wrap\"><table>"
        + "<thead><tr><th>Bowler</th><th>Style</th><th>O</th><th>R</th><th>W</th><th>Econ</th></tr></thead>"
        + "<tbody>" + bowlRows + "</tbody></table></div></div>";
    }).join("");

    return "<div class=\"mc-side-panel\">"
      + "<div class=\"mc-panel-head\"><span>Complete Live Scorecard</span><button class=\"btn btn-sm\" id=\"btnCloseSidePanel\" type=\"button\">Hide</button></div>"
      + blocks + "</div>";
  }

  function buildCommentaryPanelHTML(session) {
    const comm = session.innings.slice().reverse().flatMap((inn) => [
      { type: "milestone-near", text: "=== " + inn.team + ": " + inn.runs + "/" + inn.wickets + " (" + inn.oversText + " ov) ===" },
      ...inn.commentary
    ]);
    const rows = comm.length
      ? comm.map((c) => "<div class=\"comm-line " + (c.type || "") + "\">" + c.text + "</div>").join("")
      : "<div class=\"muted\">Match shuru hote hi ball-by-ball commentary yahan dikhegi.</div>";

    return "<div class=\"mc-side-panel\">"
      + "<div class=\"mc-panel-head\"><span>Live Ball-by-Ball Commentary</span><button class=\"btn btn-sm\" id=\"btnCloseSidePanel\" type=\"button\">Hide</button></div>"
      + "<div class=\"commentary-box\" style=\"max-height:280px;\">" + rows + "</div></div>";
  }

  function buildRecordsPanelHTML(session, appState) {
    const fmt = session.format;
    const st = appState.stadiums.find((s) => s.id === session.stadium.id) || session.stadium;
    const sortedCodes = [session.teamA.code, session.teamB.code].sort();
    const h2h = appState.h2h[sortedCodes[0] + "_" + sortedCodes[1] + "_" + fmt];
    const abrPlayers = appState.playersByCountry["ABR"] || [];
    const getRuns = (p) => (p.career && p.career[fmt]) ? p.career[fmt].runs : 0;
    const getHS   = (p) => (p.career && p.career[fmt]) ? p.career[fmt].hs : 0;
    const getWkts = (p) => (p.career && p.career[fmt]) ? p.career[fmt].wickets : 0;

    const topBatHtml = [...abrPlayers].sort((a, b) => getRuns(b) - getRuns(a)).slice(0, 5)
      .map((p, i) => "<div class=\"muted\" style=\"font-size:0.73rem;margin-top:3px;\">" + (i + 1) + ". <b>" + p.fullName + "</b> — " + getRuns(p) + " runs (HS " + getHS(p) + ")</div>").join("");
    const topBowlHtml = [...abrPlayers].sort((a, b) => getWkts(b) - getWkts(a)).slice(0, 5)
      .map((p, i) => "<div class=\"muted\" style=\"font-size:0.73rem;margin-top:3px;\">" + (i + 1) + ". <b>" + p.fullName + "</b> — " + getWkts(p) + " wkts</div>").join("");

    const h2hText = h2h
      ? ("Played: <b>" + h2h.p + "</b><br/>" + h2h.team1 + " Wins: <b class=\"green\">" + h2h.w1 + "</b> · " + h2h.team2 + " Wins: <b class=\"blue\">" + h2h.w2 + "</b> · Draw/Tie: <b>" + h2h.d + "</b>")
      : "First official meeting in this format!";

    return "<div class=\"mc-side-panel\">"
      + "<div class=\"mc-panel-head\"><span>Match Record Book (" + fmt + ")</span><button class=\"btn btn-sm\" id=\"btnCloseSidePanel\" type=\"button\">Hide</button></div>"
      + "<div class=\"mc-rec-grid\">"
      + "<div class=\"mc-rec-card\"><b class=\"gold\">Venue Record — " + st.name + "</b>"
      + "<div class=\"muted\" style=\"margin-top:4px;line-height:1.5;\">City: <b>" + st.city + "</b> (" + st.region + ")<br/>"
      + "Matches Logged: <b>" + st.records.matches + "</b><br/>"
      + "Highest Total: <b class=\"gold\">" + st.records.highestTotal + "</b> (" + st.records.highestTeam + ")<br/>"
      + "Top Scorer: <b class=\"green\">" + st.records.topScorer + "</b></div></div>"
      + "<div class=\"mc-rec-card\"><b class=\"gold\">Head-to-Head (" + session.teamA.code + " vs " + session.teamB.code + " · " + fmt + ")</b>"
      + "<div class=\"muted\" style=\"margin-top:4px;line-height:1.5;\">" + h2hText + "</div></div></div>"
      + "<div class=\"mc-rec-grid\" style=\"margin-top:8px;\">"
      + "<div class=\"mc-rec-card\"><b class=\"gold\">ABRISTAN Top " + fmt + " Run Scorers</b>" + topBatHtml + "</div>"
      + "<div class=\"mc-rec-card\"><b class=\"gold\">ABRISTAN Top " + fmt + " Wicket Takers</b>" + topBowlHtml + "</div>"
      + "</div></div>";
  }

  function buildSidePanelContent(session, appState) {
    if (activePanel === "scorecard") return buildScorecardPanelHTML(session);
    if (activePanel === "commentary") return buildCommentaryPanelHTML(session);
    if (activePanel === "records") return buildRecordsPanelHTML(session, appState);
    return "";
  }

  // ==================== BOWLING PLANNER VALIDATOR ====================
  function validateBowlingPlan(session, inn) {
    const cap = HQ.MatchEngine.getBowlerOverCap(session);
    const counts = {};
    inn.bowlers.forEach((b) => { counts[b.id] = Math.floor(b.balls / 6); });
    const startOver = Math.floor(inn.balls / 6) + 1;
    const endOver = session.format === "TEST" ? Math.min(inn.maxOvers, startOver + 19) : inn.maxOvers;
    const warnings = [];
    let prevId = (inn.lastOverBowlerIdx >= 0 && inn.bowlers[inn.lastOverBowlerIdx]) ? inn.bowlers[inn.lastOverBowlerIdx].id : null;

    for (let ov = startOver; ov <= endOver; ov++) {
      const bid = inn.overPlan[String(ov)];
      if (!bid) continue;
      if (ov === startOver && inn.balls % 6 !== 0) {
        prevId = bid;
        continue;
      }
      if (bid === prevId) warnings.push("Over " + ov + ": Same bowler consecutive over nahi kar sakta!");
      counts[bid] = (counts[bid] || 0) + 1;
      if (counts[bid] > cap) {
        const found = inn.bowlers.find((b) => b.id === bid);
        warnings.push((found ? found.name : bid) + " quota limit (" + cap + " ov) se zyada ho gaya!");
      }
      prevId = bid;
    }
    return { counts, cap, warnings, startOver, endOver };
  }

  function buildPlannerHTML(session, inn, activeBowler, cap) {
    const planInfo = validateBowlingPlan(session, inn);
    const cells = [];
    for (let ov = planInfo.startOver; ov <= planInfo.endOver; ov++) {
      const locked = (ov === planInfo.startOver && inn.balls % 6 !== 0);
      const assignedId = inn.overPlan[String(ov)] || (locked ? activeBowler.id : "");
      const opts = inn.bowlers.map((b) => {
        const sel = assignedId === b.id ? " selected" : "";
        return "<option value=\"" + b.id + "\"" + sel + ">" + b.name + " (" + Math.floor(b.balls / 6) + "/" + cap + ")</option>";
      }).join("");
      cells.push(
        "<div class=\"planner-over-cell\"><label>Over " + ov + (locked ? " (Live)" : "") + "</label>"
        + "<select class=\"planner-sel\" data-over=\"" + ov + "\"" + (locked ? " disabled" : "") + ">"
        + "<option value=\"\">Auto</option>" + opts + "</select></div>"
      );
    }
    const statusBanner = planInfo.warnings.length
      ? "<div class=\"planner-warn\">" + planInfo.warnings.slice(0, 3).join(" · ") + "</div>"
      : "<div class=\"planner-ok\">Plan valid hai — Run Plan dabate hi aapke set kiye hue bowlers ke hisaab se match sim hoga!</div>";

    return "<div class=\"mc-planner-box\">"
      + "<div style=\"display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;\">"
      + "<div><b class=\"gold\" style=\"font-size:0.8rem;\">Over-by-Over Bowling Plan (Overs " + planInfo.startOver + "–" + planInfo.endOver + ")</b>"
      + "<div class=\"muted\">Har over ke liye bowler assign karein (Max " + cap + " ov/bowler, no consecutive overs)</div></div>"
      + "<div style=\"display:flex;gap:5px;flex-wrap:wrap;\">"
      + "<button class=\"btn btn-sm\" id=\"btnAutoFillPlan\" type=\"button\">Auto-Fill Plan</button>"
      + "<button class=\"btn btn-gold btn-sm\" id=\"btnRunBowlingPlan\" type=\"button\">Run Plan (Auto-Sim)</button>"
      + "</div></div>" + statusBanner + "<div class=\"planner-grid\">" + cells.join("") + "</div></div>";
  }

  // ==================== MAIN MATCH CENTRE RENDERER ====================
  async function renderMatchCentre({ container, session, appState, DB, onStateChanged, onMatchFinished, showToast }) {
    if (!container) return;

    if (!session) {
      container.innerHTML = "<div class=\"muted\" style=\"text-align:center;padding:18px;line-height:1.6;\">"
        + "Upar se <b>Format</b>, <b>Opponent</b> aur <b>Host Stadium</b> select karke <b>Start Live International Match</b> dabayein.<br/>"
        + "Live Animated Ground (Ball + Fielder Chase + Batters Running), Batting/Bowling Controls, Auto-Sim (1/10/20/Full) aur Over-by-Over Bowling Planner yahan open hoga.</div>";
      return;
    }

    const kitThumbs = [];
    for (const gs of ["flag", "symbol", "boardLogo"]) {
      const img = await DB.get(DB.globalKey(gs));
      if (img) kitThumbs.push("<div class=\"sb-kit-thumb\" title=\"" + gs + "\"><img src=\"" + img + "\" /></div>");
    }
    for (const fs of ["jersey", "helmet", "bat", "ball"]) {
      const img = await DB.get(DB.formatKey(session.format, fs));
      if (img) kitThumbs.push("<div class=\"sb-kit-thumb\" title=\"" + session.format + " " + fs + "\"><img src=\"" + img + "\" /></div>");
    }
    const kitRowHtml = kitThumbs.length ? ("<div class=\"sb-kit-row\">" + kitThumbs.join("") + "</div>") : "";

    // 1. TOSS DECISION SCREEN
    if (session.status === "TOSS_DECISION") {
      container.innerHTML = "<div class=\"scoreboard\" style=\"text-align:center;padding:18px;\">"
        + "<div class=\"gold\" style=\"font-size:0.85rem;font-weight:800;\">COIN TOSS — " + session.format + "</div>"
        + "<h3 style=\"margin:8px 0 4px;\">ABRISTAN won the toss!</h3>"
        + "<div class=\"muted\" style=\"margin-bottom:12px;\">Venue: <b>" + session.stadium.name + ", " + session.stadium.city + "</b><br/>"
        + "Pitch: Bat " + session.stadium.pitch.batting + "/10 · Pace " + session.stadium.pitch.pace + "/10 · Spin " + session.stadium.pitch.spin + "/10 · Dew " + session.stadium.pitch.dew + "/10</div>"
        + "<div style=\"display:flex;gap:10px;justify-content:center;flex-wrap:wrap;\">"
        + "<button class=\"btn btn-gold\" id=\"btnTossBat\" type=\"button\">Bat First</button>"
        + "<button class=\"btn btn-primary\" id=\"btnTossBowl\" type=\"button\">Bowl First</button>"
        + "</div>" + kitRowHtml + "</div>";

      document.getElementById("btnTossBat").onclick = () => {
        HQ.MatchEngine.startAfterToss(session, "Bat");
        onStateChanged();
        renderMatchCentre({ container, session, appState, DB, onStateChanged, onMatchFinished, showToast });
      };
      document.getElementById("btnTossBowl").onclick = () => {
        HQ.MatchEngine.startAfterToss(session, "Bowl");
        onStateChanged();
        renderMatchCentre({ container, session, appState, DB, onStateChanged, onMatchFinished, showToast });
      };
      return;
    }

    // 2. LIVE OR FINISHED MATCH SCREEN
    const inn = session.innings[session.currentInningsIdx];
    const isFinished = session.status === "FINISHED";
    const isUserBatting = !isFinished && inn.teamCode === "ABR";
    const isUserBowling = !isFinished && inn.bowlTeamCode === "ABR";

    const striker = inn.batters[inn.striker] || inn.batters[0];
    const nonStriker = inn.batters[inn.nonStriker] || inn.batters[1];
    const activeBowler = inn.bowlers[inn.activeBowlerIdx] || inn.bowlers[0];

    const crr = inn.balls > 0 ? (inn.runs / (inn.balls / 6)).toFixed(2) : "0.00";
    let chaseBanner = "";
    if (!isFinished && inn.target !== null) {
      const needRuns = Math.max(0, inn.target - inn.runs);
      const remBalls = Math.max(0, inn.maxBalls - inn.balls);
      const rrr = remBalls > 0 ? (needRuns / (remBalls / 6)).toFixed(2) : "0.00";
      chaseBanner = "<div class=\"mc-chase-bar\"><span>Target: <b class=\"gold\">" + inn.target + "</b></span>"
        + "<span>Need <b class=\"green\">" + needRuns + "</b> off <b>" + remBalls + "</b> balls</span>"
        + "<span>RRR: <b class=\"gold\">" + rrr + "</b></span></div>";
    }

    const last6 = inn.lastBalls.slice(-6);
    const last6Html = last6.length
      ? last6.map((b) => "<span class=\"ball-chip " + b.kind + "\">" + b.label + "</span>").join("")
      : "<span class=\"muted\" style=\"font-size:0.72rem;\">First ball coming up...</span>";

    const firstInn = session.innings[0];
    const secondInn = session.innings[1];
    const team1Name = firstInn ? firstInn.team : session.teamA.name;
    const team1Score = firstInn ? (firstInn.runs + "/" + firstInn.wickets) : "-";
    const team1Overs = firstInn ? (firstInn.oversText + " ov") : "Yet to bat";
    const team2Name = secondInn ? secondInn.team : (firstInn && firstInn.teamCode === session.teamA.code ? session.teamB.name : session.teamA.name);
    const team2Score = secondInn ? (secondInn.runs + "/" + secondInn.wickets) : "-";
    const team2Overs = secondInn ? (secondInn.oversText + " ov") : "Yet to bat";

    let test2ndInnHtml = "";
    if (session.innings.length > 2) {
      const i3 = session.innings[2], i4 = session.innings[3];
      test2ndInnHtml = "<div style=\"text-align:center;font-size:0.74rem;margin-top:5px;\" class=\"gold\">2nd Innings: "
        + i3.team + " " + i3.runs + "/" + i3.wickets + " (" + i3.oversText + ")"
        + (i4 ? (" · " + i4.team + " " + i4.runs + "/" + i4.wickets + " (" + i4.oversText + ")") : "") + "</div>";
    }

    const simRowHtml = "<div class=\"mc-sim-row\"><span class=\"muted\" style=\"font-size:0.7rem;font-weight:700;\">Auto-Sim:</span>"
      + "<button class=\"btn btn-sm\" data-sim=\"1\" type=\"button\">1 Over</button>"
      + "<button class=\"btn btn-sm\" data-sim=\"10\" type=\"button\">10 Overs</button>"
      + "<button class=\"btn btn-sm\" data-sim=\"20\" type=\"button\">20 Overs</button>"
      + "<button class=\"btn btn-primary btn-sm\" data-sim=\"INNINGS\" type=\"button\">Full Innings</button>"
      + "<button class=\"btn btn-green btn-sm\" data-sim=\"MATCH\" type=\"button\">Finish Match</button></div>";

    let controlsHTML = "";
    if (isFinished) {
      controlsHTML = "<div class=\"mc-finish-box\"><div class=\"gold\" style=\"font-size:1rem;font-weight:800;\">" + session.summary + "</div>"
        + "<div class=\"muted\" style=\"margin-top:4px;\">Player of the Match: <b class=\"gold\">" + session.motm + "</b> · All Career Stats, Rankings &amp; Record Book Updated!</div></div>";
    } else if (isUserBatting) {
      const hand = striker.battingHand === "LHB" ? "LHB" : "RHB";
      const shotOptions = HQ.BATTING_SHOT_MAPS[hand].shots.map((s) => {
        const sel = String(selectedShot) === String(s.num) ? " selected" : "";
        return "<option value=\"" + s.num + "\"" + sel + ">#" + s.num + " " + s.name + "</option>";
      }).join("");
      const aggBtns = [["defensive", "Defensive"], ["balanced", "Balanced"], ["attacking", "Attacking"], ["loft", "Loft / Slog"]]
        .map(([k, lbl]) => "<button class=\"pill " + (selectedAgg === k ? "active" : "") + "\" data-agg=\"" + k + "\" type=\"button\">" + lbl + "</button>").join("");

      controlsHTML = "<div class=\"mc-control-box bat-mode\">"
        + "<div class=\"mc-ctrl-title\"><span>BATTING TURN — " + striker.name + " (" + hand + ")</span><span class=\"muted\">Aggression &amp; Shot Control</span></div>"
        + "<div class=\"pill-row\" id=\"mcAggPills\" style=\"margin-bottom:8px;\">" + aggBtns + "</div>"
        + "<div class=\"row-2\" style=\"margin-bottom:8px;\">"
        + "<div class=\"field\" style=\"margin:0;\"><label>Preferred Shot (" + hand + " 360° Map)</label>"
        + "<select id=\"mcShotSelect\"><option value=\"\">Auto (Best Shot)</option>" + shotOptions + "</select></div>"
        + "<div class=\"field\" style=\"margin:0;display:flex;align-items:flex-end;\">"
        + "<button class=\"btn btn-gold\" id=\"btnPlayNextBall\" type=\"button\" style=\"width:100%;height:36px;\">Play Next Ball (Live)</button></div></div>"
        + simRowHtml + "</div>";
    } else if (isUserBowling) {
      const overStart = inn.balls % 6 === 0;
      const cap = HQ.MatchEngine.getBowlerOverCap(session);
      if (!selectedBowlerId || !overStart) selectedBowlerId = activeBowler.id;
      const curBowlObj = inn.bowlers.find((b) => b.id === selectedBowlerId) || activeBowler;

      const bowlOpts = inn.bowlers.map((b, bi) => {
        const ok = !overStart || HQ.MatchEngine.isBowlerEligible(session, inn, bi);
        const sel = b.id === curBowlObj.id ? " selected" : "";
        const dis = ok ? "" : " disabled";
        return "<option value=\"" + b.id + "\"" + sel + dis + ">" + b.name + " · " + b.bowlingStyle + " (" + HQ.MatchEngine.fmtOvers(b.balls) + "/" + cap + ")</option>";
      }).join("");

      const varOpts = (curBowlObj.varList || []).map((v) => {
        const sel = String(selectedVarNum) === String(v.num) ? " selected" : "";
        return "<option value=\"" + v.num + "\"" + sel + ">#" + v.num + " " + v.name + "</option>";
      }).join("");

      const lenBtns = [["yorker", "Yorker"], ["full", "Full"], ["good", "Good"], ["short", "Short"]]
        .map(([k, lbl]) => "<button class=\"pill " + (selectedLength === k ? "active" : "") + "\" data-len=\"" + k + "\" type=\"button\">" + lbl + "</button>").join("");

      const plannerHTML = plannerOpen ? buildPlannerHTML(session, inn, activeBowler, cap) : "";

      controlsHTML = "<div class=\"mc-control-box bowl-mode\">"
        + "<div class=\"mc-ctrl-title\"><span>BOWLING TURN — " + curBowlObj.name + " (" + curBowlObj.bowlingStyle + ")</span>"
        + "<button class=\"btn btn-gold btn-sm\" id=\"btnTogglePlanner\" type=\"button\">" + (plannerOpen ? "Hide Bowling Plan" : "Over-by-Over Plan") + "</button></div>"
        + "<div class=\"row-2\" style=\"margin-bottom:7px;\">"
        + "<div class=\"field\" style=\"margin:0;\"><label>Bowler " + (overStart ? "(Select for New Over)" : "(Mid-Over Locked)") + "</label>"
        + "<select id=\"mcBowlerSelect\"" + (overStart ? "" : " disabled") + ">" + bowlOpts + "</select></div>"
        + "<div class=\"field\" style=\"margin:0;\"><label>Bowling Variation (" + curBowlObj.bowlingStyle + ")</label>"
        + "<select id=\"mcVarSelect\"><option value=\"\">Auto Variation</option>" + varOpts + "</select></div></div>"
        + "<div style=\"display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;\">"
        + "<div class=\"pill-row\" id=\"mcLenPills\" style=\"margin:0;\">" + lenBtns + "</div>"
        + "<button class=\"btn btn-gold\" id=\"btnBowlNextBall\" type=\"button\" style=\"flex:1;min-width:150px;\">Bowl Next Ball (Live)</button></div>"
        + plannerHTML + simRowHtml + "</div>";
    }

    const latestCommText = inn.commentary[0] ? inn.commentary[0].text : "Match is ready! Play Next Ball ya Auto-Sim select karein.";

    container.innerHTML = "<div class=\"scoreboard\">"
      + "<div class=\"sb-top\"><span><b>" + session.format + "</b> · " + session.stadium.name + ", " + session.stadium.city + "</span>"
      + "<span class=\"gold\"><b>" + (isFinished ? session.summary : ("Innings " + (session.currentInningsIdx + 1) + " · CRR " + crr)) + "</b></span></div>"
      + "<div class=\"sb-teams\">"
      + "<div><b>" + team1Name + "</b><div class=\"sb-score\">" + team1Score + "</div><div class=\"sb-meta\">" + team1Overs + "</div></div>"
      + "<div class=\"muted\"><b>VS</b></div>"
      + "<div><b>" + team2Name + "</b><div class=\"sb-score\">" + team2Score + "</div><div class=\"sb-meta\">" + team2Overs + "</div></div></div>"
      + test2ndInnHtml + chaseBanner
      + "<div style=\"text-align:center;font-size:0.72rem;margin-top:5px;\" class=\"muted\">" + session.toss + "</div>"
      + kitRowHtml + "</div>"

      + "<div class=\"mc-live-strip\">"
      + "<div class=\"mc-mini-card\"><div class=\"muted\" style=\"font-size:0.66rem;text-transform:uppercase;\">At The Crease (" + inn.team + ")</div>"
      + "<div style=\"font-size:0.78rem;margin-top:3px;\"><b class=\"gold\">" + striker.name + "*</b> (" + striker.battingHand + ") — <b>" + striker.runs + "</b> (" + striker.balls + ") [" + striker.fours + "x4, " + striker.sixes + "x6]</div>"
      + "<div style=\"font-size:0.74rem;margin-top:2px;\" class=\"muted\">" + nonStriker.name + " (" + nonStriker.battingHand + ") — <b>" + nonStriker.runs + "</b> (" + nonStriker.balls + ")</div></div>"
      + "<div class=\"mc-mini-card\"><div class=\"muted\" style=\"font-size:0.66rem;text-transform:uppercase;\">Current Bowler (" + inn.bowlTeam + ")</div>"
      + "<div style=\"font-size:0.78rem;margin-top:3px;\"><b>" + activeBowler.name + "</b> <span class=\"muted\">(" + activeBowler.bowlingStyle + ")</span></div>"
      + "<div style=\"font-size:0.74rem;margin-top:2px;\"><b class=\"gold\">" + activeBowler.wickets + "/" + activeBowler.runs + "</b> in <b>" + HQ.MatchEngine.fmtOvers(activeBowler.balls) + "</b> ov</div></div></div>"

      + "<div class=\"mc-last6-row\"><span class=\"muted\" style=\"font-size:0.72rem;font-weight:700;\">Last 6 Balls:</span>"
      + "<div class=\"mc-ball-chips\">" + last6Html + "</div></div>"

      + "<div class=\"mc-side-toggles\">"
      + "<button class=\"mc-side-btn " + (activePanel === "scorecard" ? "active" : "") + "\" data-panel=\"scorecard\" type=\"button\">Scorecard</button>"
      + "<button class=\"mc-side-btn " + (activePanel === "commentary" ? "active" : "") + "\" data-panel=\"commentary\" type=\"button\">Commentary</button>"
      + "<button class=\"mc-side-btn " + (activePanel === "records" ? "active" : "") + "\" data-panel=\"records\" type=\"button\">Record Book</button></div>"
      + buildSidePanelContent(session, appState)

      + "<div class=\"mc-arena-grid\">"
      + "<div class=\"svg-stage\" style=\"padding:8px;\">"
      + "<div style=\"font-size:0.74rem;font-weight:800;color:var(--gold);margin-bottom:5px;\">Live 360° Ground &amp; Wagon Wheel (Ball · Fielder Chase · Batters Run)</div>"
      + "<canvas id=\"liveGroundCanvas\" style=\"width:100%;max-width:360px;height:auto;border-radius:10px;display:block;margin:0 auto;\"></canvas>"
      + "<div class=\"legend-row\"><span><i class=\"legend-dot\" style=\"background:#facc15;\"></i>6 Runs</span>"
      + "<span><i class=\"legend-dot\" style=\"background:#38bdf8;\"></i>4 Runs</span>"
      + "<span><i class=\"legend-dot\" style=\"background:#4ade80;\"></i>1-3 Runs</span>"
      + "<span><i class=\"legend-dot\" style=\"background:#ef4444;\"></i>Wicket</span></div></div>"
      + "<div>" + controlsHTML
      + "<div class=\"mc-latest-comm\"><div class=\"muted\" style=\"font-size:0.68rem;font-weight:700;margin-bottom:3px;\">LATEST BALL COMMENTARY</div>"
      + "<div style=\"font-size:0.77rem;line-height:1.45;\">" + latestCommText + "</div></div></div></div>";

    // Draw initial ground state
    const canvas = document.getElementById("liveGroundCanvas");
    drawLiveGround(canvas, inn, (currentAnimState && currentAnimState.inn === inn) ? currentAnimState : null);

    // Bind 3 Expandable Side Panels
    container.querySelectorAll(".mc-side-btn").forEach((btn) => {
      btn.onclick = () => {
        const p = btn.dataset.panel;
        activePanel = activePanel === p ? null : p;
        renderMatchCentre({ container, session, appState, DB, onStateChanged, onMatchFinished, showToast });
      };
    });
    const closeSide = document.getElementById("btnCloseSidePanel");
    if (closeSide) {
      closeSide.onclick = () => {
        activePanel = null;
        renderMatchCentre({ container, session, appState, DB, onStateChanged, onMatchFinished, showToast });
      };
    }

    async function afterAction(lastEv, animateNow) {
      const curInn = session.innings[session.currentInningsIdx];
      if (session.status === "FINISHED" && !session.recorded) {
        session.recorded = true;
        onMatchFinished(HQ.MatchEngine.toRecordableResult(session));
      } else {
        onStateChanged();
      }
      await renderMatchCentre({ container, session, appState, DB, onStateChanged, onMatchFinished, showToast });
      if (animateNow && lastEv && !lastEv.skipped) {
        startGroundAnimation(curInn, lastEv);
      }
    }

    // Bind Batting Controls
    container.querySelectorAll("#mcAggPills .pill").forEach((b) => {
      b.onclick = () => {
        selectedAgg = b.dataset.agg;
        container.querySelectorAll("#mcAggPills .pill").forEach((x) => x.classList.toggle("active", x.dataset.agg === selectedAgg));
      };
    });
    const shotSel = document.getElementById("mcShotSelect");
    if (shotSel) shotSel.onchange = (e) => { selectedShot = e.target.value; };
    const btnPlayBall = document.getElementById("btnPlayNextBall");
    if (btnPlayBall) {
      btnPlayBall.onclick = () => {
        const ev = HQ.MatchEngine.playBall(session, {
          aggression: selectedAgg,
          shotNum: selectedShot ? Number(selectedShot) : null
        });
        afterAction(ev, true);
      };
    }

    // Bind Bowling Controls
    const bowlSel = document.getElementById("mcBowlerSelect");
    if (bowlSel) {
      bowlSel.onchange = (e) => {
        selectedBowlerId = e.target.value;
        selectedVarNum = "";
        renderMatchCentre({ container, session, appState, DB, onStateChanged, onMatchFinished, showToast });
      };
    }
    const varSel = document.getElementById("mcVarSelect");
    if (varSel) varSel.onchange = (e) => { selectedVarNum = e.target.value; };
    container.querySelectorAll("#mcLenPills .pill").forEach((b) => {
      b.onclick = () => {
        selectedLength = b.dataset.len;
        container.querySelectorAll("#mcLenPills .pill").forEach((x) => x.classList.toggle("active", x.dataset.len === selectedLength));
      };
    });
    const btnBowlBall = document.getElementById("btnBowlNextBall");
    if (btnBowlBall) {
      btnBowlBall.onclick = () => {
        const ev = HQ.MatchEngine.playBall(session, {
          bowlerId: selectedBowlerId || null,
          variationNum: selectedVarNum ? Number(selectedVarNum) : null,
          length: selectedLength
        });
        afterAction(ev, true);
      };
    }

    // Bind Over-by-Over Bowling Planner
    const btnTogglePlanner = document.getElementById("btnTogglePlanner");
    if (btnTogglePlanner) {
      btnTogglePlanner.onclick = () => {
        plannerOpen = !plannerOpen;
        renderMatchCentre({ container, session, appState, DB, onStateChanged, onMatchFinished, showToast });
      };
    }
    const btnAutoFill = document.getElementById("btnAutoFillPlan");
    if (btnAutoFill) {
      btnAutoFill.onclick = () => {
        HQ.MatchEngine.autoFillBowlingPlan(session);
        onStateChanged();
        showToast("Smart Over-by-Over Bowling Plan set ho gaya!");
        renderMatchCentre({ container, session, appState, DB, onStateChanged, onMatchFinished, showToast });
      };
    }
    container.querySelectorAll(".planner-sel").forEach((sel) => {
      sel.onchange = (e) => {
        inn.overPlan[String(sel.dataset.over)] = e.target.value;
        onStateChanged();
        renderMatchCentre({ container, session, appState, DB, onStateChanged, onMatchFinished, showToast });
      };
    });
    const btnRunPlan = document.getElementById("btnRunBowlingPlan");
    if (btnRunPlan) {
      btnRunPlan.onclick = () => {
        const res = HQ.MatchEngine.simOvers(session, "INNINGS", { stopAtInningsEnd: true });
        showToast("Bowling Plan executed (" + res.ballsSimulated + " balls simulated)!");
        afterAction(res.lastEvent, true);
      };
    }

    // Bind Auto-Sim Buttons
    container.querySelectorAll(".mc-sim-row button[data-sim]").forEach((btn) => {
      btn.onclick = () => {
        const mode = btn.dataset.sim;
        const count = (mode === "INNINGS" || mode === "MATCH") ? mode : Number(mode);
        const res = HQ.MatchEngine.simOvers(session, count, {
          stopAtInningsEnd: mode !== "MATCH",
          ballOpts: isUserBatting ? { aggression: selectedAgg } : {}
        });
        afterAction(res.lastEvent, mode === "1");
      };
    });
  }

  window.AbristanHQ.LiveMatchUI = {
    render: renderMatchCentre,
    resetUI() {
      activePanel = null;
      plannerOpen = false;
      currentAnimState = null;
      if (animFrameId) { cancelAnimationFrame(animFrameId); animFrameId = null; }
    }
  };
})();
