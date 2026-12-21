// File: match_engine.js (v15 — Real 5-Day/450-Over Test Cricket Rules + Post-Toss Playing XI & Bench + Live Arena Engine)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  const RUN_MILESTONES = [500, 1000, 2000, 3000, 4000, 5000, 7500, 10000, 12000, 15000];
  const WKT_MILESTONES = [25, 50, 100, 150, 200, 250, 300, 400, 500];

  const TEST_MAX_DAYS = 5;
  const TEST_DAY_BALLS = 540;      // 90 overs per day
  const TEST_SESSION_BALLS = 180;  // 30 overs per session (Lunch at 30, Tea at 60, Stumps at 90)
  const TEST_MATCH_BALLS = 2700;   // 450 overs total across 5 days

  // 6 Realistic Cricket Field Setup Presets (9 Fielders on 360x280 Ground)
  // Center = (180, 142), 30-yard oval = (rx=90, ry=66), Boundary oval = (rx=156, ry=118)
  const FIELD_PRESETS = {
    balanced: {
      label: "Balanced",
      desc: "Standard spread with 5 inside ring & 4 on boundary",
      fielders: [
        { name: "1st Slip",   x: 162, y: 74 },
        { name: "Point",      x: 102, y: 118 },
        { name: "Cover",      x: 108, y: 170 },
        { name: "Mid-Off",    x: 148, y: 194 },
        { name: "Mid-On",     x: 212, y: 194 },
        { name: "Mid-Wkt",    x: 256, y: 168 },
        { name: "Deep SqLg",  x: 312, y: 118 },
        { name: "Fine Leg",   x: 256, y: 54 },
        { name: "Third Man",  x: 102, y: 54 }
      ]
    },
    attacking: {
      label: "Attacking",
      desc: "3 Slips, Gully & Short Leg — High Wicket Chance!",
      fielders: [
        { name: "1st Slip",   x: 166, y: 76 },
        { name: "2nd Slip",   x: 152, y: 80 },
        { name: "3rd Slip",   x: 138, y: 86 },
        { name: "Gully",      x: 122, y: 102 },
        { name: "Point",      x: 104, y: 126 },
        { name: "Cover",      x: 118, y: 166 },
        { name: "Mid-Off",    x: 152, y: 192 },
        { name: "Mid-On",     x: 210, y: 192 },
        { name: "Short Leg",  x: 204, y: 122 }
      ]
    },
    defensive: {
      label: "Defensive",
      desc: "5 Boundary Riders — Cuts 4s & 6s sharply!",
      fielders: [
        { name: "Third Man",  x: 92,  y: 48 },
        { name: "Deep Point", x: 38,  y: 126 },
        { name: "Deep Cover", x: 64,  y: 206 },
        { name: "Long-Off",   x: 134, y: 246 },
        { name: "Long-On",    x: 226, y: 246 },
        { name: "Deep MidWk", x: 298, y: 202 },
        { name: "Deep SqLg",  x: 322, y: 124 },
        { name: "Mid-Off",    x: 150, y: 184 },
        { name: "Mid-On",     x: 210, y: 184 }
      ]
    },
    powerplay: {
      label: "Powerplay",
      desc: "ICC Powerplay — 7 Inside 30-Yd Ring, Max 2 Outside",
      fielders: [
        { name: "1st Slip",   x: 162, y: 78 },
        { name: "Point",      x: 110, y: 118 },
        { name: "Cover",      x: 118, y: 164 },
        { name: "Mid-Off",    x: 150, y: 192 },
        { name: "Mid-On",     x: 210, y: 192 },
        { name: "Mid-Wkt",    x: 244, y: 164 },
        { name: "Sq Leg",     x: 252, y: 118 },
        { name: "Fine Leg",   x: 266, y: 54 },
        { name: "Third Man",  x: 94,  y: 54 }
      ]
    },
    offside: {
      label: "Off-Side Trap",
      desc: "Packs Point, Cover & Extra Cover against Off-side hitters",
      fielders: [
        { name: "1st Slip",   x: 160, y: 76 },
        { name: "Third Man",  x: 96,  y: 52 },
        { name: "Deep Point", x: 42,  y: 122 },
        { name: "Point",      x: 106, y: 118 },
        { name: "Cover",      x: 108, y: 160 },
        { name: "Deep Cover", x: 66,  y: 204 },
        { name: "Mid-Off",    x: 146, y: 196 },
        { name: "Mid-On",     x: 214, y: 194 },
        { name: "Sq Leg",     x: 264, y: 122 }
      ]
    },
    legside: {
      label: "Leg-Side Trap",
      desc: "Packs Square Leg, Mid-Wicket & Fine Leg for Pull/Flick",
      fielders: [
        { name: "Point",      x: 104, y: 122 },
        { name: "Cover",      x: 116, y: 170 },
        { name: "Mid-Off",    x: 150, y: 196 },
        { name: "Long-On",    x: 224, y: 244 },
        { name: "Mid-Wkt",    x: 246, y: 168 },
        { name: "Deep MidWk", x: 300, y: 196 },
        { name: "Sq Leg",     x: 254, y: 120 },
        { name: "Deep SqLg",  x: 320, y: 116 },
        { name: "Fine Leg",   x: 264, y: 56 }
      ]
    }
  };

  function cloneFielders(presetKey) {
    const pr = FIELD_PRESETS[presetKey] || FIELD_PRESETS.balanced;
    return pr.fielders.map((f) => ({ name: f.name, x: f.x, y: f.y }));
  }

  function isInside30Yard(x, y) {
    const dx = (x - 180) / 90;
    const dy = (y - 142) / 66;
    return (dx * dx + dy * dy) <= 1.04;
  }

  function countFieldersInsideCircle(positions) {
    const list = positions || FIELD_PRESETS.balanced.fielders;
    let inside = 0;
    list.forEach((f) => { if (isInside30Yard(f.x, f.y)) inside++; });
    return { inside, outside: list.length - inside };
  }

  function applyFieldPreset(inn, presetKey) {
    if (!inn) return;
    const key = FIELD_PRESETS[presetKey] ? presetKey : "balanced";
    inn.fieldPreset = key;
    inn.fieldPositions = cloneFielders(key);
  }

  function fmtOvers(balls) { return `${Math.floor(balls / 6)}.${balls % 6}`; }

  function isGenuineBowler(player) {
    return !!(player && player.bowlingStyle && player.bowlingStyle !== "None (Non-Bowler)");
  }

  function calcMentalBonus(player) {
    const conf = typeof player.confidence === "number" ? player.confidence : 70;
    const fScore = typeof player.formScore === "number" ? player.formScore : (player.form === "HOT" ? 76 : player.form === "COLD" ? 28 : 60);
    const fat = typeof player.fatigue === "number" ? player.fatigue : 0;
    const confB = conf >= 90 ? 6 : conf >= 75 ? 4 : conf >= 60 ? 2 : conf >= 40 ? 0 : -4;
    const formB = fScore >= 85 ? 5 : fScore >= 70 ? 3 : fScore >= 35 ? 0 : -4;
    const fatP = fat >= 70 ? -4 : fat >= 45 ? -2 : 0;
    return { conf, fScore, fat, bonus: confB + formB + fatP };
  }

  function nextMilestone(val, list) {
    for (const m of list) { if (val < m) return m; }
    return null;
  }

  function pickWeighted(items, weightFn) {
    let total = 0;
    const weights = items.map((it) => {
      const w = Math.max(1, Number(weightFn(it)) || 1);
      total += w;
      return w;
    });
    let r = Math.random() * total;
    for (let i = 0; i < items.length; i++) {
      r -= weights[i];
      if (r <= 0) return items[i];
    }
    return items[0];
  }

  function getBowlerVariations(player) {
    const HQ = window.AbristanHQ;
    const grp = HQ.getBowlingGroup(player.bowlingStyle);
    if (grp === "NONE" || !HQ.BOWLING_VARIATION_CATALOG[grp]) {
      return HQ.BOWLING_VARIATION_CATALOG.MEDIUM_FAST.variations;
    }
    return HQ.BOWLING_VARIATION_CATALOG[grp].variations;
  }

  function pickDelivery(bowler, pitch, isOldBall, preferredVarNum) {
    const vars = bowler.varList;
    if (preferredVarNum) {
      const exact = vars.find((v) => v.num === Number(preferredVarNum));
      if (exact) return exact;
    }
    return pickWeighted(vars, (v) => {
      const skill = (bowler.bowlVariations && bowler.bowlVariations[String(v.num)]) || bowler.bowlSkill || 70;
      let bonus = 0;
      if (v.tag === "spin") bonus += (pitch.spin - 5) * 4;
      if (v.tag === "swing") bonus += (pitch.swing - 5) * 4 + (v.name.includes("Reverse") && isOldBall ? 15 : 0);
      if (v.tag === "pace" || v.tag === "seam") bonus += (pitch.pace - 5) * 4;
      return Math.max(10, skill + bonus);
    });
  }

  function pickBattingShot(batter, runs, preferredShotNum) {
    const HQ = window.AbristanHQ;
    const hand = batter.battingHand === "LHB" ? "LHB" : "RHB";
    const map = HQ.BATTING_SHOT_MAPS[hand].shots;
    if (preferredShotNum) {
      const exact = map.find((s) => s.num === Number(preferredShotNum));
      if (exact) return exact;
    }
    return pickWeighted(map, (s) => {
      const skill = (batter.shotSkills && batter.shotSkills[String(s.num)]) || batter.batSkill || 70;
      let bonus = 0;
      if (runs === 6 && (s.num === 1 || s.num === 6 || s.num === 7 || s.num === 11 || s.num === 12)) bonus += 16;
      if (runs === 4 && (s.num === 2 || s.num === 3 || s.num === 4 || s.num === 10)) bonus += 14;
      return Math.max(10, skill + bonus);
    });
  }

  function maxOversForBowler(format, maxInningsOvers) {
    if (format === "T20I") return 4;
    if (format === "T10") return 2;
    if (format === "ODI") return 10;
    return maxInningsOvers || 450; // TEST has no individual bowler cap
  }

  function buildInningsState({ teamObj, bowlTeamObj, batSquad, bowlSquad, format, maxOvers, target, isFollowOn }) {
    const batters = batSquad.slice(0, 11).map((p) => {
      const priorRuns = (p.career && p.career[format]) ? p.career[format].runs : 0;
      const mb = calcMentalBonus(p);
      return {
        id: p.id, name: p.fullName,
        baseBatSkill: p.batSkill || 72,
        confidence: mb.conf,
        formScore: mb.fScore,
        form: p.form || (mb.fScore >= 85 ? "ON FIRE" : mb.fScore >= 70 ? "HOT" : mb.fScore < 35 ? "COLD" : "NORMAL"),
        skillBonus: mb.bonus,
        batSkill: Math.max(20, Math.min(99, (p.batSkill || 72) + mb.bonus)),
        battingHand: p.battingHand === "LHB" ? "LHB" : "RHB",
        shotSkills: p.shotSkills || {},
        runs: 0, balls: 0, fours: 0, sixes: 0, out: false, howOut: "not out",
        priorRuns, targetCareerM: nextMilestone(priorRuns, RUN_MILESTONES),
        nearCareerWarned: false, hitCareerDone: false,
        near50Warned: false, hit50: false, near100Warned: false, hit100: false
      };
    });

    // Strictly keep ONLY genuine bowlers (Non-Bowlers cannot bowl!)
    const genuineBowlPool = bowlSquad.filter((p) => isGenuineBowler(p));
    const nonBowlersExcluded = Math.max(0, bowlSquad.length - genuineBowlPool.length);
    const usableBowlPool = genuineBowlPool.length > 0 ? genuineBowlPool : bowlSquad.slice(0, 5);
    const bowlers = [...usableBowlPool]
      .sort((a, b) => (b.bowlSkill || 40) - (a.bowlSkill || 40))
      .slice(0, 11)
      .map((p) => {
        const priorW = (p.career && p.career[format]) ? p.career[format].wickets : 0;
        const mb = calcMentalBonus(p);
        return {
          id: p.id, name: p.fullName,
          baseBowlSkill: p.bowlSkill || 45,
          confidence: mb.conf,
          formScore: mb.fScore,
          form: p.form || (mb.fScore >= 85 ? "ON FIRE" : mb.fScore >= 70 ? "HOT" : mb.fScore < 35 ? "COLD" : "NORMAL"),
          skillBonus: mb.bonus,
          bowlSkill: Math.max(18, Math.min(99, (p.bowlSkill || 45) + mb.bonus)),
          bowlingStyle: p.bowlingStyle || "None (Non-Bowler)",
          bowlVariations: p.bowlVariations || {},
          varList: getBowlerVariations(p),
          balls: 0, runs: 0, wickets: 0,
          priorW, targetWktM: nextMilestone(priorW, WKT_MILESTONES),
          nearWktWarned: false, hitWktDone: false, near5ferWarned: false, hit5fer: false
        };
      });

    const commentary = [];
    if (isFollowOn) {
      commentary.push({
        type: "milestone-hit",
        text: `[FOLLOW-ON ENFORCED] ${teamObj.name} asked to bat again immediately!`
      });
    }
    batters.slice(0, 4).forEach((b) => {
      if (b.targetCareerM && (b.targetCareerM - b.priorRuns) <= 45) {
        commentary.push({
          type: "milestone-near",
          text: `[MILESTONE WATCH] ${b.name} (${b.battingHand}) needs ${b.targetCareerM - b.priorRuns} runs for ${b.targetCareerM} ${format} career runs!`
        });
      }
    });
    bowlers.slice(0, 4).forEach((bw) => {
      if (bw.targetWktM && (bw.targetWktM - bw.priorW) <= 3) {
        commentary.push({
          type: "milestone-near",
          text: `[MILESTONE WATCH] ${bw.name} (${bw.bowlingStyle}) is ${bw.targetWktM - bw.priorW} wicket(s) away from ${bw.targetWktM} ${format} career wickets!`
        });
      }
    });

    return {
      team: teamObj.name,
      teamCode: teamObj.code,
      bowlTeam: bowlTeamObj.name,
      bowlTeamCode: bowlTeamObj.code,
      runs: 0, wickets: 0, balls: 0,
      maxOvers, maxBalls: maxOvers * 6,
      oversText: "0.0",
      target: target !== undefined ? target : null,
      declared: false,
      isFollowOn: !!isFollowOn,
      batters, bowlers, nonBowlersExcluded,
      striker: 0, nonStriker: 1, nextBat: 2,
      activeBowlerIdx: 0,
      lastOverBowlerIdx: -1,
      overPlan: {},
      fieldPreset: format === "TEST" ? "attacking" : "balanced",
      fieldPositions: cloneFielders(format === "TEST" ? "attacking" : "balanced"),
      lastBalls: [],
      shotEvents: [],
      variationWickets: {},
      commentary,
      completed: false
    };
  }

  function getTeamTotalRuns(session, code) {
    return (session.innings || []).reduce((sum, inn) => sum + (inn.teamCode === code ? inn.runs : 0), 0);
  }

  function getTestLeadText(session) {
    if (!session || session.format !== "TEST" || !session.innings.length) return "";
    const inn = session.innings[session.currentInningsIdx];
    if (!inn) return "";
    if (session.currentInningsIdx === 0) return "1st Innings";
    const batTotal = getTeamTotalRuns(session, inn.teamCode);
    const bowlTotal = getTeamTotalRuns(session, inn.bowlTeamCode);
    const diff = batTotal - bowlTotal;
    if (inn.target !== null) {
      const need = Math.max(0, inn.target - inn.runs);
      return `${inn.teamCode} need ${need} runs to win`;
    }
    if (diff > 0) return `${inn.teamCode} lead by ${diff} runs`;
    if (diff < 0) return `${inn.teamCode} trail by ${Math.abs(diff)} runs`;
    return "Scores Level";
  }

  function getBowlerOverCap(session) {
    const inn = session.innings[session.currentInningsIdx];
    return maxOversForBowler(session.format, inn ? inn.maxOvers : 50);
  }

  function isBowlerEligible(session, inn, bIdx) {
    if (bIdx < 0 || bIdx >= inn.bowlers.length) return false;
    const cap = maxOversForBowler(session.format, inn.maxOvers);
    const bw = inn.bowlers[bIdx];
    if (!isGenuineBowler(bw)) return false;
    if (Math.floor(bw.balls / 6) >= cap) return false;
    if (bIdx === inn.lastOverBowlerIdx && inn.bowlers.length > 1) return false;
    return true;
  }

  function pickNextBowlerIdx(session, inn, preferredBowlerId) {
    const overNum = Math.floor(inn.balls / 6) + 1;
    if (preferredBowlerId) {
      const idx = inn.bowlers.findIndex((b) => b.id === preferredBowlerId);
      if (idx !== -1 && isBowlerEligible(session, inn, idx)) return idx;
    }
    const plannedId = inn.overPlan && inn.overPlan[String(overNum)];
    if (plannedId) {
      const idx = inn.bowlers.findIndex((b) => b.id === plannedId);
      if (idx !== -1 && isBowlerEligible(session, inn, idx)) return idx;
    }
    const primaryPool = Math.min(6, inn.bowlers.length);
    for (let step = 0; step < primaryPool; step++) {
      const cand = (overNum - 1 + step) % primaryPool;
      if (isBowlerEligible(session, inn, cand)) return cand;
    }
    for (let i = 0; i < inn.bowlers.length; i++) {
      if (isBowlerEligible(session, inn, i)) return i;
    }
    return 0;
  }

  function autoFillBowlingPlan(session) {
    const inn = session.innings[session.currentInningsIdx];
    if (!inn) return {};
    const cap = maxOversForBowler(session.format, inn.maxOvers);
    const startOver = Math.floor(inn.balls / 6) + 1;
    const endOver = session.format === "TEST" ? Math.min(450, startOver + 29) : inn.maxOvers;

    const usedOvers = {};
    inn.bowlers.forEach((b) => { usedOvers[b.id] = Math.floor(b.balls / 6); });

    let pool = inn.bowlers.filter((b) => isGenuineBowler(b));
    if (!pool.length) pool = inn.bowlers.slice(0, 5);

    let prevId = (inn.lastOverBowlerIdx >= 0 && inn.bowlers[inn.lastOverBowlerIdx])
      ? inn.bowlers[inn.lastOverBowlerIdx].id
      : null;
    if (inn.balls % 6 !== 0 && inn.bowlers[inn.activeBowlerIdx]) {
      prevId = inn.bowlers[inn.activeBowlerIdx].id;
    }

    const plan = { ...(inn.overPlan || {}) };
    for (let ov = startOver; ov <= endOver; ov++) {
      if (ov === startOver && inn.balls % 6 !== 0 && inn.bowlers[inn.activeBowlerIdx]) {
        plan[String(ov)] = inn.bowlers[inn.activeBowlerIdx].id;
        continue;
      }
      const candidates = pool
        .filter((b) => b.id !== prevId && (usedOvers[b.id] || 0) < cap)
        .sort((a, b) => (usedOvers[a.id] - usedOvers[b.id]) || (b.bowlSkill - a.bowlSkill));
      const chosen = candidates[0] || inn.bowlers.find((b) => b.id !== prevId && (usedOvers[b.id] || 0) < cap) || inn.bowlers[0];
      if (chosen) {
        plan[String(ov)] = chosen.id;
        usedOvers[chosen.id] = (usedOvers[chosen.id] || 0) + 1;
        prevId = chosen.id;
      }
    }
    inn.overPlan = plan;
    return plan;
  }

  function finalizeMatch(session, winnerObj, summaryText) {
    session.status = "FINISHED";
    session.winner = winnerObj || null;
    session.summary = summaryText;
    const allBats = session.innings.flatMap((i) => i.batters).sort((a, b) => b.runs - a.runs);
    const allBowls = session.innings.flatMap((i) => i.bowlers).sort((a, b) => b.wickets - a.wickets || a.runs - b.runs);
    if (allBowls[0] && allBowls[0].wickets >= 5 && (!allBats[0] || allBats[0].runs < 95)) {
      session.motm = `${allBowls[0].name} (${allBowls[0].wickets}/${allBowls[0].runs})`;
    } else {
      session.motm = allBats[0] ? `${allBats[0].name} (${allBats[0].runs} off ${allBats[0].balls})` : "-";
    }
  }

  function getTeamAndSquad(session, code) {
    if (code === session.teamA.code) return { team: session.teamA, squad: session.squadA };
    return { team: session.teamB, squad: session.squadB };
  }

  function startTestInnings3(session, enforceFollowOn) {
    const team1Code = session.innings[0].teamCode;
    const team2Code = session.innings[0].bowlTeamCode;
    const t1 = getTeamAndSquad(session, team1Code);
    const t2 = getTeamAndSquad(session, team2Code);

    if (session.testMeta) {
      session.testMeta.followOnEnforced = !!enforceFollowOn;
      session.testMeta.awaitingFollowOn = false;
    }

    const batSide = enforceFollowOn ? t2 : t1;
    const bowlSide = enforceFollowOn ? t1 : t2;
    const remOvers = Math.max(1, Math.ceil((TEST_MATCH_BALLS - (session.testMeta ? session.testMeta.totalMatchBalls : 0)) / 6));

    session.innings.push(buildInningsState({
      teamObj: batSide.team,
      bowlTeamObj: bowlSide.team,
      batSquad: batSide.squad,
      bowlSquad: bowlSide.squad,
      format: "TEST",
      maxOvers: remOvers,
      target: null,
      isFollowOn: !!enforceFollowOn
    }));
    session.currentInningsIdx = 2;
    session.status = "LIVE";
    return session;
  }

  function chooseFollowOn(session, enforce) {
    if (!session || session.status !== "FOLLOW_ON_DECISION") return session;
    return startTestInnings3(session, !!enforce);
  }

  function advanceToNextInningsOrFinish(session) {
    const curInn = session.innings[session.currentInningsIdx];
    curInn.completed = true;

    const isTest = session.format === "TEST";

    // ==================== REAL 5-DAY TEST CRICKET FLOW ====================
    if (isTest) {
      const tm = session.testMeta;
      const team1Code = session.innings[0].teamCode;
      const team2Code = session.innings[0].bowlTeamCode;
      const t1 = getTeamAndSquad(session, team1Code);
      const t2 = getTeamAndSquad(session, team2Code);

      // Check if Innings 4 just finished (win / tie / loss)
      if (session.currentInningsIdx === 3) {
        const inn4 = session.innings[3];
        const batSide = getTeamAndSquad(session, inn4.teamCode);
        const bowlSide = getTeamAndSquad(session, inn4.bowlTeamCode);

        if (inn4.target !== null && inn4.runs >= inn4.target) {
          finalizeMatch(session, batSide.team, `${batSide.team.name} won by ${10 - inn4.wickets} wickets`);
          return { inningsEnded: true, matchEnded: true };
        }
        if (inn4.wickets >= 10) {
          if (inn4.target !== null && inn4.runs === inn4.target - 1) {
            finalizeMatch(session, null, "Test Match Tied!");
          } else {
            const margin = Math.max(1, (inn4.target || 1) - 1 - inn4.runs);
            finalizeMatch(session, bowlSide.team, `${bowlSide.team.name} won by ${margin} runs`);
          }
          return { inningsEnded: true, matchEnded: true };
        }
        // Ran out of 450 overs / 5 days
        finalizeMatch(session, null, "Test Match Drawn (5 Days / 450 Overs Completed)");
        return { inningsEnded: true, matchEnded: true };
      }

      // Check if 450 overs exhausted before Innings 4 finished
      if (tm && tm.totalMatchBalls >= TEST_MATCH_BALLS) {
        // Check if Innings 3 ended in an Innings Victory on the exact last ball!
        if (session.currentInningsIdx === 2) {
          const t1Tot = getTeamTotalRuns(session, team1Code);
          const t2Tot = getTeamTotalRuns(session, team2Code);
          if (tm.followOnEnforced && t2Tot < t1Tot && curInn.wickets >= 10) {
            finalizeMatch(session, t1.team, `${t1.team.name} won by an innings and ${t1Tot - t2Tot} runs`);
            return { inningsEnded: true, matchEnded: true };
          }
          if (!tm.followOnEnforced && t1Tot < t2Tot && curInn.wickets >= 10) {
            finalizeMatch(session, t2.team, `${t2.team.name} won by an innings and ${t2Tot - t1Tot} runs`);
            return { inningsEnded: true, matchEnded: true };
          }
        }
        finalizeMatch(session, null, "Test Match Drawn (5 Days / 450 Overs Completed)");
        return { inningsEnded: true, matchEnded: true };
      }

      // Innings 1 -> Start Innings 2
      if (session.currentInningsIdx === 0) {
        const remOvers = Math.max(1, Math.ceil((TEST_MATCH_BALLS - tm.totalMatchBalls) / 6));
        session.innings.push(buildInningsState({
          teamObj: t2.team, bowlTeamObj: t1.team,
          batSquad: t2.squad, bowlSquad: t1.squad,
          format: "TEST", maxOvers: remOvers, target: null
        }));
        session.currentInningsIdx = 1;
        return { inningsEnded: true, matchEnded: false };
      }

      // Innings 2 -> Check ICC 200+ Run Follow-On Rule!
      if (session.currentInningsIdx === 1) {
        const lead = session.innings[0].runs - session.innings[1].runs;
        if (lead >= 200) {
          if (team1Code === "ABR" && !session.skipInteractiveDecisions) {
            tm.awaitingFollowOn = true;
            session.status = "FOLLOW_ON_DECISION";
            return { inningsEnded: true, matchEnded: false, awaitingFollowOn: true };
          }
          // AI Follow-On Decision
          const remBalls = TEST_MATCH_BALLS - tm.totalMatchBalls;
          const aiEnforce = (lead >= 225 || remBalls <= 1350);
          startTestInnings3(session, aiEnforce);
          return { inningsEnded: true, matchEnded: false };
        }
        startTestInnings3(session, false);
        return { inningsEnded: true, matchEnded: false };
      }

      // Innings 3 -> Check Innings Victory OR Setup Innings 4 Chase Target!
      if (session.currentInningsIdx === 2) {
        const t1Tot = getTeamTotalRuns(session, team1Code);
        const t2Tot = getTeamTotalRuns(session, team2Code);

        if (tm.followOnEnforced) {
          // Team 2 batted Innings 2 & Innings 3
          if (t2Tot < t1Tot) {
            finalizeMatch(session, t1.team, `${t1.team.name} won by an innings and ${t1Tot - t2Tot} runs`);
            return { inningsEnded: true, matchEnded: true };
          }
          // Team 1 chases target in Innings 4
          const target = Math.max(1, t2Tot - t1Tot + 1);
          const remOvers = Math.max(1, Math.ceil((TEST_MATCH_BALLS - tm.totalMatchBalls) / 6));
          session.innings.push(buildInningsState({
            teamObj: t1.team, bowlTeamObj: t2.team,
            batSquad: t1.squad, bowlSquad: t2.squad,
            format: "TEST", maxOvers: remOvers, target
          }));
          session.currentInningsIdx = 3;
          return { inningsEnded: true, matchEnded: false };
        } else {
          // Normal order: Team 1 batted Innings 1 & Innings 3
          if (t1Tot < t2Tot) {
            finalizeMatch(session, t2.team, `${t2.team.name} won by an innings and ${t2Tot - t1Tot} runs`);
            return { inningsEnded: true, matchEnded: true };
          }
          // Team 2 chases target in Innings 4
          const target = Math.max(1, t1Tot - t2Tot + 1);
          const remOvers = Math.max(1, Math.ceil((TEST_MATCH_BALLS - tm.totalMatchBalls) / 6));
          session.innings.push(buildInningsState({
            teamObj: t2.team, bowlTeamObj: t1.team,
            batSquad: t2.squad, bowlSquad: t1.squad,
            format: "TEST", maxOvers: remOvers, target
          }));
          session.currentInningsIdx = 3;
          return { inningsEnded: true, matchEnded: false };
        }
      }
    }

    // ==================== LIMITED OVERS (ODI / T20I / T10) FLOW ====================
    if (session.currentInningsIdx === 0) {
      const prevBatIsA = curInn.teamCode === session.teamA.code;
      const nextBatTeam = prevBatIsA ? session.teamB : session.teamA;
      const nextBowlTeam = prevBatIsA ? session.teamA : session.teamB;
      const nextBatSq = prevBatIsA ? session.squadB : session.squadA;
      const nextBowlSq = prevBatIsA ? session.squadA : session.squadB;
      const nextOvers = session.format === "T10" ? 10 : session.format === "T20I" ? 20 : 50;

      session.innings.push(buildInningsState({
        teamObj: nextBatTeam, bowlTeamObj: nextBowlTeam,
        batSquad: nextBatSq, bowlSquad: nextBowlSq,
        format: session.format, maxOvers: nextOvers, target: session.innings[0].runs + 1
      }));
      session.currentInningsIdx = 1;
      return { inningsEnded: true, matchEnded: false };
    }

    const firstTeam = session.innings[0].teamCode === session.teamA.code ? session.teamA : session.teamB;
    const secondTeam = firstTeam.code === session.teamA.code ? session.teamB : session.teamA;
    const inn1 = session.innings[0], inn2 = session.innings[1];
    if (inn2.runs > inn1.runs) {
      finalizeMatch(session, secondTeam, `${secondTeam.name} won by ${10 - inn2.wickets} wickets`);
    } else if (inn1.runs > inn2.runs) {
      finalizeMatch(session, firstTeam, `${firstTeam.name} won by ${inn1.runs - inn2.runs} runs`);
    } else {
      const soWin = Math.random() < 0.5 ? firstTeam : secondTeam;
      finalizeMatch(session, soWin, `Match Tied! ${soWin.name} won Super Over`);
    }
    return { inningsEnded: true, matchEnded: true };
  }

  function declareInnings(session) {
    if (!session || session.format !== "TEST" || session.status !== "LIVE") return null;
    if (session.currentInningsIdx >= 3) return null; // Cannot declare 4th innings chase
    const inn = session.innings[session.currentInningsIdx];
    if (!inn || inn.completed) return null;
    inn.declared = true;
    inn.commentary.unshift({
      type: "milestone-hit",
      text: `[INNINGS DECLARED] ${inn.team} declare at ${inn.runs}/${inn.wickets}d (${inn.oversText} ov)!`
    });
    return advanceToNextInningsOrFinish(session);
  }

  function shouldAIDeclare(session, inn) {
    if (session.format !== "TEST" || inn.teamCode === "ABR" || session.currentInningsIdx >= 3) return false;
    if (inn.balls % 6 !== 0) return false; // Check cleanly at end of over
    const tm = session.testMeta;
    const remBalls = TEST_MATCH_BALLS - tm.totalMatchBalls;

    if (session.currentInningsIdx === 0) {
      if (inn.runs >= 530) return true;
      if (inn.runs >= 450 && inn.balls >= 660) return true;
      if (inn.runs >= 380 && remBalls <= 1620) return true; // Leave at least 3 days
    } else if (session.currentInningsIdx === 1) {
      const lead = inn.runs - session.innings[0].runs;
      if (inn.runs >= 540 || (lead >= 260 && inn.balls >= 540)) return true;
      if (lead >= 180 && remBalls <= 900) return true;
    } else if (session.currentInningsIdx === 2 && !tm.followOnEnforced) {
      const lead = getTeamTotalRuns(session, inn.teamCode) - getTeamTotalRuns(session, inn.bowlTeamCode);
      if (lead >= 420) return true;
      if (lead >= 320 && remBalls <= 600) return true; // ~100 overs left to bowl opposition out
      if (lead >= 250 && remBalls <= 420) return true; // ~70 overs left on Day 5
    }
    return false;
  }

  function playBall(session, opts) {
    if (!session || session.status !== "LIVE") return null;
    const o = opts || {};
    const inn = session.innings[session.currentInningsIdx];
    const isTest = session.format === "TEST";
    const tm = isTest ? session.testMeta : null;

    if (tm) tm.breakBanner = null;

    if (inn.completed || inn.wickets >= 10 || (!isTest && inn.balls >= inn.maxBalls) || (isTest && tm.totalMatchBalls >= TEST_MATCH_BALLS) || (inn.target !== null && inn.runs >= inn.target)) {
      const adv = advanceToNextInningsOrFinish(session);
      return { inningsComplete: adv.inningsEnded, matchComplete: adv.matchEnded, skipped: true };
    }

    if (inn.balls % 6 === 0) {
      inn.activeBowlerIdx = pickNextBowlerIdx(session, inn, o.bowlerId);
    }

    const bowler = inn.bowlers[inn.activeBowlerIdx] || inn.bowlers[0];
    const cur = inn.batters[inn.striker];
    inn.balls++;
    inn.oversText = fmtOvers(inn.balls);
    bowler.balls++;
    cur.balls++;

    if (isTest && tm) {
      tm.dayBalls++;
      tm.totalMatchBalls++;
    }

    // Apply Day 4/5 Test pitch deterioration naturally
    const basePitch = session.stadium.pitch;
    const pitch = isTest && tm && tm.day >= 4
      ? {
          batting: Math.max(3, basePitch.batting - (tm.day === 5 ? 1.5 : 0.8)),
          pace: basePitch.pace,
          spin: Math.min(10, basePitch.spin + (tm.day === 5 ? 2.5 : 1.5)),
          swing: basePitch.swing,
          dew: basePitch.dew
        }
      : basePitch;

    const isT20 = session.format === "T20I" || session.format === "T10";
    const isOldBall = isTest ? ((inn.balls % 480) > 240) : (inn.balls > inn.maxBalls * 0.55);

    const delivery = pickDelivery(bowler, pitch, isOldBall, o.variationNum);
    const varSkill = (bowler.bowlVariations && bowler.bowlVariations[String(delivery.num)]) || bowler.bowlSkill;
    const effectiveBowl = Math.round((bowler.bowlSkill * 0.65) + (varSkill * 0.35));

    let batRating = cur.batSkill;
    if (o.shotNum && cur.shotSkills && cur.shotSkills[String(o.shotNum)]) {
      batRating = Math.round(cur.batSkill * 0.6 + cur.shotSkills[String(o.shotNum)] * 0.4);
    }
    const edge = (batRating - effectiveBowl) / 240;

    const aggMap = {
      defensive: { w: -0.015, r: -0.10 },
      balanced:  { w: 0.0,    r: 0.0   },
      attacking: { w: 0.016,  r: 0.08  },
      loft:      { w: 0.038,  r: 0.16  }
    };
    const lenMap = {
      yorker: { w: 0.010, r: -0.06 },
      full:   { w: 0.004, r: 0.03  },
      good:   { w: 0.006, r: -0.02 },
      short:  { w: 0.008, r: 0.05  }
    };
    const aggMod = aggMap[o.aggression] || aggMap.balanced;
    const lenMod = lenMap[o.length] || { w: 0, r: 0 };

    let timingRunBoost = 0;
    let timingWktDelta = 0;
    if (o.timingQuality === "perfect") {
      if (o.timingRole === "bowl") { timingWktDelta = 0.038; timingRunBoost = -0.14; }
      else { timingWktDelta = -0.022; timingRunBoost = 0.16; }
    } else if (o.timingQuality === "good") {
      if (o.timingRole === "bowl") { timingWktDelta = 0.012; timingRunBoost = -0.05; }
      else { timingWktDelta = -0.006; timingRunBoost = 0.06; }
    } else if (o.timingQuality === "poor") {
      if (o.timingRole === "bowl") { timingWktDelta = -0.018; timingRunBoost = 0.14; }
      else { timingWktDelta = 0.045; timingRunBoost = -0.14; }
    }

    const pitchBatBoost = (pitch.batting - 6) * 0.012;
    const pitchBowlBoost = ((pitch.pace + pitch.spin + pitch.swing) / 3 - 6) * 0.004;

    // Factor in custom field placement (attacking close catchers vs boundary riders)
    const activeFielders = (inn.fieldPositions && inn.fieldPositions.length === 9)
      ? inn.fieldPositions
      : cloneFielders(inn.fieldPreset || "balanced");
    const closeCatchers = activeFielders.filter((f) => Math.hypot(f.x - 180, f.y - 108) <= 68).length;
    const circleCounts = countFieldersInsideCircle(activeFielders);
    const fieldWktBonus = (closeCatchers - 1) * 0.0055; // More slips/short-leg = higher catch/edge chance!
    const fieldBoundaryMod = (circleCounts.outside >= 5 ? -0.045 : circleCounts.outside <= 2 ? 0.035 : 0);

    const confRunBonus = ((typeof cur.confidence === 'number' ? cur.confidence : 70) - 60) * 0.0014;
    const confWktControl = ((typeof bowler.confidence === 'number' ? bowler.confidence : 70) - 60) * 0.00042 - ((typeof cur.confidence === 'number' ? cur.confidence : 70) - 60) * 0.00028;
    let wChance = (isTest ? 0.020 : isT20 ? 0.048 : 0.032) + pitchBowlBoost + aggMod.w + lenMod.w + timingWktDelta + fieldWktBonus + confWktControl - edge * 0.65;
    wChance = Math.min(0.22, Math.max(0.008, wChance));

    let runs = 0;
    let isWicket = false;
    let dismissalType = "";
    let shot = null;
    let commLine = "";

    if (Math.random() < wChance) {
      isWicket = true;
      inn.wickets++;
      cur.out = true;
      bowler.wickets++;
      const dTypes = o.length === "yorker"
        ? ["Bowled", "LBW"]
        : o.length === "short"
          ? ["Caught", "Caught behind"]
          : ["Caught", "Bowled", "LBW", "Caught behind"];
      dismissalType = dTypes[Math.floor(Math.random() * dTypes.length)];
      cur.howOut = `${dismissalType} b ${bowler.name}`;

      const vKey = `#${delivery.num} ${delivery.name}`;
      inn.variationWickets[vKey] = (inn.variationWickets[vKey] || 0) + 1;
      inn.lastBalls.push({ label: "W", kind: "wicket" });
      if (inn.lastBalls.length > 12) inn.lastBalls.shift();

      commLine = `${inn.oversText} ov — WICKET! ${cur.name} ${dismissalType} by ${bowler.name} (${bowler.bowlingStyle}) off #${delivery.num} ${delivery.name} for ${cur.runs} (${cur.balls}). Score: ${inn.runs}/${inn.wickets}`;
      inn.commentary.unshift({ type: "wicket", text: commLine });

      const totW = bowler.priorW + bowler.wickets;
      if (bowler.targetWktM && !bowler.hitWktDone && totW === bowler.targetWktM) {
        bowler.hitWktDone = true;
        inn.commentary.unshift({ type: "milestone-hit", text: `[MILESTONE REACHED] ${bowler.name} claims ${bowler.targetWktM} career ${session.format} wickets!` });
      } else if (bowler.targetWktM && !bowler.nearWktWarned && (bowler.targetWktM - totW) === 1) {
        bowler.nearWktWarned = true;
        inn.commentary.unshift({ type: "milestone-near", text: `[MILESTONE WATCH] ${bowler.name} is 1 wicket away from ${bowler.targetWktM} ${session.format} wickets!` });
      }
      if (bowler.wickets === 4 && !bowler.near5ferWarned) {
        bowler.near5ferWarned = true;
        inn.commentary.unshift({ type: "milestone-near", text: `[MILESTONE WATCH] ${bowler.name} has 4/${bowler.runs} — 1 wicket away from a 5-fer!` });
      } else if (bowler.wickets === 5 && !bowler.hit5fer) {
        bowler.hit5fer = true;
        inn.commentary.unshift({ type: "milestone-hit", text: `[MILESTONE REACHED] FIVE-FOR! ${bowler.name} has 5/${bowler.runs}!` });
      }

      if (inn.nextBat < 11) inn.striker = inn.nextBat++;
    } else {
      const roll = Math.random() + pitchBatBoost + edge + aggMod.r + lenMod.r + timingRunBoost + fieldBoundaryMod + confRunBonus;
      if (isT20) {
        if (roll > 0.90) runs = 6;
        else if (roll > 0.76) runs = 4;
        else if (roll > 0.72) runs = 3;
        else if (roll > 0.60) runs = 2;
        else if (roll > 0.34) runs = 1;
      } else if (isTest) {
        if (roll > 0.975) runs = 6;
        else if (roll > 0.87) runs = 4;
        else if (roll > 0.83) runs = 3;
        else if (roll > 0.75) runs = 2;
        else if (roll > 0.54) runs = 1;
      } else {
        if (roll > 0.94) runs = 6;
        else if (roll > 0.81) runs = 4;
        else if (roll > 0.77) runs = 3;
        else if (roll > 0.66) runs = 2;
        else if (roll > 0.40) runs = 1;
      }

      shot = pickBattingShot(cur, runs, o.shotNum);

      // Check ACTUAL placed fielder proximity to the shot landing zone!
      let fieldNote = "";
      if (shot && runs > 0 && runs < 6) {
        const sx = 20 + shot.x, sy = 10 + shot.y;
        let nearestF = activeFielders[0], minDist = 1e9;
        activeFielders.forEach((f) => {
          const d = Math.hypot(f.x - sx, f.y - sy);
          if (d < minDist) { minDist = d; nearestF = f; }
        });
        if (runs === 4 && minDist <= 42 && Math.random() < 0.62) {
          runs = minDist <= 24 ? 1 : 2;
          fieldNote = " [Field Save at " + nearestF.name + "!]";
        } else if (runs === 2 && minDist >= 82 && Math.random() < 0.38) {
          runs = 4;
          fieldNote = " [Pierces huge gap!]";
        }
      }

      inn.runs += runs;
      cur.runs += runs;
      bowler.runs += runs;
      const kind = runs === 6 ? "six" : runs === 4 ? "four" : runs === 0 ? "dot" : "run";
      inn.lastBalls.push({ label: String(runs), kind });
      if (inn.lastBalls.length > 12) inn.lastBalls.shift();

      if (runs > 0) {
        inn.shotEvents.push({
          runs, num: shot.num, name: shot.name, x: shot.x, y: shot.y,
          hand: cur.battingHand, batter: cur.name, delivery: delivery.name,
          bowler: bowler.name, overBall: inn.oversText
        });
        if (inn.shotEvents.length > 120) inn.shotEvents.shift();
      }

      if (runs === 6) {
        cur.sixes++;
        commLine = `${inn.oversText} ov — SIX! Massive #${shot.num} ${shot.name} by ${cur.name} (${cur.battingHand}) off ${bowler.name}'s #${delivery.num} ${delivery.name}!`;
        inn.commentary.unshift({ type: "boundary", text: commLine });
      } else if (runs === 4) {
        cur.fours++;
        commLine = `${inn.oversText} ov — FOUR! Crisp #${shot.num} ${shot.name} by ${cur.name} (${cur.battingHand}) off ${bowler.name}'s #${delivery.num} ${delivery.name}.${fieldNote}`;
        inn.commentary.unshift({ type: "boundary", text: commLine });
      } else if (runs > 0) {
        commLine = `${inn.oversText} ov — ${runs} run${runs > 1 ? "s" : ""}: ${cur.name} plays #${shot.num} ${shot.name} off ${bowler.name}'s #${delivery.num} ${delivery.name}.${fieldNote}`;
        inn.commentary.unshift({ type: "", text: commLine });
      } else {
        commLine = `${inn.oversText} ov — Dot ball. ${bowler.name} bowls #${delivery.num} ${delivery.name}; ${cur.name} defends solidly.`;
        inn.commentary.unshift({ type: "", text: commLine });
      }

      if (!cur.hit50 && cur.runs >= 50) {
        cur.hit50 = true;
        inn.commentary.unshift({ type: "milestone-hit", text: `[MILESTONE REACHED] FIFTY for ${cur.name}! (${cur.runs} off ${cur.balls} balls)` });
      } else if (!cur.near50Warned && cur.runs >= 44 && cur.runs < 50) {
        cur.near50Warned = true;
        inn.commentary.unshift({ type: "milestone-near", text: `[MILESTONE WATCH] ${cur.name} on ${cur.runs} — closing in on a half-century!` });
      }
      if (!cur.hit100 && cur.runs >= 100) {
        cur.hit100 = true;
        inn.commentary.unshift({ type: "milestone-hit", text: `[MILESTONE REACHED] CENTURY! Brilliant hundred by ${cur.name} (${cur.runs} off ${cur.balls})!` });
      } else if (!cur.near100Warned && cur.runs >= 92 && cur.runs < 100) {
        cur.near100Warned = true;
        inn.commentary.unshift({ type: "milestone-near", text: `[MILESTONE WATCH] Nervous 90s! ${cur.name} on ${cur.runs} — ${100 - cur.runs} away from a century!` });
      }
      const totalCareerR = cur.priorRuns + cur.runs;
      if (cur.targetCareerM && !cur.hitCareerDone && totalCareerR >= cur.targetCareerM) {
        cur.hitCareerDone = true;
        inn.commentary.unshift({ type: "milestone-hit", text: `[MILESTONE REACHED] ${cur.name} crosses ${cur.targetCareerM} ${session.format} career runs!` });
      } else if (cur.targetCareerM && !cur.nearCareerWarned && (cur.targetCareerM - totalCareerR) > 0 && (cur.targetCareerM - totalCareerR) <= 10) {
        cur.nearCareerWarned = true;
        inn.commentary.unshift({ type: "milestone-near", text: `[MILESTONE WATCH] ${cur.name} needs just ${cur.targetCareerM - totalCareerR} runs for ${cur.targetCareerM} ${session.format} career runs!` });
      }

      if (runs % 2 === 1) [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker];
    }

    const overComplete = inn.balls % 6 === 0;
    if (overComplete) {
      inn.lastOverBowlerIdx = inn.activeBowlerIdx;
      [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker];
    }

    // Track 5-Day Test Session Breaks (30 ov Lunch, 60 ov Tea, 90 ov Stumps)
    let testBreak = null;
    if (isTest && tm) {
      if (tm.dayBalls === TEST_SESSION_BALLS) {
        tm.session = 2;
        testBreak = { kind: "LUNCH", title: `LUNCH BREAK — Day ${tm.day}`, sub: `30 overs completed in Session 1 · ${inn.team} ${inn.runs}/${inn.wickets}` };
        tm.breakBanner = testBreak;
        inn.commentary.unshift({ type: "milestone-near", text: `[LUNCH — DAY ${tm.day}] 30 overs bowled. ${inn.team} ${inn.runs}/${inn.wickets} (${getTestLeadText(session)}).` });
      } else if (tm.dayBalls === TEST_SESSION_BALLS * 2) {
        tm.session = 3;
        testBreak = { kind: "TEA", title: `TEA BREAK — Day ${tm.day}`, sub: `60 overs completed today · ${inn.team} ${inn.runs}/${inn.wickets}` };
        tm.breakBanner = testBreak;
        inn.commentary.unshift({ type: "milestone-near", text: `[TEA — DAY ${tm.day}] 60 overs bowled. ${inn.team} ${inn.runs}/${inn.wickets} (${getTestLeadText(session)}).` });
      } else if (tm.dayBalls >= TEST_DAY_BALLS) {
        const finishedDay = tm.day;
        if (tm.day < TEST_MAX_DAYS) {
          testBreak = { kind: "STUMPS", title: `STUMPS — DAY ${finishedDay} CLOSE`, sub: `90 overs completed! Day ${finishedDay + 1} begins next · ${inn.team} ${inn.runs}/${inn.wickets}` };
          tm.breakBanner = testBreak;
          inn.commentary.unshift({ type: "milestone-hit", text: `[STUMPS — DAY ${finishedDay}] 90 overs completed! ${inn.team} ${inn.runs}/${inn.wickets}. Play resumes Day ${finishedDay + 1}.` });
          tm.day++;
          tm.dayBalls = 0;
          tm.session = 1;
        } else {
          testBreak = { kind: "STUMPS_FINAL", title: "STUMPS — DAY 5 CLOSE (450 OVERS)", sub: "Full 5-day Test match quota completed." };
          tm.breakBanner = testBreak;
        }
      }
    }

    if (inn.commentary.length > 120) inn.commentary.length = 120;

    let inningsComplete = false;
    let matchComplete = false;
    const targetHit = inn.target !== null && inn.runs >= inn.target;
    const matchClockExpired = isTest && tm && tm.totalMatchBalls >= TEST_MATCH_BALLS;
    const limitedOversDone = !isTest && inn.balls >= inn.maxBalls;

    if (targetHit || inn.wickets >= 10 || limitedOversDone || matchClockExpired) {
      const adv = advanceToNextInningsOrFinish(session);
      inningsComplete = adv.inningsEnded;
      matchComplete = adv.matchEnded;
    } else if (isTest && shouldAIDeclare(session, inn)) {
      const adv = declareInnings(session);
      inningsComplete = !!(adv && adv.inningsEnded);
      matchComplete = !!(adv && adv.matchEnded);
    }

    return {
      runs, isWicket, dismissalType, shot, delivery,
      batterName: cur.name, batterHand: cur.battingHand,
      bowlerName: bowler.name, bowlerStyle: bowler.bowlingStyle,
      scoreText: `${inn.runs}/${inn.wickets}`, oversText: inn.oversText,
      targetX: shot ? shot.x : 160,
      targetY: shot ? shot.y : 120,
      isBoundary: runs === 4 || runs === 6,
      isSix: runs === 6,
      overComplete, inningsComplete, matchComplete, testBreak,
      commentaryLine: commLine
    };
  }

  function createLiveSession({ format, teamA, teamB, squadA, squadB, fullSquadA, stadium, skipXISelection, seriesContext, tournamentContext }) {
    const tossWinner = Math.random() < 0.5 ? teamA : teamB;
    const session = {
      id: "LIVE_" + Date.now(),
      seriesContext: seriesContext || null,
      tournamentContext: tournamentContext || null,
      format, teamA, teamB,
      squadA: squadA || [],
      squadB: squadB || [],
      fullSquadA: fullSquadA || squadA || [],
      benchA: [],
      stadium,
      skipInteractiveDecisions: !!skipXISelection,
      tossWinnerCode: tossWinner.code,
      tossWinnerName: tossWinner.name,
      tossDecision: null,
      toss: "",
      status: tossWinner.code === "ABR" ? "TOSS_DECISION" : "SELECT_XI",
      testMeta: format === "TEST" ? {
        day: 1, maxDays: TEST_MAX_DAYS,
        dayBalls: 0, dayMaxBalls: TEST_DAY_BALLS,
        totalMatchBalls: 0, maxMatchBalls: TEST_MATCH_BALLS,
        session: 1, breakBanner: null,
        followOnEnforced: false, awaitingFollowOn: false
      } : null,
      innings: [],
      currentInningsIdx: 0,
      winner: null,
      summary: "",
      motm: "-",
      recorded: false
    };

    if (tossWinner.code !== "ABR") {
      const decision = (stadium.pitch.dew >= 7 && format !== "TEST") ? "Bowl" : (Math.random() < 0.52 ? "Bat" : "Bowl");
      setTossDecision(session, decision, !!skipXISelection);
    }
    return session;
  }

  function setTossDecision(session, decision, startImmediately) {
    const dec = decision === "Bowl" ? "Bowl" : "Bat";
    session.tossDecision = dec;
    session.toss = `${session.tossWinnerName} won toss & elected to ${dec.toLowerCase()}`;
    if (startImmediately) {
      return confirmPlayingXIAndStart(session, session.squadA, []);
    }
    session.status = "SELECT_XI";
    return session;
  }

  function confirmPlayingXIAndStart(session, selectedXI, benchList) {
    // Ensure exactly 11 players in squadA (pad with temporary reserves only if user's total squad < 11)
    const xi = [...(selectedXI || session.squadA || [])].slice(0, 11);
    let rIdx = xi.length + 1;
    while (xi.length < 11) {
      xi.push({
        id: `RES_ABR_${rIdx}`, countryCode: "ABR",
        fullName: `ABRISTAN Reserve ${rIdx}`, jerseyName: `RES${rIdx}`, jerseyNumber: 80 + rIdx,
        role: rIdx > 7 ? "Fast Bowler" : "Batsman", region: "Samayun",
        battingHand: "RHB", bowlingStyle: rIdx > 7 ? "Right Arm Fast Medium" : "None (Non-Bowler)",
        batSkill: rIdx > 7 ? 45 : 70, bowlSkill: rIdx > 7 ? 74 : 30,
        career: { TEST: { matches: 0, runs: 0, hs: 0, fifties: 0, hundreds: 0, wickets: 0, bestW: 0, bestR: 0 }, ODI: { matches: 0, runs: 0, hs: 0, fifties: 0, hundreds: 0, wickets: 0, bestW: 0, bestR: 0 }, T20I: { matches: 0, runs: 0, hs: 0, fifties: 0, hundreds: 0, wickets: 0, bestW: 0, bestR: 0 } }
      });
      rIdx++;
    }
    session.squadA = xi;
    session.benchA = benchList || [];

    const dec = session.tossDecision || "Bat";
    const tossTeam = session.tossWinnerCode === session.teamA.code ? session.teamA : session.teamB;
    const otherTeam = tossTeam.code === session.teamA.code ? session.teamB : session.teamA;
    const first = dec === "Bat" ? tossTeam : otherTeam;
    const second = first.code === session.teamA.code ? session.teamB : session.teamA;
    const firstSq = first.code === session.teamA.code ? session.squadA : session.squadB;
    const secondSq = second.code === session.teamA.code ? session.squadA : session.squadB;
    const overs = session.format === "T10" ? 10 : session.format === "T20I" ? 20 : session.format === "ODI" ? 50 : 450;

    session.innings = [buildInningsState({
      teamObj: first, bowlTeamObj: second,
      batSquad: firstSq, bowlSquad: secondSq,
      format: session.format, maxOvers: overs, target: null
    })];
    session.currentInningsIdx = 0;
    session.status = "LIVE";
    return session;
  }

  function simOvers(session, mode, opts) {
    if (!session || session.status !== "LIVE") return { ballsSimulated: 0, lastEvent: null };
    const o = opts || {};
    const startInnIdx = session.currentInningsIdx;
    const isTest = session.format === "TEST";
    const tm = isTest ? session.testMeta : null;
    const stopAtInnings = o.stopAtInningsEnd !== false;

    let maxBallsToSim = 6000;
    if (mode === 1 || mode === "1") {
      maxBallsToSim = 6 - (session.innings[startInnIdx].balls % 6);
    } else if (mode === "SESSION" && isTest && tm) {
      const nextSessionMark = (Math.floor(tm.dayBalls / TEST_SESSION_BALLS) + 1) * TEST_SESSION_BALLS;
      maxBallsToSim = Math.max(1, nextSessionMark - tm.dayBalls);
    } else if (mode === "DAY" && isTest && tm) {
      maxBallsToSim = Math.max(1, TEST_DAY_BALLS - tm.dayBalls);
    } else if (mode !== "INNINGS" && mode !== "MATCH") {
      maxBallsToSim = Number(mode) * 6;
    }

    let ballsSimulated = 0;
    let lastEvent = null;
    while (session.status === "LIVE" && ballsSimulated < maxBallsToSim) {
      if (stopAtInnings && mode !== "MATCH" && session.currentInningsIdx !== startInnIdx) break;
      const ev = playBall(session, o.ballOpts || {});
      if (!ev) break;
      lastEvent = ev;
      ballsSimulated++;
      if (ev.matchComplete || session.status !== "LIVE") break;
      if (stopAtInnings && mode !== "MATCH" && ev.inningsComplete) break;
    }
    return {
      ballsSimulated,
      lastEvent,
      inningsEnded: !!(lastEvent && lastEvent.inningsComplete),
      matchEnded: session.status === "FINISHED"
    };
  }

  function toRecordableResult(session) {
    return {
      format: session.format,
      stadium: session.stadium,
      teamA: session.teamA,
      teamB: session.teamB,
      toss: session.toss,
      innings: session.innings,
      winner: session.winner,
      summary: session.summary,
      motm: session.motm
    };
  }

  function simulateMatch({ format, teamA, teamB, squadA, squadB, stadium }) {
    const sess = createLiveSession({
      format, teamA, teamB, squadA, squadB, fullSquadA: squadA, stadium, skipXISelection: true
    });
    if (sess.status === "TOSS_DECISION") {
      const dec = (stadium.pitch.dew >= 7 && format !== "TEST") ? "Bowl" : (Math.random() < 0.52 ? "Bat" : "Bowl");
      setTossDecision(sess, dec, true);
    }
    simOvers(sess, "MATCH", { stopAtInningsEnd: false });
    return toRecordableResult(sess);
  }

  window.AbristanHQ.MatchEngine = {
    fmtOvers,
    isGenuineBowler,
    calcMentalBonus,
    createLiveSession,
    setTossDecision,
    confirmPlayingXIAndStart,
    startAfterToss: (s, d) => setTossDecision(s, d, false),
    chooseFollowOn,
    declareInnings,
    getTestLeadText,
    playBall,
    simOvers,
    FIELD_PRESETS,
    applyFieldPreset,
    countFieldersInsideCircle,
    isInside30Yard,
    autoFillBowlingPlan,
    getBowlerOverCap,
    isBowlerEligible,
    toRecordableResult,
    simulateMatch,

    createWorldCupState(countries, hostCode, excludedCode, format) {
      const safeEx = excludedCode === hostCode
        ? (countries.find((c) => c.code !== hostCode && c.code !== "ABR")?.code || "HKG")
        : excludedCode;

      const sorted = [...countries].sort((a, b) => b.ratings[format] - a.ratings[format]);
      const teams24 = sorted.filter((c) => c.code !== safeEx).slice(0, 24);

      const shuffle = (arr) => {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      };

      const hostObj = teams24.find((c) => c.code === hostCode);
      const others = shuffle(teams24.filter((c) => c.code !== hostCode));
      const ordered = [hostObj, ...others];

      const groupNames = ["Group A", "Group B", "Group C", "Group D"];
      const groups = groupNames.map((name, gIdx) => {
        const tList = [];
        for (let k = 0; k < 6; k++) tList.push(ordered[gIdx + k * 4]);
        const table = tList.map((t) => ({
          code: t.code, name: t.name, isHost: t.code === hostCode, isUser: t.code === "ABR",
          p: 0, w: 0, l: 0, pts: 0, rf: 0, of: 0, ra: 0, oa: 0, nrr: 0
        }));
        const fixtures = [];
        for (let i = 0; i < tList.length; i++) {
          for (let j = i + 1; j < tList.length; j++) {
            fixtures.push({ a: tList[i].code, b: tList[j].code, played: false });
          }
        }
        return { name, table, fixtures };
      });

      return {
        format, hostCode, excludedCode: safeEx, stage: "GROUP_STAGE",
        groups, super12: [], knockouts: { qf: [], sf: [], final: null }, champion: null
      };
    }
  };
})();
