// ABRISTAN Cricket HQ — Live Match Engine v2.1 (Pre-Match H2H, Fixed Auto-Sim, Weak Points, Bat Types, Doesn't Bowl Support)

let LIVE_MATCH = null;
let autoSimTimer = null;

function getH2HKey(t1, t2, fmt) {
  const pair = [t1, t2].sort().join("_");
  return `${pair}_${fmt}`;
}

function getTeamXI(code, customIds = null) {
  if (customIds && customIds.length >= 11) {
    return customIds.slice(0, 11).map(id => STATE.players.find(p => p.id === id)).filter(Boolean);
  }
  if (code === "ABR") {
    return STATE.playingXI.map(id => STATE.players.find(p => p.id === id)).filter(Boolean);
  }
  return STATE.players.filter(p => p.nation === code).slice(0, 11);
}

function startMatchFlow({ title, teamA, teamB, format, venue, onComplete, squadA = null, squadB = null }) {
  stopAutoSim();
  const maxOvers = format === "T10" ? 10 : (format === "T20" ? 20 : (format === "ODI" ? 50 : 90));
  const xiA = getTeamXI(teamA, squadA);
  const xiB = getTeamXI(teamB, squadB);

  LIVE_MATCH = {
    title, teamA, teamB, format, venue, maxOvers, onComplete,
    xiA, xiB,
    stage: "prematch",
    tossWinner: null,
    batFirst: null,
    innings: [],
    currInn: 0,
    userBatPlan: "Balanced",
    userBowlPlan: "Standard",
    fieldSpread: 3,
    aiEnabled: true,
    aiPrompt: null,
    aiBoost: 0,
    autoSimRunning: false,
    pausedForAI: false,
    lastAnim: null,
    showScorecard: false,
    viewMode: "3d",
    showBowlPlan: false,
    bowlingPlan: {},
    autoSimStopMode: "innings"
  };

  document.getElementById("match-modal-title").textContent = `🏏 ${title} (${format})`;
  document.getElementById("match-modal").classList.remove("hidden");
  renderLiveMatchUI();
}

function renderPreMatchScreen() {
  const m = LIVE_MATCH;
  const hKey = getH2HKey(m.teamA, m.teamB, m.format);
  const rec = STATE.h2h[hKey] || { m: 0, wA: 0, wB: 0, t: 0 };
  const cap = STATE.players.find(p => p.id === STATE.captainId);

  return `
    <div class="card">
      <div class="card-title">📊 Head-to-Head Record (${m.teamA} vs ${m.teamB} — ${m.format})</div>
      <div class="grid-3">
        <div class="stat-box"><div class="stat-val">${rec.m}</div><div class="stat-lbl">Played</div></div>
        <div class="stat-box"><div class="stat-val">${rec.wA} - ${rec.wB}</div><div class="stat-lbl">${m.teamA} - ${m.teamB}</div></div>
        <div class="stat-box"><div class="stat-val">${rec.t}</div><div class="stat-lbl">Tied/NR</div></div>
      </div>
      <div class="player-meta" style="margin-top:8px;">🏟️ Venue: <strong>${m.venue}</strong> • Captain: <strong>${cap ? cap.name : 'Salman Khan'} (C)</strong></div>
    </div>

    <div class="card" style="text-align:center;">
      <div class="card-title" style="justify-content:center;">🪙 Coin Toss</div>
      <p class="player-meta" style="margin-bottom:10px;">Call Heads or Tails to decide Batting or Bowling first.</p>
      <div class="grid-2">
        <button class="btn btn-gold" onclick="doCoinToss('Heads')">🪙 Call Heads</button>
        <button class="btn btn-blue" onclick="doCoinToss('Tails')">🪙 Call Tails</button>
      </div>
    </div>
  `;
}

function doCoinToss(call) {
  const m = LIVE_MATCH;
  const userWon = Math.random() < 0.55;
  m.tossWinner = userWon ? m.teamA : m.teamB;
  if (userWon) {
    document.getElementById("match-modal-body").innerHTML = `
      <div class="card" style="text-align:center;">
        <div class="card-title" style="justify-content:center;">🎉 ${m.teamA} Won the Toss!</div>
        <div class="grid-2" style="margin-top:10px;">
          <button class="btn" onclick="beginInnings('${m.teamA}','${m.teamB}')">🏏 Bat First</button>
          <button class="btn btn-blue" onclick="beginInnings('${m.teamB}','${m.teamA}')">⚾ Bowl First</button>
        </div>
      </div>`;
  } else {
    const oppBat = Math.random() < 0.5;
    showToast(`${m.teamB} won toss & chose to ${oppBat ? 'Bat' : 'Bowl'}!`);
    beginInnings(oppBat ? m.teamB : m.teamA, oppBat ? m.teamA : m.teamB);
  }
}

function getEligibleBowlers(bowlXI) {
  const realBowlers = bowlXI.filter(p => p.bowlSub && p.bowlSub !== "Doesn't Bowl");
  return realBowlers.length >= 2 ? realBowlers : bowlXI.slice(-5);
}

function makeInnings(batTeam, bowlTeam, batXI, bowlXI) {
  const useBowlers = getEligibleBowlers(bowlXI);
  return {
    batTeam, bowlTeam,
    runs: 0, wkts: 0, balls: 0,
    strikerIdx: 0, nonStrikerIdx: 1, nextBatIdx: 2,
    currBowlerId: useBowlers[0].id,
    batCard: batXI.map(p => ({ id: p.id, name: p.name, runs: 0, balls: 0, fours: 0, sixes: 0, out: false, dismissal: "" })),
    bowlCard: bowlXI.map(p => ({ id: p.id, name: p.name, bowlSub: p.bowlSub || "Doesn't Bowl", runs: 0, balls: 0, wkts: 0 })),
    partnerships: [{ p1: batXI[0].name, p2: batXI[1].name, runs: 0, balls: 0 }],
    overRuns: [],
    currOverRuns: 0,
    ballLog: []
  };
}

function beginInnings(batFirst, bowlFirst) {
  const m = LIVE_MATCH;
  m.stage = "live";
  const xiBat1 = batFirst === m.teamA ? m.xiA : m.xiB;
  const xiBowl1 = bowlFirst === m.teamA ? m.xiA : m.xiB;
  m.innings = [makeInnings(batFirst, bowlFirst, xiBat1, xiBowl1)];
  m.currInn = 0;
  renderLiveMatchUI();
}

function getPlayerObj(id) {
  return STATE.players.find(p => p.id === id);
}

function renderLiveMatchUI() {
  const body = document.getElementById("match-modal-body");
  if (!LIVE_MATCH) return;
  if (LIVE_MATCH.stage === "prematch") {
    body.innerHTML = renderPreMatchScreen();
    return;
  }

  const m = LIVE_MATCH;
  const inn = m.innings[m.currInn];
  const striker = inn.batCard[inn.strikerIdx];
  const nonStriker = inn.batCard[inn.nonStrikerIdx];
  const bowler = inn.bowlCard.find(b => b.id === inn.currBowlerId) || inn.bowlCard[0];
  const sObj = getPlayerObj(striker.id);
  const bObj = getPlayerObj(bowler.id);
  const fmtKey = m.format;
  const sCareer = sObj?.stats?.[fmtKey] || { runs: 0, fours: 0, sixes: 0 };
  const bCareer = bObj?.stats?.[fmtKey] || { wkts: 0, w5: 0 };

  const target = m.currInn === 1 ? m.innings[0].runs + 1 : null;
  const ballsLeft = m.maxOvers * 6 - inn.balls;
  const rrr = target && ballsLeft > 0 ? (((target - inn.runs) / ballsLeft) * 6).toFixed(2) : null;
  const userIsBatting = inn.batTeam === "ABR";

  const trapActive = !userIsBatting && (m.userBowlPlan === sObj?.batWeakPoint);
  const exploitActive = userIsBatting && (m.userBatPlan === bObj?.bowlWeakPoint);
  const dropdownBowlers = inn.bowlCard.filter(bw => bw.bowlSub !== "Doesn't Bowl");
  const finalBowlerList = dropdownBowlers.length > 0 ? dropdownBowlers : inn.bowlCard;

  body.innerHTML = `
    <div class="card" style="background:linear-gradient(135deg,#0f172a,#1e293b);">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <div>
          <div style="font-size:22px;font-weight:900;color:#34d399;">${inn.batTeam} ${inn.runs}/${inn.wkts}</div>
          <div class="player-meta">Overs: ${Math.floor(inn.balls/6)}.${inn.balls%6} / ${m.maxOvers} ${target ? `• Target: ${target} (RRR: ${rrr})` : ''}</div>
        </div>
        <div style="text-align:right;">
          <button class="btn-sm btn-purple" onclick="LIVE_MATCH.showScorecard=!LIVE_MATCH.showScorecard;renderLiveMatchUI()">📊 ${m.showScorecard ? 'Hide' : 'Pro'} Scorecard</button>
        </div>
      </div>
    </div>

    ${m.showScorecard ? renderProScorecardHTML(m) : ''}

    <div class="ground-wrap" style="padding:8px;">
      <div style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap;margin-bottom:6px;width:100%;">
        <button class="sub-btn ${m.viewMode==='3d'&&C3D.camMode==='broadcast'?'active':''}" onclick="switchMatchCamera('3d','broadcast')">🎥 3D TV</button>
        <button class="sub-btn ${m.viewMode==='3d'&&C3D.camMode==='batsman'?'active':''}" onclick="switchMatchCamera('3d','batsman')">🏏 Batsman</button>
        <button class="sub-btn ${m.viewMode==='3d'&&C3D.camMode==='aerial'?'active':''}" onclick="switchMatchCamera('3d','aerial')">🚁 Aerial</button>
        <button class="sub-btn ${m.viewMode==='2d'?'active':''}" onclick="switchMatchCamera('2d','2d')">📡 2D Radar</button>
      </div>
      ${m.viewMode === '3d'
        ? `<div id="ground-3d-wrap" style="width:100%;max-width:360px;height:240px;position:relative;border-radius:10px;overflow:hidden;border:1px solid #334155;background:#0b192c;"></div>`
        : `<canvas id="ground-canvas" width="320" height="220"></canvas>`
      }
      <div style="display:flex;align-items:center;gap:8px;width:100%;max-width:340px;margin-top:6px;">
        <span style="font-size:11px;color:#d1fae5;">Field: Attack</span>
        <input type="range" min="1" max="5" value="${m.fieldSpread}" style="margin:0;flex:1;" oninput="onFieldSpreadChange(this.value)">
        <span style="font-size:11px;color:#d1fae5;">Defend</span>
      </div>
    </div>

    ${m.aiPrompt ? `
      <div class="ai-card">
        <div style="font-weight:800;color:#c7d2fe;margin-bottom:4px;">🧠 AI Captain Advice (${m.aiPrompt.situation})</div>
        <div style="font-size:12px;margin-bottom:8px;">${m.aiPrompt.msg}</div>
        <div class="grid-2">
          <button class="btn-sm btn" onclick="respondAI(true)">✅ Accept Plan (+5% Boost)</button>
          <button class="btn-sm btn-danger" onclick="respondAI(false)">❌ Reject (My Call)</button>
        </div>
      </div>
    ` : ''}

    <div class="grid-2">
      <div class="card" style="margin-bottom:8px;">
        <div class="player-meta">🏏 Striker (${sObj?.batType || 'Balanced'})</div>
        <div class="player-name" onclick="openPlayerProfile('${striker.id}')">${striker.name}* — ${striker.runs} (${striker.balls})</div>
        <div class="player-meta">${fmtKey} Career: ${sCareer.runs}R • ${sCareer.fours}x4 • ${sCareer.sixes}x6</div>
        <div style="margin-top:4px;"><span class="pill pill-warn">Weak: ${sObj?.batWeakPoint || 'None'}</span></div>
        <div class="player-meta" style="margin-top:4px;">Non-Striker: ${nonStriker.name} ${nonStriker.runs}(${nonStriker.balls})</div>
      </div>
      <div class="card" style="margin-bottom:8px;">
        <div class="player-meta">⚾ Active Bowler</div>
        <div class="player-name" onclick="openPlayerProfile('${bowler.id}')">${bowler.name} (${bowler.wkts}/${bowler.runs})</div>
        <div class="player-meta">${bObj?.bowlSub || ''} • ${fmtKey}: ${bCareer.wkts}W (${bCareer.w5}x5W)</div>
        <div style="margin-top:4px;"><span class="pill pill-ok">Weak: ${bObj?.bowlWeakPoint || 'None'}</span></div>
      </div>
    </div>

    ${m.stage === "finished" ? `
      <div class="card" style="text-align:center;border-color:var(--gold);">
        <div style="font-size:16px;font-weight:800;color:var(--gold);margin-bottom:8px;">🏆 ${m.resultText}</div>
        <button class="btn" onclick="closeMatchModal()">✅ Save & Return</button>
      </div>
    ` : `
      <div class="card">
        ${userIsBatting ? `
          <label>🎯 Batting Shot Plan ${exploitActive ? '<span class="pill pill-ok">💥 EXPLOIT ACTIVE! (+Runs)</span>' : ''}</label>
          <select onchange="LIVE_MATCH.userBatPlan=this.value;renderLiveMatchUI()">
            <option value="Balanced" ${m.userBatPlan==='Balanced'?'selected':''}>Balanced</option>
            <option value="Aggressive" ${m.userBatPlan==='Aggressive'?'selected':''}>Aggressive</option>
            <option value="Defensive" ${m.userBatPlan==='Defensive'?'selected':''}>Defensive</option>
            ${BOWL_WEAKNESSES.map(w => `<option value="${w}" ${m.userBatPlan===w?'selected':''}>Target: ${w}</option>`).join("")}
          </select>
        ` : `
          <label>⚾ Select Bowler (Only Eligible Bowlers)</label>
          <select onchange="LIVE_MATCH.innings[LIVE_MATCH.currInn].currBowlerId=this.value;renderLiveMatchUI()">
            ${finalBowlerList.map(bw => `
              <option value="${bw.id}" ${bw.id===inn.currBowlerId?'selected':''}>${bw.name} (${bw.bowlSub}) — ${Math.floor(bw.balls/6)}.${bw.balls%6} ov, ${bw.wkts}/${bw.runs}</option>
            `).join("")}
          </select>
          <label>🎯 Bowling Trap Plan ${trapActive ? '<span class="pill pill-warn">🔥 TRAP SET! (+Wkt)</span>' : ''}</label>
          <select onchange="LIVE_MATCH.userBowlPlan=this.value;renderLiveMatchUI()">
            <option value="Standard" ${m.userBowlPlan==='Standard'?'selected':''}>Standard Line & Length</option>
            ${BAT_WEAKNESSES.map(w => `<option value="${w}" ${m.userBowlPlan===w?'selected':''}>Trap: ${w}</option>`).join("")}
          </select>
        `}

        ${!userIsBatting ? `
          <div style="margin:8px 0;padding:8px;background:var(--card-alt);border:1px solid var(--border);border-radius:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:12px;">📋 10-Over Bowling Plan (${Object.keys(m.bowlingPlan).length} Assigned)</strong>
              <div style="display:flex;gap:4px;">
                <button class="btn-sm btn-blue" onclick="autoFillBowlingPlan()">⚡ Auto-Fill</button>
                <button class="btn-sm btn-outline" onclick="LIVE_MATCH.showBowlPlan=!LIVE_MATCH.showBowlPlan;renderLiveMatchUI()">${m.showBowlPlan ? 'Hide' : 'Assign Overs'}</button>
              </div>
            </div>
            ${m.showBowlPlan ? `
              <div class="grid-2" style="margin-top:8px;max-height:210px;overflow-y:auto;">
                ${Array.from({ length: Math.min(10, m.maxOvers) }, (_, oi) => {
                  const ovNum = oi + 1;
                  const currOv = Math.floor(inn.balls / 6) + 1;
                  const done = ovNum < currOv;
                  return `
                    <div style="font-size:11px;">
                      <label style="margin:0 0 2px 0;color:${ovNum===currOv?'#34d399':'var(--muted)'};">Over ${ovNum} ${ovNum===currOv?'(Live)':(done?'✓':'')}</label>
                      <select style="margin:0;padding:4px;font-size:11px;" ${done?'disabled':''} onchange="setOverBowlerPlan(${ovNum}, this.value)">
                        <option value="">-- Auto --</option>
                        ${finalBowlerList.map(bw => `<option value="${bw.id}" ${m.bowlingPlan[ovNum]===bw.id?'selected':''}>${bw.name.split(' ')[0]} (${bw.bowlSub.split(' ')[0]})</option>`).join("")}
                      </select>
                    </div>`;
                }).join("")}
              </div>
            ` : ''}
          </div>
        ` : ''}

        <div style="margin:8px 0 6px 0;">
          <label style="margin-bottom:3px;">⏱️ Auto-Sim Stop Option</label>
          <select onchange="LIVE_MATCH.autoSimStopMode=this.value;renderLiveMatchUI()" style="margin-bottom:4px;">
            <option value="innings" ${m.autoSimStopMode==='innings'?'selected':''}>🏁 End of Innings (Jab tak Inning khatam na ho)</option>
            <option value="over" ${m.autoSimStopMode==='over'?'selected':''}>1️⃣ Stop After 1 Over</option>
            <option value="wicket" ${m.autoSimStopMode==='wicket'?'selected':''}>☝️ Stop On Wicket</option>
            <option value="plan" ${m.autoSimStopMode==='plan'?'selected':''}>📋 Stop After Assigned Overs (${Math.max(1, ...Object.keys(m.bowlingPlan).map(Number), 0)} ov)</option>
          </select>
        </div>

        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
          <button class="btn" style="flex:1;" onclick="playBall()">⚾ Play Ball</button>
          <button class="btn btn-blue" style="flex:1;" onclick="playOver()">⏩ 1 Over</button>
          <button class="btn ${m.autoSimRunning ? 'btn-danger' : 'btn-gold'}" style="flex:1;" onclick="toggleAutoSim()">${m.autoSimRunning ? '⏸ Pause Sim' : '⚡ Auto-Sim'}</button>
          <button class="btn-sm btn-outline" onclick="LIVE_MATCH.aiEnabled=!LIVE_MATCH.aiEnabled;renderLiveMatchUI()">🤖 AI: ${m.aiEnabled?'ON':'OFF'}</button>
        </div>
      </div>
    `}
  `;

  if (m.viewMode === "3d" && typeof C3D !== "undefined" && typeof THREE !== "undefined") {
    C3D.mount("ground-3d-wrap", m);
    if (m.lastAnim && m._trigger3DAnim) {
      m._trigger3DAnim = false;
      C3D.playBallAnimation(m.lastAnim, m.autoSimRunning);
    }
  } else {
    draw2DGround(m.lastAnim);
  }
}

function switchMatchCamera(viewMode, camMode) {
  if (!LIVE_MATCH) return;
  LIVE_MATCH.viewMode = viewMode;
  if (viewMode === "3d" && typeof C3D !== "undefined") {
    C3D.setCameraMode(camMode);
  }
  renderLiveMatchUI();
}

function onFieldSpreadChange(val) {
  if (!LIVE_MATCH) return;
  LIVE_MATCH.fieldSpread = Number(val);
  if (LIVE_MATCH.viewMode === "3d" && typeof C3D !== "undefined") {
    C3D.syncMatchActors(LIVE_MATCH);
  } else {
    draw2DGround(LIVE_MATCH.lastAnim);
  }
}

function triggerAICheck() {
  const m = LIVE_MATCH;
  if (!m || !m.aiEnabled || m.aiPrompt || m.stage !== "live") return false;
  if (m.autoSimRunning && m.autoSimStopMode === "innings") return false;
  const inn = m.innings[m.currInn];
  const target = m.currInn === 1 ? m.innings[0].runs + 1 : null;
  const ballsLeft = m.maxOvers * 6 - inn.balls;
  const rrr = target && ballsLeft > 0 ? ((target - inn.runs) / ballsLeft) * 6 : 0;

  if (inn.balls > 0 && inn.balls % 18 === 0) {
    if (rrr > 8.5) {
      m.aiPrompt = { situation: "High Required Rate", msg: `RRR is ${rrr.toFixed(1)}. Recommend switching to Aggressive / Bowler Weak-Point Exploit!` };
    } else if (inn.wkts >= 3 && inn.balls < m.maxOvers * 3) {
      m.aiPrompt = { situation: "Early Collapse", msg: `${inn.wkts} wickets down early. Recommend stabilizing partnership for 2 overs.` };
    } else if (ballsLeft <= 24) {
      m.aiPrompt = { situation: "Death Overs", msg: `Final overs! Recommend Yorker/Slower Trap or Power Hitting.` };
    } else {
      return false;
    }
    if (m.autoSimRunning) {
      m.pausedForAI = true;
      clearTimeout(autoSimTimer);
    }
    renderLiveMatchUI();
    return true;
  }
  return false;
}

function respondAI(accepted) {
  const m = LIVE_MATCH;
  if (!m) return;
  m.aiBoost = accepted ? 0.05 : 0;
  m.aiPrompt = null;
  showToast(accepted ? "AI Plan Accepted (+5% Confidence)!" : "Rejected — Playing Your Call!");
  renderLiveMatchUI();
  if (m.pausedForAI && m.autoSimRunning) {
    m.pausedForAI = false;
    scheduleNextAutoSimBall();
  }
}

function playBall(fromAuto = false) {
  const m = LIVE_MATCH;
  if (!m || m.stage !== "live") return;
  if (m.aiPrompt) return;

  const inn = m.innings[m.currInn];
  const striker = inn.batCard[inn.strikerIdx];
  const bowler = inn.bowlCard.find(b => b.id === inn.currBowlerId) || inn.bowlCard[0];
  const sObj = getPlayerObj(striker.id);
  const bObj = getPlayerObj(bowler.id);

  const userIsBatting = inn.batTeam === "ABR";
  const trapActive = !userIsBatting && (m.userBowlPlan === sObj?.batWeakPoint);
  const exploitActive = userIsBatting && (m.userBatPlan === bObj?.bowlWeakPoint);

  // Batting Type (Radical / Brute / Balanced / Defensive) modifiers
  const bType = sObj?.batType || "Balanced";
  let typeRunMod = 0, typeWktMod = 0;
  if (bType === "Brute")     { typeRunMod = 0.08;  typeWktMod = 0.008; }
  if (bType === "Radical")   { typeRunMod = 0.06;  typeWktMod = 0.005; }
  if (bType === "Defensive") { typeRunMod = -0.05; typeWktMod = -0.008; }

  let wktChance = 0.028 + typeWktMod;
  if (trapActive) wktChance += 0.055;
  if (m.userBatPlan === "Aggressive") wktChance += 0.015;
  if (m.userBatPlan === "Defensive") wktChance -= 0.012;
  wktChance = Math.max(0.01, wktChance);

  m._lastBallWicket = false;
  m._lastBallInningsEnded = false;
  const roll = Math.random();
  inn.balls++;
  striker.balls++;
  bowler.balls++;
  const currPart = inn.partnerships[inn.partnerships.length - 1];
  currPart.balls++;

  if (roll < wktChance) {
    inn.wkts++;
    m._lastBallWicket = true;
    bowler.wkts++;
    striker.out = true;
    const isCatch = Math.random() < 0.65;
    striker.dismissal = isCatch ? `c Fielder b ${bowler.name}` : `b ${bowler.name}`;
    inn.ballLog.push("W");
    m.lastAnim = { type: isCatch ? "catch" : "wicket", runs: 0 }; m._trigger3DAnim = true;

    if (inn.wkts < 10 && inn.nextBatIdx < inn.batCard.length) {
      inn.strikerIdx = inn.nextBatIdx++;
      inn.partnerships.push({ p1: inn.batCard[inn.strikerIdx].name, p2: inn.batCard[inn.nonStrikerIdx].name, runs: 0, balls: 0 });
    }
  } else {
    const runRoll = Math.random() + typeRunMod + (exploitActive ? 0.14 : 0) + (m.aiBoost || 0) + (m.userBatPlan === "Aggressive" ? 0.08 : 0);
    let runs = 0;
    if (runRoll > 0.94) runs = 6;
    else if (runRoll > 0.80) runs = 4;
    else if (runRoll > 0.70) runs = 2;
    else if (runRoll > 0.42) runs = 1;
    else runs = 0;

    inn.runs += runs;
    inn.currOverRuns += runs;
    striker.runs += runs;
    bowler.runs += runs;
    currPart.runs += runs;
    if (runs === 4) striker.fours++;
    if (runs === 6) striker.sixes++;
    inn.ballLog.push(String(runs));
    m.lastAnim = { type: runs === 6 ? "six" : (runs === 4 ? "four" : "run"), runs, angle: Math.random() * Math.PI * 2 }; m._trigger3DAnim = true;

    if (runs % 2 === 1) {
      const tmp = inn.strikerIdx; inn.strikerIdx = inn.nonStrikerIdx; inn.nonStrikerIdx = tmp;
    }
  }

  m._lastBallOverEnded = false;
  if (inn.balls % 6 === 0) {
    m._lastBallOverEnded = true;
    inn.overRuns.push(inn.currOverRuns);
    inn.currOverRuns = 0;
    const tmp = inn.strikerIdx; inn.strikerIdx = inn.nonStrikerIdx; inn.nonStrikerIdx = tmp;
    const nextOverNum = Math.floor(inn.balls / 6) + 1;
    const plannedId = (inn.batTeam !== "ABR") ? m.bowlingPlan[nextOverNum] : null;
    if (plannedId && inn.bowlCard.some(bw => bw.id === plannedId)) {
      inn.currBowlerId = plannedId;
    } else {
      const eligible = inn.bowlCard.filter(bw => bw.bowlSub !== "Doesn't Bowl");
      const pool = eligible.length >= 2 ? eligible : inn.bowlCard.slice(-5);
      const nextB = pool[Math.floor(inn.balls / 6) % pool.length];
      if (nextB) inn.currBowlerId = nextB.id;
    }
  }

  const target = m.currInn === 1 ? m.innings[0].runs + 1 : null;
  const innOver = inn.wkts >= 10 || inn.balls >= m.maxOvers * 6 || (target && inn.runs >= target);

  if (innOver) {
    if (m.currInn === 0) {
      const xiBat2 = inn.bowlTeam === m.teamA ? m.xiA : m.xiB;
      const xiBowl2 = inn.batTeam === m.teamA ? m.xiA : m.xiB;
      m.innings.push(makeInnings(inn.bowlTeam, inn.batTeam, xiBat2, xiBowl2));
      m.currInn = 1;
      m._lastBallInningsEnded = true;
      m.bowlingPlan = {};
      showToast(`Innings Break! Target: ${inn.runs + 1}`);
    } else {
      finishLiveMatch();
      return;
    }
  }

  if (!fromAuto) {
    if (!triggerAICheck()) renderLiveMatchUI();
  }
}

function playOver() {
  for (let i = 0; i < 6; i++) {
    if (!LIVE_MATCH || LIVE_MATCH.stage !== "live" || LIVE_MATCH.aiPrompt) break;
    playBall(true);
  }
  if (LIVE_MATCH && !triggerAICheck()) renderLiveMatchUI();
}

function toggleAutoSim() {
  if (!LIVE_MATCH || LIVE_MATCH.stage !== "live") return;
  if (LIVE_MATCH.autoSimRunning) {
    stopAutoSim();
    renderLiveMatchUI();
  } else {
    LIVE_MATCH.autoSimRunning = true;
    LIVE_MATCH.pausedForAI = false;
    renderLiveMatchUI();
    scheduleNextAutoSimBall();
  }
}

function setOverBowlerPlan(overNum, bowlerId) {
  if (!LIVE_MATCH) return;
  if (!bowlerId) delete LIVE_MATCH.bowlingPlan[overNum];
  else LIVE_MATCH.bowlingPlan[overNum] = bowlerId;
  const inn = LIVE_MATCH.innings[LIVE_MATCH.currInn];
  const currOv = Math.floor(inn.balls / 6) + 1;
  if (overNum === currOv && inn.balls % 6 === 0 && bowlerId) {
    inn.currBowlerId = bowlerId;
  }
  renderLiveMatchUI();
}

function autoFillBowlingPlan() {
  if (!LIVE_MATCH) return;
  const inn = LIVE_MATCH.innings[LIVE_MATCH.currInn];
  const eligible = inn.bowlCard.filter(bw => bw.bowlSub !== "Doesn't Bowl");
  const pool = eligible.length >= 2 ? eligible : inn.bowlCard.slice(-5);
  const maxPlan = Math.min(10, LIVE_MATCH.maxOvers);
  for (let ov = 1; ov <= maxPlan; ov++) {
    LIVE_MATCH.bowlingPlan[ov] = pool[(ov - 1) % pool.length].id;
  }
  const currOv = Math.floor(inn.balls / 6) + 1;
  if (inn.balls % 6 === 0 && LIVE_MATCH.bowlingPlan[currOv]) {
    inn.currBowlerId = LIVE_MATCH.bowlingPlan[currOv];
  }
  LIVE_MATCH.showBowlPlan = true;
  showToast(`Assigned bowlers for Overs 1–${maxPlan}!`);
  renderLiveMatchUI();
}

function scheduleNextAutoSimBall() {
  clearTimeout(autoSimTimer);
  if (!LIVE_MATCH || !LIVE_MATCH.autoSimRunning || LIVE_MATCH.stage !== "live" || LIVE_MATCH.pausedForAI) return;
  const delay = LIVE_MATCH.autoSimStopMode === "innings"
    ? (LIVE_MATCH.viewMode === "3d" ? 420 : 90)
    : (LIVE_MATCH.viewMode === "3d" ? 800 : 180);

  autoSimTimer = setTimeout(() => {
    if (!LIVE_MATCH || !LIVE_MATCH.autoSimRunning || LIVE_MATCH.stage !== "live") return;
    playBall(true);
    if (!LIVE_MATCH || LIVE_MATCH.stage !== "live") return;

    const mode = LIVE_MATCH.autoSimStopMode || "innings";
    const inn = LIVE_MATCH.innings[LIVE_MATCH.currInn];
    const completedOvers = Math.floor(inn.balls / 6);

    // 1. Always stop cleanly at Innings Break
    if (LIVE_MATCH._lastBallInningsEnded) {
      stopAutoSim();
      renderLiveMatchUI();
      showToast("🏁 Innings Complete! Auto-Sim Stopped.");
      return;
    }
    // 2. Stop on Wicket
    if (mode === "wicket" && LIVE_MATCH._lastBallWicket) {
      stopAutoSim();
      renderLiveMatchUI();
      showToast("☝️ Wicket Fallen! Auto-Sim Paused.");
      return;
    }
    // 3. Stop after 1 Over
    if (mode === "over" && LIVE_MATCH._lastBallOverEnded) {
      stopAutoSim();
      renderLiveMatchUI();
      showToast("1️⃣ Over Complete! Auto-Sim Paused.");
      return;
    }
    // 4. Stop after Assigned Overs (Bowling Plan)
    if (mode === "plan" && LIVE_MATCH._lastBallOverEnded) {
      const plannedNums = Object.keys(LIVE_MATCH.bowlingPlan).map(Number);
      const targetOver = plannedNums.length > 0 ? Math.max(...plannedNums) : 1;
      if (completedOvers >= targetOver) {
        stopAutoSim();
        renderLiveMatchUI();
        showToast(`📋 Assigned ${targetOver} Overs Complete! Auto-Sim Paused.`);
        return;
      }
    }

    if (triggerAICheck()) return;
    renderLiveMatchUI();
    scheduleNextAutoSimBall();
  }, delay);
}

function stopAutoSim() {
  clearTimeout(autoSimTimer);
  if (LIVE_MATCH) {
    LIVE_MATCH.autoSimRunning = false;
    LIVE_MATCH.pausedForAI = false;
  }
}

function finishLiveMatch() {
  stopAutoSim();
  const m = LIVE_MATCH;
  m.stage = "finished";
  const i1 = m.innings[0], i2 = m.innings[1];
  let winner = "TIE";
  if (i2.runs > i1.runs) {
    winner = i2.batTeam;
    m.resultText = `${i2.batTeam} won by ${10 - i2.wkts} wickets`;
  } else if (i1.runs > i2.runs) {
    winner = i1.batTeam;
    m.resultText = `${i1.batTeam} won by ${i1.runs - i2.runs} runs`;
  } else {
    m.resultText = "Match Tied!";
  }

  const hKey = getH2HKey(m.teamA, m.teamB, m.format);
  if (!STATE.h2h[hKey]) STATE.h2h[hKey] = { m: 0, wA: 0, wB: 0, t: 0 };
  STATE.h2h[hKey].m++;
  if (winner === m.teamA) STATE.h2h[hKey].wA++;
  else if (winner === m.teamB) STATE.h2h[hKey].wB++;
  else STATE.h2h[hKey].t++;

  const fmt = m.format;
  m.innings.forEach(inn => {
    inn.batCard.forEach(b => {
      if (b.balls === 0 && !b.out) return;
      const p = getPlayerObj(b.id);
      if (!p) return;
      const st = p.stats[fmt];
      st.m++; st.runs += b.runs; st.balls += b.balls; st.fours += b.fours; st.sixes += b.sixes;
      if (b.runs > st.hs) st.hs = b.runs;
      p.logs.unshift({ date: new Date().toISOString().slice(0,10), match: m.title, fmt, bat: `${b.runs}(${b.balls})`, bowl: "-" });
      if (p.logs.length > 30) p.logs.pop();
    });
    inn.bowlCard.forEach(bw => {
      if (bw.balls === 0) return;
      const p = getPlayerObj(bw.id);
      if (!p) return;
      const st = p.stats[fmt];
      st.wkts += bw.wkts; st.runsConceded += bw.runs;
      if (bw.wkts >= 5) st.w5++;
      if (bw.wkts >= 10) st.w10++;
      if (p.logs[0] && p.logs[0].match === m.title) p.logs[0].bowl = `${bw.wkts}/${bw.runs}`;
      else p.logs.unshift({ date: new Date().toISOString().slice(0,10), match: m.title, fmt, bat: "-", bowl: `${bw.wkts}/${bw.runs}` });
    });
  });

  if (typeof m.onComplete === "function") m.onComplete({ winner, resultText: m.resultText, i1, i2 });
  saveState();
  renderLiveMatchUI();
}

function closeMatchModal() {
  stopAutoSim();
  document.getElementById("match-modal").classList.add("hidden");
  LIVE_MATCH = null;
  refreshAllUI();
}
