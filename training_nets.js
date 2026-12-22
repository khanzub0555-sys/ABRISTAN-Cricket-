// File: training_nets.js (v1.01.17 — Full Team & Playing XI Batch Net Practice + Single Player Nets + Confidence & Form Meters)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  const HQ = window.AbristanHQ;

  let trainScope = "TEAM";         // "TEAM" (All 23 at once) | "XI" (Playing XI 11 at once) | "SINGLE"
  let selectedPlayerId = "ABR01";
  let selectedDrill = "SMART";     // "SMART" (Role-based!) | "BAT" | "BOWL" | "KNOCK" | "FITNESS"
  let selectedCamp = "BASIC";      // "BASIC" (Free) | "PRO" (3M Team / 1M Single — 2x Boost)
  let selectedShotNum = "1";
  let selectedVarNum = "1";

  let sessionActive = false;
  let ballsLeft = 0;
  let sessionLog = [];
  let timingAnimId = null;
  let timingPos = 0.5;
  let timingDir = 1;
  let lastResultText = "";

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, Math.round(v)));
  }

  function formLabelFromScore(score) {
    const s = Number(score) || 0;
    if (s >= 85) return "ON FIRE";
    if (s >= 70) return "HOT";
    if (s >= 35) return "NORMAL";
    return "COLD";
  }

  function isGenuineBowler(p) {
    return !!(p && p.bowlingStyle && p.bowlingStyle !== "None (Non-Bowler)");
  }

  function calcEffectiveMatchBonus(p) {
    const conf = typeof p.confidence === "number" ? p.confidence : 70;
    const fScore = typeof p.formScore === "number" ? p.formScore : 60;
    const fat = typeof p.fatigue === "number" ? p.fatigue : 0;
    const confB = conf >= 90 ? 6 : conf >= 75 ? 4 : conf >= 60 ? 2 : conf >= 40 ? 0 : -4;
    const formB = fScore >= 85 ? 5 : fScore >= 70 ? 3 : fScore >= 35 ? 0 : -4;
    const fatP = fat >= 70 ? -4 : fat >= 45 ? -2 : 0;
    return { conf, fScore, fat, confB, formB, fatP, total: confB + formB + fatP };
  }

  function stopTimingLoop() {
    if (timingAnimId) {
      cancelAnimationFrame(timingAnimId);
      timingAnimId = null;
    }
  }

  function startTimingLoop() {
    stopTimingLoop();
    let lastTs = performance.now();
    function step(now) {
      const cursor = document.getElementById("netTimingCursor");
      if (!cursor || !sessionActive) {
        timingAnimId = null;
        return;
      }
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const speed = selectedCamp === "PRO" ? 1.25 : 1.55;
      timingPos += timingDir * dt * speed;
      if (timingPos >= 1) { timingPos = 1; timingDir = -1; }
      else if (timingPos <= 0) { timingPos = 0; timingDir = 1; }
      cursor.style.left = (timingPos * 100).toFixed(1) + "%";
      timingAnimId = requestAnimationFrame(step);
    }
    timingAnimId = requestAnimationFrame(step);
  }

  function evalTiming() {
    const dist = Math.abs(timingPos - 0.5);
    if (dist <= 0.14) return "PERFECT";
    if (dist <= 0.31) return "GOOD";
    return "POOR";
  }

  function applyDrillToPlayer(player, quality, drillType, mult) {
    const isBowl = isGenuineBowler(player);
    const roleL = ((player.role || "")).toLowerCase();
    const isPureBowl = isBowl && (roleL.includes("fast") || roleL.includes("spin") || roleL === "bowler") && !roleL.includes("all");
    const isAllR = isBowl && roleL.includes("all");

    let effectiveDrill = drillType;
    if (drillType === "SMART") {
      if (isPureBowl) effectiveDrill = "BOWL";
      else if (isAllR) effectiveDrill = "BOTH";
      else effectiveDrill = "BAT";
    }

    let confD = quality === "PERFECT" ? (4 * mult) : quality === "GOOD" ? (2 * mult) : -1;
    let formD = quality === "PERFECT" ? (3 * mult) : quality === "GOOD" ? (2 * mult) : -1;
    let fatD = effectiveDrill === "FITNESS" ? (quality === "PERFECT" ? -10 : -6) : 2;
    let skillUp = "";

    if (effectiveDrill === "BAT" || effectiveDrill === "BOTH") {
      const skKey = String(trainScope === "SINGLE" ? (selectedShotNum || "1") : ((Math.floor(Math.random() * 12)) + 1));
      if (!player.shotSkills) player.shotSkills = {};
      const gain = quality === "PERFECT" ? (1 * mult) : (quality === "GOOD" && Math.random() < 0.4 ? 1 : 0);
      if (gain > 0) {
        player.shotSkills[skKey] = clamp((player.shotSkills[skKey] || player.batSkill || 70) + gain, 20, 99);
        if (Math.random() < (quality === "PERFECT" ? 0.55 : 0.25)) {
          player.batSkill = clamp((player.batSkill || 70) + 1, 20, 99);
          skillUp += "BAT+1 ";
        }
      }
    }

    if ((effectiveDrill === "BOWL" || effectiveDrill === "BOTH") && isBowl) {
      const vKey = String(trainScope === "SINGLE" ? (selectedVarNum || "1") : ((Math.floor(Math.random() * 6)) + 1));
      if (!player.bowlVariations) player.bowlVariations = {};
      const gain = quality === "PERFECT" ? (1 * mult) : (quality === "GOOD" && Math.random() < 0.4 ? 1 : 0);
      if (gain > 0) {
        player.bowlVariations[vKey] = clamp((player.bowlVariations[vKey] || player.bowlSkill || 70) + gain, 20, 99);
        if (Math.random() < (quality === "PERFECT" ? 0.55 : 0.25)) {
          player.bowlSkill = clamp((player.bowlSkill || 70) + 1, 20, 99);
          skillUp += "BWL+1 ";
        }
      }
    }

    if (effectiveDrill === "BOWL" && !isBowl) {
      confD = Math.max(1, Math.floor(confD * 0.6));
      formD = Math.max(1, Math.floor(formD * 0.6));
    }

    if (effectiveDrill === "FITNESS") {
      confD = Math.max(1, quality === "PERFECT" ? (3 * mult) : (2 * mult));
      formD = Math.max(1, quality === "PERFECT" ? (2 * mult) : 1);
      skillUp = "Fit+" + Math.abs(fatD) + "%";
    }

    if (effectiveDrill === "KNOCK") {
      confD = quality === "PERFECT" ? (6 * mult) : quality === "GOOD" ? (3 * mult) : -1;
      formD = quality === "PERFECT" ? (5 * mult) : quality === "GOOD" ? (2 * mult) : -1;
      if (quality === "PERFECT" && Math.random() < 0.35) {
        player.batSkill = clamp((player.batSkill || 70) + 1, 20, 99);
        skillUp += "BAT+1 ";
      }
      if (isBowl && quality === "PERFECT" && Math.random() < 0.35) {
        player.bowlSkill = clamp((player.bowlSkill || 70) + 1, 20, 99);
        skillUp += "BWL+1 ";
      }
    }

    player.confidence = clamp((typeof player.confidence === "number" ? player.confidence : 70) + confD, 0, 100);
    player.formScore = clamp((typeof player.formScore === "number" ? player.formScore : 60) + formD, 0, 100);
    player.form = formLabelFromScore(player.formScore);
    player.fatigue = clamp((typeof player.fatigue === "number" ? player.fatigue : 0) + fatD, 0, 100);
    return { confD, formD, fatD, skillUp: skillUp.trim() };
  }

  function applyDrillToTargetList(targets, quality) {
    const mult = selectedCamp === "PRO" ? 2 : 1;
    let skillUps = 0;
    let totalConf = 0;
    let totalForm = 0;
    targets.forEach((pl) => {
      const r = applyDrillToPlayer(pl, quality, selectedDrill, mult);
      if (r.skillUp) skillUps++;
      totalConf += r.confD;
      totalForm += r.formD;
    });
    const avgC = targets.length ? Math.round(totalConf / targets.length) : 0;
    const avgF = targets.length ? Math.round(totalForm / targets.length) : 0;
    const sgn = (n) => (n >= 0 ? ("+" + n) : String(n));
    const scopeTxt = targets.length === 1 ? targets[0].fullName : (targets.length + " Players");
    const msg = quality + "! [" + scopeTxt + "] Avg Conf " + sgn(avgC) + "% · Form " + sgn(avgF) + "%" + (skillUps ? (" · " + skillUps + " skill upgrades!") : "");
    return { quality, msg };
  }

  function confBarColor(val) {
    if (val >= 85) return "#facc15";
    if (val >= 70) return "#10b981";
    if (val >= 50) return "#38bdf8";
    return "#ef4444";
  }

  function getTargetPlayers(roster, fmt) {
    if (trainScope === "TEAM") return roster;
    if (trainScope === "XI") {
      const xi = roster.filter((p) => p.xiByFormat ? p.xiByFormat[fmt] : p.inXI);
      return xi.length ? xi : roster.slice(0, 11);
    }
    const one = roster.find((p) => p.id === selectedPlayerId) || roster[0];
    return one ? [one] : [];
  }

  function render({ container, state, saveState, showToast, onAfterUpdate }) {
    if (!container) return;
    const cc = state.activeSquadCountry || state.controlledCountry || "ABR";
    const roster = (state.playersByCountry[cc] || []);
    if (!roster.length) {
      container.innerHTML = '<div class="card muted" style="text-align:center;padding:18px;">Is country ka squad khali hai.</div>';
      return;
    }

    const fmt = (state.activeSquadFormat && state.activeSquadFormat !== "ALL") ? state.activeSquadFormat : "ODI";
    let singlePlayer = roster.find((p) => p.id === selectedPlayerId) || roster[0];
    selectedPlayerId = singlePlayer.id;

    const targets = getTargetPlayers(roster, fmt);
    const isSingle = trainScope === "SINGLE";
    const isBowl = isSingle ? isGenuineBowler(singlePlayer) : true;
    if (isSingle && selectedDrill === "BOWL" && !isBowl) selectedDrill = "BAT";

    const avgConf = Math.round(targets.reduce((s, p) => s + (typeof p.confidence === "number" ? p.confidence : 70), 0) / Math.max(1, targets.length));
    const avgForm = Math.round(targets.reduce((s, p) => s + (typeof p.formScore === "number" ? p.formScore : 60), 0) / Math.max(1, targets.length));
    const avgFat = Math.round(targets.reduce((s, p) => s + (typeof p.fatigue === "number" ? p.fatigue : 0), 0) / Math.max(1, targets.length));
    const hotCnt = targets.filter((p) => (p.formScore || 60) >= 70).length;

    const campCost = isSingle ? 1 : 3;
    const hand = singlePlayer.battingHand === "LHB" ? "LHB" : "RHB";
    const shotMap = (HQ.BATTING_SHOT_MAPS && HQ.BATTING_SHOT_MAPS[hand]) ? HQ.BATTING_SHOT_MAPS[hand].shots : [];
    const grp = isBowl && HQ.getBowlingGroup ? HQ.getBowlingGroup(singlePlayer.bowlingStyle) : "NONE";
    const varList = (grp !== "NONE" && HQ.BOWLING_VARIATION_CATALOG && HQ.BOWLING_VARIATION_CATALOG[grp])
      ? HQ.BOWLING_VARIATION_CATALOG[grp].variations : [];

    const playerOpts = roster.map((p, idx) => {
      const xiMark = (p.xiByFormat && p.xiByFormat[fmt]) ? " [XI]" : " [Bench]";
      const confV = typeof p.confidence === "number" ? p.confidence : 70;
      return '<option value="' + p.id + '"' + (p.id === singlePlayer.id ? " selected" : "") + '>'
        + (idx + 1) + '. ' + p.fullName + xiMark + ' — Conf ' + confV + '% · ' + (p.form || "NORMAL") + '</option>';
    }).join("");

    const shotOpts = shotMap.map((s) => {
      const sk = (singlePlayer.shotSkills && singlePlayer.shotSkills[String(s.num)]) || singlePlayer.batSkill || 70;
      return '<option value="' + s.num + '"' + (String(selectedShotNum) === String(s.num) ? " selected" : "") + '>#' + s.num + ' ' + s.name + ' (Sk ' + sk + ')</option>';
    }).join("");

    const varOpts = varList.map((v) => {
      const sk = (singlePlayer.bowlVariations && singlePlayer.bowlVariations[String(v.num)]) || singlePlayer.bowlSkill || 70;
      return '<option value="' + v.num + '"' + (String(selectedVarNum) === String(v.num) ? " selected" : "") + '>#' + v.num + ' ' + v.name + ' (Sk ' + sk + ')</option>';
    }).join("");

    const drillSubSelectHtml = isSingle && selectedDrill === "BAT"
      ? '<div class="field"><label>Focus Shot (' + hand + ')</label><select id="netShotSelect">' + shotOpts + '</select></div>'
      : (isSingle && selectedDrill === "BOWL"
          ? '<div class="field"><label>Focus Variation</label><select id="netVarSelect">' + varOpts + '</select></div>'
          : "");

    const xiCount = roster.filter((p) => p.xiByFormat ? p.xiByFormat[fmt] : p.inXI).length;

    const squadMeterRows = roster.map((p, i) => {
      const b = calcEffectiveMatchBonus(p);
      const inTarget = targets.some((t) => t.id === p.id);
      const totSign = b.total >= 0 ? ("+" + b.total) : String(b.total);
      const totCls = b.total > 0 ? "green" : b.total < 0 ? "red" : "muted";
      return '<tr class="' + (inTarget ? "user-row" : "") + ' net-pick-row" data-pid="' + p.id + '" style="cursor:pointer;">'
        + '<td>' + (i + 1) + '</td>'
        + '<td><b>' + p.fullName + '</b><div class="muted" style="font-size:0.65rem;">' + p.role + ((p.xiByFormat && p.xiByFormat[fmt]) ? ' · <span class="gold">XI</span>' : ' · Bench') + '</div></td>'
        + '<td><b>' + p.batSkill + '</b> / ' + (isGenuineBowler(p) ? ('<b>' + p.bowlSkill + '</b>') : '<span class="muted">NB</span>') + '</td>'
        + '<td><div class="mini-meter"><div class="mini-meter-fill" style="width:' + b.conf + '%;background:' + confBarColor(b.conf) + ';"></div></div><span style="font-size:0.65rem;">' + b.conf + '%</span></td>'
        + '<td><span class="form-badge ' + (p.form || "NORMAL").replace(" ", "_") + '">' + (p.form || "NORMAL") + ' (' + b.fScore + '%)</span></td>'
        + '<td class="' + totCls + '"><b>' + totSign + '</b></td>'
        + '</tr>';
    }).join("");

    const scopeLabel = trainScope === "TEAM" ? ("FULL SQUAD (" + targets.length + " Players)") : trainScope === "XI" ? ("PLAYING XI (" + targets.length + " Players)") : singlePlayer.fullName;

    const sessionControlsHtml = sessionActive
      ? '<div class="net-live-box">'
        + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:4px;">'
        + '<b class="gold">TEAM NETS LIVE (' + scopeLabel + ') — ' + ballsLeft + ' Ball(s) Left</b>'
        + '<span class="muted" style="font-size:0.7rem;">Green Zone = Max Boost for Everyone!</span></div>'
        + '<div class="net-timing-track">'
        + '<div class="lc-zone red"></div><div class="lc-zone yellow"></div><div class="lc-zone green"></div><div class="lc-zone yellow"></div><div class="lc-zone red"></div>'
        + '<div class="net-timing-cursor" id="netTimingCursor" style="left:50%;"></div></div>'
        + '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">'
        + '<button class="btn btn-gold" id="btnNetHitBall" type="button" style="flex:2;min-width:170px;">HIT NET BALL (TRAIN ' + (isSingle ? "PLAYER" : "ALL " + targets.length) + ')</button>'
        + '<button class="btn btn-sm" id="btnNetFinishNow" type="button">Auto-Finish Left</button></div>'
        + (lastResultText ? ('<div class="net-last-res">' + lastResultText + '</div>') : "")
        + '</div>'
      : '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">'
        + '<button class="btn btn-gold" id="btnNetStartLive" type="button" style="flex:1;min-width:175px;">Start 5-Ball Nets (' + scopeLabel + ')</button>'
        + '<button class="btn btn-primary" id="btnNetAutoSession" type="button" style="flex:1;min-width:175px;">1-Tap Instant Train (' + scopeLabel + ')</button></div>';

    const logHtml = sessionLog.length
      ? '<div class="commentary-box" style="max-height:120px;margin-top:8px;">'
        + sessionLog.slice(0, 8).map((l) => '<div class="comm-line ' + (l.quality === "PERFECT" ? "milestone-hit" : l.quality === "POOR" ? "wicket" : "") + '">' + l.msg + '</div>').join("")
        + '</div>'
      : "";

    container.innerHTML = '<div class="card">'
      + '<div class="section-title"><span>Team Net Practice &amp; Training Camp</span>'
      + '<span class="gold" style="font-size:0.74rem;">Active Target: ' + scopeLabel + '</span></div>'

      + '<div class="pill-row" id="netScopePills" style="margin-bottom:10px;">'
      + '<button class="pill ' + (trainScope === "TEAM" ? "active" : "") + '" data-scope="TEAM" type="button">Full Squad (' + roster.length + ' Ek Saath)</button>'
      + '<button class="pill ' + (trainScope === "XI" ? "active" : "") + '" data-scope="XI" type="button">Playing XI (' + xiCount + ' Ek Saath)</button>'
      + '<button class="pill ' + (trainScope === "SINGLE" ? "active" : "") + '" data-scope="SINGLE" type="button">Single Player</button>'
      + '</div>'

      + '<div class="form-grid">'
      + (isSingle ? ('<div class="field"><label>Select Player</label><select id="netPlayerSelect">' + playerOpts + '</select></div>') : "")
      + '<div class="field"><label>Training Drill</label><select id="netDrillSelect">'
      + '<option value="SMART"' + (selectedDrill === "SMART" ? " selected" : "") + '>Smart Role-Based Camp (Batters Bat · Bowlers Bowl · AR Both)</option>'
      + '<option value="BAT"' + (selectedDrill === "BAT" ? " selected" : "") + '>Batting Nets (Bat &amp; Shot Skills)</option>'
      + '<option value="BOWL"' + (selectedDrill === "BOWL" ? " selected" : "") + (isBowl ? "" : " disabled") + '>Bowling Nets (Genuine Bowlers Only · Non-Bowlers Locked)</option>'
      + '<option value="KNOCK"' + (selectedDrill === "KNOCK" ? " selected" : "") + '>Match-Sim Knock (High Confidence &amp; Form Boost)</option>'
      + '<option value="FITNESS"' + (selectedDrill === "FITNESS" ? " selected" : "") + '>Team Fitness &amp; Recovery (Cut Fatigue)</option>'
      + '</select></div>'
      + drillSubSelectHtml
      + '<div class="field"><label>Coach Camp</label><select id="netCampSelect">'
      + '<option value="BASIC"' + (selectedCamp === "BASIC" ? " selected" : "") + '>Basic Nets (Free · 0 Dinar)</option>'
      + '<option value="PRO"' + (selectedCamp === "PRO" ? " selected" : "") + '>Pro Coach Camp (' + campCost + 'M Dinar · 2× Boost!)</option>'
      + '</select></div></div>'

      + '<div class="net-meters-grid">'
      + '<div class="net-meter-card">'
      + '<div class="net-meter-head"><span>' + (isSingle ? "Confidence" : "Team Avg Confidence") + '</span><b style="color:' + confBarColor(avgConf) + ';">' + avgConf + '%</b></div>'
      + '<div class="net-bar-track"><div class="net-bar-fill" style="width:' + avgConf + '%;background:' + confBarColor(avgConf) + ';"></div></div>'
      + '<div class="muted" style="font-size:0.68rem;margin-top:3px;">Higher Confidence = Better Match Performance</div></div>'

      + '<div class="net-meter-card">'
      + '<div class="net-meter-head"><span>' + (isSingle ? "Form Meter" : "Team Avg Form") + '</span><b style="color:' + confBarColor(avgForm) + ';">' + avgForm + '%</b></div>'
      + '<div class="net-bar-track"><div class="net-bar-fill" style="width:' + avgForm + '%;background:' + confBarColor(avgForm) + ';"></div></div>'
      + '<div class="muted" style="font-size:0.68rem;margin-top:3px;">In-Form (HOT/ON FIRE): <b class="green">' + hotCnt + '/' + targets.length + '</b></div></div>'

      + '<div class="net-meter-card">'
      + '<div class="net-meter-head"><span>Avg Fatigue</span><b class="' + (avgFat >= 60 ? "red" : "green") + '">' + avgFat + '%</b></div>'
      + '<div class="muted" style="font-size:0.7rem;margin-top:5px;line-height:1.4;">Ek hi baar me poori team ka Confidence aur Form meter badha kar match me utrein!</div></div>'
      + '</div>'

      + sessionControlsHtml
      + logHtml
      + '</div>'

      + '<div class="card">'
      + '<div class="section-title"><span>Live Squad Confidence &amp; Form Board (Tap Any Player for Individual Nets)</span></div>'
      + '<div class="table-wrap"><table>'
      + '<thead><tr><th>#</th><th>Player</th><th>BAT / BWL</th><th>Confidence</th><th>Form Meter</th><th>Match +</th></tr></thead>'
      + '<tbody>' + squadMeterRows + '</tbody></table></div></div>';

    if (sessionActive) startTimingLoop();
    else stopTimingLoop();

    const rerender = () => render({ container, state, saveState, showToast, onAfterUpdate });

    container.querySelectorAll("#netScopePills .pill").forEach((b) => {
      b.onclick = () => {
        trainScope = b.dataset.scope;
        sessionActive = false;
        stopTimingLoop();
        rerender();
      };
    });

    const plSel = document.getElementById("netPlayerSelect");
    if (plSel) {
      plSel.onchange = (e) => { selectedPlayerId = e.target.value; sessionActive = false; stopTimingLoop(); rerender(); };
    }
    document.getElementById("netDrillSelect").onchange = (e) => { selectedDrill = e.target.value; sessionActive = false; stopTimingLoop(); rerender(); };
    document.getElementById("netCampSelect").onchange = (e) => { selectedCamp = e.target.value; rerender(); };
    const shEl = document.getElementById("netShotSelect");
    if (shEl) shEl.onchange = (e) => { selectedShotNum = e.target.value; };
    const vrEl = document.getElementById("netVarSelect");
    if (vrEl) vrEl.onchange = (e) => { selectedVarNum = e.target.value; };

    container.querySelectorAll(".net-pick-row").forEach((tr) => {
      tr.onclick = () => {
        selectedPlayerId = tr.dataset.pid;
        trainScope = "SINGLE";
        sessionActive = false;
        stopTimingLoop();
        rerender();
      };
    });

    function chargeProIfNeeded() {
      if (selectedCamp !== "PRO") return true;
      if ((state.fundMillions || 0) < campCost) {
        showToast("Pro Camp ke liye " + campCost + "M Dinar chahiye! Basic Nets (Free) use karein.");
        return false;
      }
      if (HQ.TournamentsSeries && HQ.TournamentsSeries.addFinanceEntry) {
        HQ.TournamentsSeries.addFinanceEntry(state, "Pro Net Camp (" + scopeLabel + ")", -campCost);
      } else {
        state.fundMillions = Math.max(0, (state.fundMillions || 0) - campCost);
      }
      return true;
    }

    const startLiveBtn = document.getElementById("btnNetStartLive");
    if (startLiveBtn) {
      startLiveBtn.onclick = () => {
        if (!chargeProIfNeeded()) return;
        sessionActive = true;
        ballsLeft = 5;
        sessionLog = [];
        lastResultText = "";
        timingPos = 0.2;
        timingDir = 1;
        saveState(true);
        rerender();
      };
    }

    const hitBtn = document.getElementById("btnNetHitBall");
    if (hitBtn) {
      hitBtn.onclick = () => {
        const q = evalTiming();
        const out = applyDrillToTargetList(targets, q);
        lastResultText = out.msg;
        sessionLog.unshift(out);
        ballsLeft--;
        if (ballsLeft <= 0) {
          sessionActive = false;
          stopTimingLoop();
          targets.forEach((pl) => { pl.trainingSessions = (pl.trainingSessions || 0) + 1; });
          showToast(scopeLabel + " Net Practice Complete!");
        }
        saveState(true);
        if (onAfterUpdate) onAfterUpdate();
        rerender();
      };
    }

    const finishBtn = document.getElementById("btnNetFinishNow");
    if (finishBtn) {
      finishBtn.onclick = () => {
        while (ballsLeft > 0) {
          const r = Math.random();
          const q = r > 0.50 ? "PERFECT" : r > 0.14 ? "GOOD" : "POOR";
          sessionLog.unshift(applyDrillToTargetList(targets, q));
          ballsLeft--;
        }
        sessionActive = false;
        stopTimingLoop();
        targets.forEach((pl) => { pl.trainingSessions = (pl.trainingSessions || 0) + 1; });
        lastResultText = sessionLog[0] ? sessionLog[0].msg : "";
        saveState(true);
        if (onAfterUpdate) onAfterUpdate();
        showToast(scopeLabel + " Net Session Finished!");
        rerender();
      };
    }

    const autoBtn = document.getElementById("btnNetAutoSession");
    if (autoBtn) {
      autoBtn.onclick = () => {
        if (!chargeProIfNeeded()) return;
        sessionLog = [];
        for (let i = 0; i < 5; i++) {
          const r = Math.random();
          const q = r > 0.48 ? "PERFECT" : r > 0.14 ? "GOOD" : "POOR";
          sessionLog.unshift(applyDrillToTargetList(targets, q));
        }
        targets.forEach((pl) => { pl.trainingSessions = (pl.trainingSessions || 0) + 1; });
        lastResultText = sessionLog[0] ? sessionLog[0].msg : "";
        saveState(true);
        if (onAfterUpdate) onAfterUpdate();
        showToast(scopeLabel + " ek saath train ho gaye!");
        rerender();
      };
    }
  }

  window.AbristanHQ.TrainingNets = {
    isGenuineBowler,
    formLabelFromScore,
    calcEffectiveMatchBonus,
    selectPlayer(pid) {
      selectedPlayerId = pid;
      trainScope = "SINGLE";
      sessionActive = false;
      stopTimingLoop();
    },
    selectFullTeam() {
      trainScope = "TEAM";
      sessionActive = false;
      stopTimingLoop();
    },
    stopLoop: stopTimingLoop,
    render
  };
})();
