// File: training_nets.js (v15 — Net Practice & Training Lab with Live Confidence & Form Meters)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  const HQ = window.AbristanHQ;

  let selectedPlayerId = "ABR01";
  let selectedDrill = "BAT";       // "BAT" | "BOWL" | "FITNESS" | "KNOCK"
  let selectedCamp = "BASIC";      // "BASIC" (Free) | "PRO" (2M Dinar, 2x Boost)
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

    let confB = 0;
    if (conf >= 90) confB = 6;
    else if (conf >= 75) confB = 4;
    else if (conf >= 60) confB = 2;
    else if (conf >= 40) confB = 0;
    else confB = -4;

    let formB = 0;
    if (fScore >= 85) formB = 5;
    else if (fScore >= 70) formB = 3;
    else if (fScore >= 35) formB = 0;
    else formB = -4;

    let fatP = 0;
    if (fat >= 70) fatP = -4;
    else if (fat >= 45) fatP = -2;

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
    if (dist <= 0.13) return "PERFECT";
    if (dist <= 0.30) return "GOOD";
    return "POOR";
  }

  function applyDrillBall(player, quality, state) {
    const mult = selectedCamp === "PRO" ? 2 : 1;
    const isBowl = isGenuineBowler(player);
    let confD = 0, formD = 0, fatD = 0, skillNote = "";

    if (quality === "PERFECT") {
      confD = 4 * mult;
      formD = 3 * mult;
      fatD = selectedDrill === "FITNESS" ? -8 : 2;
    } else if (quality === "GOOD") {
      confD = 2 * mult;
      formD = 2 * mult;
      fatD = selectedDrill === "FITNESS" ? -5 : 2;
    } else {
      confD = -2;
      formD = -1;
      fatD = selectedDrill === "FITNESS" ? -2 : 3;
    }

    if (selectedDrill === "BAT") {
      const skKey = String(selectedShotNum || "1");
      if (!player.shotSkills) player.shotSkills = {};
      const gain = quality === "PERFECT" ? (1 * mult) : (quality === "GOOD" && Math.random() < 0.45 ? 1 : 0);
      if (gain > 0) {
        player.shotSkills[skKey] = clamp((player.shotSkills[skKey] || player.batSkill || 70) + gain, 20, 99);
        if (Math.random() < (quality === "PERFECT" ? 0.65 : 0.3)) {
          player.batSkill = clamp((player.batSkill || 70) + 1, 20, 99);
          skillNote = "BAT +" + 1 + " & Shot #" + skKey + " +" + gain;
        } else {
          skillNote = "Shot #" + skKey + " +" + gain;
        }
      }
    } else if (selectedDrill === "BOWL" && isBowl) {
      const vKey = String(selectedVarNum || "1");
      if (!player.bowlVariations) player.bowlVariations = {};
      const gain = quality === "PERFECT" ? (1 * mult) : (quality === "GOOD" && Math.random() < 0.45 ? 1 : 0);
      if (gain > 0) {
        player.bowlVariations[vKey] = clamp((player.bowlVariations[vKey] || player.bowlSkill || 70) + gain, 20, 99);
        if (Math.random() < (quality === "PERFECT" ? 0.65 : 0.3)) {
          player.bowlSkill = clamp((player.bowlSkill || 70) + 1, 20, 99);
          skillNote = "BOWL +1 & Var #" + vKey + " +" + gain;
        } else {
          skillNote = "Var #" + vKey + " +" + gain;
        }
      }
    } else if (selectedDrill === "FITNESS") {
      confD = Math.max(confD, quality === "POOR" ? 1 : 2 * mult);
      formD = Math.max(formD, 1);
      skillNote = "Recovery " + Math.abs(fatD) + "%";
    } else if (selectedDrill === "KNOCK") {
      confD = quality === "PERFECT" ? (6 * mult) : quality === "GOOD" ? (3 * mult) : -1;
      formD = quality === "PERFECT" ? (5 * mult) : quality === "GOOD" ? (2 * mult) : -1;
      if (quality === "PERFECT" && Math.random() < 0.5) {
        player.batSkill = clamp((player.batSkill || 70) + 1, 20, 99);
        skillNote = "BAT +1";
      }
      if (isBowl && quality === "PERFECT" && Math.random() < 0.5) {
        player.bowlSkill = clamp((player.bowlSkill || 70) + 1, 20, 99);
        skillNote = (skillNote ? skillNote + ", " : "") + "BOWL +1";
      }
    }

    player.confidence = clamp((typeof player.confidence === "number" ? player.confidence : 70) + confD, 0, 100);
    player.formScore = clamp((typeof player.formScore === "number" ? player.formScore : 60) + formD, 0, 100);
    player.form = formLabelFromScore(player.formScore);
    player.fatigue = clamp((typeof player.fatigue === "number" ? player.fatigue : 0) + fatD, 0, 100);

    const sign = (n) => (n >= 0 ? ("+" + n) : String(n));
    const msg = quality + "! Conf " + sign(confD) + "% · Form " + sign(formD) + "% · Fatigue " + sign(fatD) + "%" + (skillNote ? (" · " + skillNote) : "");
    return { quality, msg, confD, formD, fatD, skillNote };
  }

  function confBarColor(val) {
    if (val >= 85) return "#facc15";
    if (val >= 70) return "#10b981";
    if (val >= 50) return "#38bdf8";
    return "#ef4444";
  }

  function render({ container, state, saveState, showToast, onAfterUpdate }) {
    if (!container) return;
    const cc = state.activeSquadCountry || "ABR";
    const roster = (state.playersByCountry[cc] || []);
    if (!roster.length) {
      container.innerHTML = "<div class=\"card muted\" style=\"text-align:center;padding:18px;\">Is country ka squad khali hai.</div>";
      return;
    }

    let player = roster.find((p) => p.id === selectedPlayerId);
    if (!player) {
      player = roster[0];
      selectedPlayerId = player.id;
    }
    const isBowl = isGenuineBowler(player);
    if (selectedDrill === "BOWL" && !isBowl) selectedDrill = "BAT";

    const bonus = calcEffectiveMatchBonus(player);
    const hand = player.battingHand === "LHB" ? "LHB" : "RHB";
    const shotMap = (HQ.BATTING_SHOT_MAPS && HQ.BATTING_SHOT_MAPS[hand]) ? HQ.BATTING_SHOT_MAPS[hand].shots : [];
    const grp = isBowl && HQ.getBowlingGroup ? HQ.getBowlingGroup(player.bowlingStyle) : "NONE";
    const varList = (grp !== "NONE" && HQ.BOWLING_VARIATION_CATALOG && HQ.BOWLING_VARIATION_CATALOG[grp])
      ? HQ.BOWLING_VARIATION_CATALOG[grp].variations : [];

    const playerOpts = roster.map((p, idx) => {
      const xiMark = (p.xiByFormat && p.xiByFormat.ODI) ? " [XI]" : " [Bench]";
      const confV = typeof p.confidence === "number" ? p.confidence : 70;
      return "<option value=\"" + p.id + "\"" + (p.id === player.id ? " selected" : "") + ">"
        + (idx + 1) + ". " + p.fullName + xiMark + " — Conf " + confV + "% · " + (p.form || "NORMAL") + "</option>";
    }).join("");

    const shotOpts = shotMap.map((s) => {
      const sk = (player.shotSkills && player.shotSkills[String(s.num)]) || player.batSkill || 70;
      return "<option value=\"" + s.num + "\"" + (String(selectedShotNum) === String(s.num) ? " selected" : "") + ">#"
        + s.num + " " + s.name + " (Sk " + sk + ")</option>";
    }).join("");

    const varOpts = varList.map((v) => {
      const sk = (player.bowlVariations && player.bowlVariations[String(v.num)]) || player.bowlSkill || 70;
      return "<option value=\"" + v.num + "\"" + (String(selectedVarNum) === String(v.num) ? " selected" : "") + ">#"
        + v.num + " " + v.name + " (Sk " + sk + ")</option>";
    }).join("");

    const squadMeterRows = roster.map((p, i) => {
      const b = calcEffectiveMatchBonus(p);
      const isAct = p.id === player.id;
      const totSign = b.total >= 0 ? ("+" + b.total) : String(b.total);
      const totCls = b.total > 0 ? "green" : b.total < 0 ? "red" : "muted";
      return "<tr class=\"" + (isAct ? "user-row" : "") + " net-pick-row\" data-pid=\"" + p.id + "\" style=\"cursor:pointer;\">"
        + "<td>" + (i + 1) + "</td>"
        + "<td><b>" + p.fullName + "</b><div class=\"muted\" style=\"font-size:0.65rem;\">" + p.role + "</div></td>"
        + "<td><b>" + p.batSkill + "</b> / " + (isGenuineBowler(p) ? ("<b>" + p.bowlSkill + "</b>") : "<span class=\"muted\">NB</span>") + "</td>"
        + "<td><div class=\"mini-meter\"><div class=\"mini-meter-fill\" style=\"width:" + b.conf + "%;background:" + confBarColor(b.conf) + ";\"></div></div><span style=\"font-size:0.65rem;\">" + b.conf + "%</span></td>"
        + "<td><span class=\"form-badge " + (p.form || "NORMAL").replace(" ", "_") + "\">" + (p.form || "NORMAL") + " (" + b.fScore + "%)</span></td>"
        + "<td class=\"" + totCls + "\"><b>" + totSign + "</b></td>"
        + "</tr>";
    }).join("");

    const drillSubSelectHtml = selectedDrill === "BAT"
      ? "<div class=\"field\"><label>Focus Shot (" + hand + ")</label><select id=\"netShotSelect\">" + shotOpts + "</select></div>"
      : (selectedDrill === "BOWL"
          ? "<div class=\"field\"><label>Focus Variation (" + player.bowlingStyle + ")</label><select id=\"netVarSelect\">" + varOpts + "</select></div>"
          : "");

    const sessionControlsHtml = sessionActive
      ? "<div class=\"net-live-box\">"
        + "<div style=\"display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;\">"
        + "<b class=\"gold\">NET SESSION LIVE — " + ballsLeft + " Ball(s) Left</b>"
        + "<span class=\"muted\" style=\"font-size:0.7rem;\">Green Zone = Perfect Boost!</span></div>"
        + "<div class=\"net-timing-track\">"
        + "<div class=\"lc-zone red\"></div><div class=\"lc-zone yellow\"></div><div class=\"lc-zone green\"></div><div class=\"lc-zone yellow\"></div><div class=\"lc-zone red\"></div>"
        + "<div class=\"net-timing-cursor\" id=\"netTimingCursor\" style=\"left:50%;\"></div></div>"
        + "<div style=\"display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;\">"
        + "<button class=\"btn btn-gold\" id=\"btnNetHitBall\" type=\"button\" style=\"flex:2;min-width:160px;\">" + (selectedDrill === "BOWL" ? "BOWL NET BALL" : "PLAY NET BALL") + "</button>"
        + "<button class=\"btn btn-sm\" id=\"btnNetFinishNow\" type=\"button\">Auto-Finish Left</button></div>"
        + (lastResultText ? ("<div class=\"net-last-res\">" + lastResultText + "</div>") : "")
        + "</div>"
      : "<div style=\"display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;\">"
        + "<button class=\"btn btn-gold\" id=\"btnNetStartLive\" type=\"button\" style=\"flex:1;min-width:160px;\">Start Interactive 5-Ball Nets</button>"
        + "<button class=\"btn btn-primary\" id=\"btnNetAutoSession\" type=\"button\">Quick Train (Instant 5 Balls)</button></div>";

    const logHtml = sessionLog.length
      ? "<div class=\"commentary-box\" style=\"max-height:130px;margin-top:8px;\">"
        + sessionLog.slice(0, 8).map((l) => "<div class=\"comm-line " + (l.quality === "PERFECT" ? "milestone-hit" : l.quality === "POOR" ? "wicket" : "") + "\">" + l.msg + "</div>").join("")
        + "</div>"
      : "";

    const bonusSign = bonus.total >= 0 ? ("+" + bonus.total) : String(bonus.total);
    const bonusCls = bonus.total > 0 ? "green" : bonus.total < 0 ? "red" : "gold";

    container.innerHTML = "<div class=\"card\">"
      + "<div class=\"section-title\"><span>Net Practice &amp; Training Lab (Confidence &amp; Form Boost)</span>"
      + "<span class=\"gold\" style=\"font-size:0.74rem;\">Sessions Done: " + (player.trainingSessions || 0) + "</span></div>"

      + "<div class=\"form-grid\">"
      + "<div class=\"field\"><label>Select Player</label><select id=\"netPlayerSelect\">" + playerOpts + "</select></div>"
      + "<div class=\"field\"><label>Training Drill</label><select id=\"netDrillSelect\">"
      + "<option value=\"BAT\"" + (selectedDrill === "BAT" ? " selected" : "") + ">Batting Nets (Bat &amp; Shot Skill)</option>"
      + "<option value=\"BOWL\"" + (selectedDrill === "BOWL" ? " selected" : "") + (isBowl ? "" : " disabled") + ">Bowling Nets" + (isBowl ? " (Bowl &amp; Variations)" : " [Locked: Non-Bowler]") + "</option>"
      + "<option value=\"KNOCK\"" + (selectedDrill === "KNOCK" ? " selected" : "") + ">Match-Sim Knock (High Confidence/Form)</option>"
      + "<option value=\"FITNESS\"" + (selectedDrill === "FITNESS" ? " selected" : "") + ">Fitness &amp; Recovery (Cut Fatigue)</option>"
      + "</select></div>"
      + drillSubSelectHtml
      + "<div class=\"field\"><label>Coach Intensity</label><select id=\"netCampSelect\">"
      + "<option value=\"BASIC\"" + (selectedCamp === "BASIC" ? " selected" : "") + ">Basic Nets (Free · 0 Dinar)</option>"
      + "<option value=\"PRO\"" + (selectedCamp === "PRO" ? " selected" : "") + ">Pro Coach Camp (2M Dinar · 2× Boost!)</option>"
      + "</select></div></div>"

      + (!isBowl ? "<div class=\"planner-warn\" style=\"margin-top:4px;\"><b>" + player.fullName + "</b> ek <b>Non-Bowler</b> hai — isliye Bowling Nets aur Match Bowling dono locked hain.</div>" : "")

      + "<div class=\"net-meters-grid\">"
      + "<div class=\"net-meter-card\">"
      + "<div class=\"net-meter-head\"><span>Confidence Meter</span><b style=\"color:" + confBarColor(bonus.conf) + ";\">" + bonus.conf + "%</b></div>"
      + "<div class=\"net-bar-track\"><div class=\"net-bar-fill\" style=\"width:" + bonus.conf + "%;background:" + confBarColor(bonus.conf) + ";\"></div></div>"
      + "<div class=\"muted\" style=\"font-size:0.68rem;margin-top:3px;\">Match Bonus: <b>" + (bonus.confB >= 0 ? "+" + bonus.confB : bonus.confB) + "</b> Skill</div></div>"

      + "<div class=\"net-meter-card\">"
      + "<div class=\"net-meter-head\"><span>Form Meter (" + (player.form || "NORMAL") + ")</span><b style=\"color:" + confBarColor(bonus.fScore) + ";\">" + bonus.fScore + "%</b></div>"
      + "<div class=\"net-bar-track\"><div class=\"net-bar-fill\" style=\"width:" + bonus.fScore + "%;background:" + confBarColor(bonus.fScore) + ";\"></div></div>"
      + "<div class=\"muted\" style=\"font-size:0.68rem;margin-top:3px;\">Match Bonus: <b>" + (bonus.formB >= 0 ? "+" + bonus.formB : bonus.formB) + "</b> Skill</div></div>"

      + "<div class=\"net-meter-card\">"
      + "<div class=\"net-meter-head\"><span>Live Match Effect</span><b class=\"" + bonusCls + "\">" + bonusSign + " Eff. Skill</b></div>"
      + "<div class=\"muted\" style=\"font-size:0.71rem;margin-top:5px;line-height:1.4;\">Base BAT <b>" + player.batSkill + "</b> → Eff <b class=\"gold\">" + Math.max(20, Math.min(99, player.batSkill + bonus.total)) + "</b><br/>"
      + (isBowl ? ("Base BOWL <b>" + player.bowlSkill + "</b> → Eff <b class=\"gold\">" + Math.max(18, Math.min(99, player.bowlSkill + bonus.total)) + "</b>") : "Bowling: <b>Disabled (Non-Bowler)</b>")
      + " · Fatigue: <b>" + bonus.fat + "%</b></div></div>"
      + "</div>"

      + sessionControlsHtml
      + logHtml
      + "</div>"

      + "<div class=\"card\">"
      + "<div class=\"section-title\"><span>Squad Confidence &amp; Form Board (Tap Any Player to Practice)</span></div>"
      + "<div class=\"table-wrap\"><table>"
      + "<thead><tr><th>#</th><th>Player</th><th>BAT / BWL</th><th>Confidence</th><th>Form Meter</th><th>Bonus</th></tr></thead>"
      + "<tbody>" + squadMeterRows + "</tbody></table></div></div>";

    if (sessionActive) startTimingLoop();
    else stopTimingLoop();

    const rerender = () => render({ container, state, saveState, showToast, onAfterUpdate });

    document.getElementById("netPlayerSelect").onchange = (e) => {
      selectedPlayerId = e.target.value;
      sessionActive = false;
      stopTimingLoop();
      selectedShotNum = "1";
      selectedVarNum = "1";
      rerender();
    };
    document.getElementById("netDrillSelect").onchange = (e) => {
      selectedDrill = e.target.value;
      sessionActive = false;
      stopTimingLoop();
      rerender();
    };
    document.getElementById("netCampSelect").onchange = (e) => {
      selectedCamp = e.target.value;
      rerender();
    };
    const shEl = document.getElementById("netShotSelect");
    if (shEl) shEl.onchange = (e) => { selectedShotNum = e.target.value; };
    const vrEl = document.getElementById("netVarSelect");
    if (vrEl) vrEl.onchange = (e) => { selectedVarNum = e.target.value; };

    container.querySelectorAll(".net-pick-row").forEach((tr) => {
      tr.onclick = () => {
        selectedPlayerId = tr.dataset.pid;
        sessionActive = false;
        stopTimingLoop();
        rerender();
      };
    });

    function chargeProCampIfNeeded() {
      if (selectedCamp !== "PRO") return true;
      if ((state.fundMillions || 0) < 2) {
        showToast("Pro Camp ke liye 2M Dinar chahiye! Basic Nets (Free) use karein.");
        return false;
      }
      if (HQ.TournamentsSeries && HQ.TournamentsSeries.addFinanceEntry) {
        HQ.TournamentsSeries.addFinanceEntry(state, "Pro Net Coach Camp (" + player.fullName + ")", -2);
      } else {
        state.fundMillions = Math.max(0, (state.fundMillions || 0) - 2);
      }
      return true;
    }

    const startLiveBtn = document.getElementById("btnNetStartLive");
    if (startLiveBtn) {
      startLiveBtn.onclick = () => {
        if (!chargeProCampIfNeeded()) return;
        sessionActive = true;
        ballsLeft = 5;
        sessionLog = [];
        lastResultText = "";
        timingPos = 0.2;
        timingDir = 1;
        saveState();
        rerender();
      };
    }

    const hitBtn = document.getElementById("btnNetHitBall");
    if (hitBtn) {
      hitBtn.onclick = () => {
        const q = evalTiming();
        const out = applyDrillBall(player, q, state);
        lastResultText = out.msg;
        sessionLog.unshift(out);
        ballsLeft--;
        if (ballsLeft <= 0) {
          sessionActive = false;
          stopTimingLoop();
          player.trainingSessions = (player.trainingSessions || 0) + 1;
          showToast(player.fullName + " Net Session Complete! Conf: " + player.confidence + "% · Form: " + player.form);
        }
        saveState();
        if (onAfterUpdate) onAfterUpdate();
        rerender();
      };
    }

    const finishLeftBtn = document.getElementById("btnNetFinishNow");
    if (finishLeftBtn) {
      finishLeftBtn.onclick = () => {
        while (ballsLeft > 0) {
          const r = Math.random();
          const q = r > 0.55 ? "PERFECT" : r > 0.16 ? "GOOD" : "POOR";
          const out = applyDrillBall(player, q, state);
          sessionLog.unshift(out);
          ballsLeft--;
        }
        sessionActive = false;
        stopTimingLoop();
        player.trainingSessions = (player.trainingSessions || 0) + 1;
        saveState();
        if (onAfterUpdate) onAfterUpdate();
        showToast(player.fullName + " Net Session Done! Conf: " + player.confidence + "% · Form: " + player.form);
        rerender();
      };
    }

    const autoBtn = document.getElementById("btnNetAutoSession");
    if (autoBtn) {
      autoBtn.onclick = () => {
        if (!chargeProCampIfNeeded()) return;
        sessionLog = [];
        for (let i = 0; i < 5; i++) {
          const r = Math.random();
          const q = r > 0.50 ? "PERFECT" : r > 0.15 ? "GOOD" : "POOR";
          const out = applyDrillBall(player, q, state);
          sessionLog.unshift(out);
        }
        player.trainingSessions = (player.trainingSessions || 0) + 1;
        lastResultText = sessionLog[0] ? sessionLog[0].msg : "";
        saveState();
        if (onAfterUpdate) onAfterUpdate();
        showToast(player.fullName + " Trained! Conf: " + player.confidence + "% · Form: " + player.form + " (" + player.formScore + "%)");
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
      sessionActive = false;
      stopTimingLoop();
    },
    stopLoop: stopTimingLoop,
    render
  };
})();
