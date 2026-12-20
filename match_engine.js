// File: match_engine.js (v10 — Instant Sim + Interactive Ball-by-Ball Live Match & Over-by-Over Bowling Planner)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  const RUN_MILESTONES = [500, 1000, 2000, 3000, 4000, 5000, 7500, 10000, 12000, 15000];
  const WKT_MILESTONES = [25, 50, 100, 150, 200, 250, 300, 400, 500];

  function fmtOvers(balls) { return `${Math.floor(balls / 6)}.${balls % 6}`; }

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
    return maxInningsOvers;
  }

  function buildInningsState({ teamObj, bowlTeamObj, batSquad, bowlSquad, format, maxOvers, target }) {
    const batters = batSquad.slice(0, 11).map((p) => {
      const priorRuns = (p.career && p.career[format]) ? p.career[format].runs : 0;
      return {
        id: p.id, name: p.fullName, batSkill: p.batSkill || 72,
        battingHand: p.battingHand === "LHB" ? "LHB" : "RHB",
        shotSkills: p.shotSkills || {},
        runs: 0, balls: 0, fours: 0, sixes: 0, out: false, howOut: "not out",
        priorRuns, targetCareerM: nextMilestone(priorRuns, RUN_MILESTONES),
        nearCareerWarned: false, hitCareerDone: false,
        near50Warned: false, hit50: false, near100Warned: false, hit100: false
      };
    });

    const bowlers = [...bowlSquad]
      .sort((a, b) => {
        const aIsB = a.bowlingStyle && a.bowlingStyle !== "None (Non-Bowler)" ? 1 : 0;
        const bIsB = b.bowlingStyle && b.bowlingStyle !== "None (Non-Bowler)" ? 1 : 0;
        if (bIsB !== aIsB) return bIsB - aIsB;
        return (b.bowlSkill || 40) - (a.bowlSkill || 40);
      })
      .slice(0, 11)
      .map((p) => {
        const priorW = (p.career && p.career[format]) ? p.career[format].wickets : 0;
        return {
          id: p.id, name: p.fullName, bowlSkill: p.bowlSkill || 45,
          bowlingStyle: p.bowlingStyle || "None (Non-Bowler)",
          bowlVariations: p.bowlVariations || {},
          varList: getBowlerVariations(p),
          balls: 0, runs: 0, wickets: 0,
          priorW, targetWktM: nextMilestone(priorW, WKT_MILESTONES),
          nearWktWarned: false, hitWktDone: false, near5ferWarned: false, hit5fer: false
        };
      });

    const commentary = [];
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
      batters, bowlers,
      striker: 0, nonStriker: 1, nextBat: 2,
      activeBowlerIdx: 0,
      lastOverBowlerIdx: -1,
      overPlan: {},
      lastBalls: [],
      shotEvents: [],
      variationWickets: {},
      commentary,
      completed: false
    };
  }

  function getBowlerOverCap(session) {
    const inn = session.innings[session.currentInningsIdx];
    return maxOversForBowler(session.format, inn.maxOvers);
  }

  function isBowlerEligible(session, inn, bIdx) {
    if (bIdx < 0 || bIdx >= inn.bowlers.length) return false;
    const cap = maxOversForBowler(session.format, inn.maxOvers);
    const bw = inn.bowlers[bIdx];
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
    const endOver = session.format === "TEST" ? Math.min(inn.maxOvers, startOver + 19) : inn.maxOvers;

    const usedOvers = {};
    inn.bowlers.forEach((b) => { usedOvers[b.id] = Math.floor(b.balls / 6); });

    let pool = inn.bowlers.filter((b) => b.bowlingStyle && b.bowlingStyle !== "None (Non-Bowler)");
    if (pool.length < 5) pool = inn.bowlers.slice(0, Math.min(6, inn.bowlers.length));

    let prevId = inn.lastOverBowlerIdx >= 0 && inn.bowlers[inn.lastOverBowlerIdx]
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

  function advanceToNextInningsOrFinish(session) {
    const curInn = session.innings[session.currentInningsIdx];
    curInn.completed = true;

    const isTest = session.format === "TEST";
    const totalInningsNeeded = isTest ? 4 : 2;
    const nextIdx = session.currentInningsIdx + 1;

    if (nextIdx < totalInningsNeeded) {
      const prevBatIsA = curInn.teamCode === session.teamA.code;
      const nextBatTeam = prevBatIsA ? session.teamB : session.teamA;
      const nextBowlTeam = prevBatIsA ? session.teamA : session.teamB;
      const nextBatSq = prevBatIsA ? session.squadB : session.squadA;
      const nextBowlSq = prevBatIsA ? session.squadA : session.squadB;

      const nextOvers = session.format === "T10" ? 10 : session.format === "T20I" ? 20 : session.format === "ODI" ? 50 : (nextIdx >= 2 ? 70 : 90);
      let nextTarget = null;
      if (!isTest && nextIdx === 1) {
        nextTarget = session.innings[0].runs + 1;
      } else if (isTest && nextIdx === 3) {
        const t1 = session.innings[0].runs + session.innings[2].runs;
        const t2 = session.innings[1].runs;
        nextTarget = Math.max(1, t1 - t2 + 1);
      }

      session.innings.push(buildInningsState({
        teamObj: nextBatTeam,
        bowlTeamObj: nextBowlTeam,
        batSquad: nextBatSq,
        bowlSquad: nextBowlSq,
        format: session.format,
        maxOvers: nextOvers,
        target: nextTarget
      }));
      session.currentInningsIdx = nextIdx;
      return { inningsEnded: true, matchEnded: false };
    }

    session.status = "FINISHED";
    const firstTeam = session.innings[0].teamCode === session.teamA.code ? session.teamA : session.teamB;
    const secondTeam = firstTeam.code === session.teamA.code ? session.teamB : session.teamA;

    if (isTest) {
      const inn1 = session.innings[0], inn2 = session.innings[1], inn3 = session.innings[2], inn4 = session.innings[3];
      const t1 = inn1.runs + inn3.runs;
      const t2 = inn2.runs + inn4.runs;
      if (t2 >= t1 + 1) {
        session.winner = secondTeam;
        session.summary = `${secondTeam.name} won by ${10 - inn4.wickets} wickets`;
      } else if (inn4.wickets >= 10 && t1 > t2) {
        session.winner = firstTeam;
        session.summary = `${firstTeam.name} won by ${t1 - t2} runs`;
      } else if (t1 === t2 && inn4.wickets >= 10) {
        session.winner = null;
        session.summary = "Test Match Tied";
      } else {
        session.winner = null;
        session.summary = "Test Match Drawn";
      }
    } else {
      const inn1 = session.innings[0], inn2 = session.innings[1];
      if (inn2.runs > inn1.runs) {
        session.winner = secondTeam;
        session.summary = `${secondTeam.name} won by ${10 - inn2.wickets} wickets`;
      } else if (inn1.runs > inn2.runs) {
        session.winner = firstTeam;
        session.summary = `${firstTeam.name} won by ${inn1.runs - inn2.runs} runs`;
      } else {
        session.winner = Math.random() < 0.5 ? firstTeam : secondTeam;
        session.summary = `Match Tied! ${session.winner.name} won Super Over`;
      }
    }

    const allBats = session.innings.flatMap((i) => i.batters).sort((a, b) => b.runs - a.runs);
    session.motm = allBats[0] ? `${allBats[0].name} (${allBats[0].runs} off ${allBats[0].balls})` : "-";
    return { inningsEnded: true, matchEnded: true };
  }

  function playBall(session, opts) {
    if (!session || session.status !== "LIVE") return null;
    const o = opts || {};
    const inn = session.innings[session.currentInningsIdx];
    const pitch = session.stadium.pitch;

    if (inn.completed || inn.balls >= inn.maxBalls || inn.wickets >= 10 || (inn.target !== null && inn.runs >= inn.target)) {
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

    const isTest = session.format === "TEST";
    const isT20 = session.format === "T20I" || session.format === "T10";
    const isOldBall = inn.balls > inn.maxBalls * 0.55;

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

    // Live Timing Meter skill bonus (when player uses manual timing)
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

    let wChance = (isTest ? 0.023 : isT20 ? 0.048 : 0.032) + pitchBowlBoost + aggMod.w + lenMod.w + timingWktDelta - edge * 0.65;
    wChance = Math.min(0.20, Math.max(0.008, wChance));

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
      const roll = Math.random() + pitchBatBoost + edge + aggMod.r + lenMod.r + timingRunBoost;
      if (isT20) {
        if (roll > 0.90) runs = 6;
        else if (roll > 0.76) runs = 4;
        else if (roll > 0.72) runs = 3;
        else if (roll > 0.60) runs = 2;
        else if (roll > 0.34) runs = 1;
      } else if (isTest) {
        if (roll > 0.97) runs = 6;
        else if (roll > 0.85) runs = 4;
        else if (roll > 0.81) runs = 3;
        else if (roll > 0.72) runs = 2;
        else if (roll > 0.48) runs = 1;
      } else {
        if (roll > 0.94) runs = 6;
        else if (roll > 0.81) runs = 4;
        else if (roll > 0.77) runs = 3;
        else if (roll > 0.66) runs = 2;
        else if (roll > 0.40) runs = 1;
      }

      inn.runs += runs;
      cur.runs += runs;
      bowler.runs += runs;

      shot = pickBattingShot(cur, runs, o.shotNum);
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
        commLine = `${inn.oversText} ov — FOUR! Crisp #${shot.num} ${shot.name} by ${cur.name} (${cur.battingHand}) off ${bowler.name}'s #${delivery.num} ${delivery.name}.`;
        inn.commentary.unshift({ type: "boundary", text: commLine });
      } else if (runs > 0) {
        commLine = `${inn.oversText} ov — ${runs} run${runs > 1 ? "s" : ""}: ${cur.name} plays #${shot.num} ${shot.name} off ${bowler.name}'s #${delivery.num} ${delivery.name}; batters sprint across.`;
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

    if (inn.commentary.length > 90) inn.commentary.length = 90;

    const overComplete = inn.balls % 6 === 0;
    if (overComplete) {
      inn.lastOverBowlerIdx = inn.activeBowlerIdx;
      [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker];
    }

    let inningsComplete = false;
    let matchComplete = false;
    const targetHit = inn.target !== null && inn.runs >= inn.target;
    if (targetHit || inn.wickets >= 10 || inn.balls >= inn.maxBalls) {
      const adv = advanceToNextInningsOrFinish(session);
      inningsComplete = adv.inningsEnded;
      matchComplete = adv.matchEnded;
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
      overComplete, inningsComplete, matchComplete,
      commentaryLine: commLine
    };
  }

  function createLiveSession({ format, teamA, teamB, squadA, squadB, stadium }) {
    const tossWinner = Math.random() < 0.5 ? teamA : teamB;
    const session = {
      id: "LIVE_" + Date.now(),
      format, teamA, teamB, squadA, squadB, stadium,
      tossWinnerCode: tossWinner.code,
      tossWinnerName: tossWinner.name,
      toss: "",
      status: tossWinner.code === "ABR" ? "TOSS_DECISION" : "LIVE",
      innings: [],
      currentInningsIdx: 0,
      winner: null,
      summary: "",
      motm: "-",
      recorded: false
    };

    if (tossWinner.code !== "ABR") {
      const decision = (stadium.pitch.dew >= 7 && format !== "TEST") ? "Bowl" : (Math.random() < 0.52 ? "Bat" : "Bowl");
      startAfterToss(session, decision);
    }
    return session;
  }

  function startAfterToss(session, decision) {
    const dec = decision === "Bowl" ? "Bowl" : "Bat";
    session.toss = `${session.tossWinnerName} won toss & elected to ${dec.toLowerCase()}`;
    const tossTeam = session.tossWinnerCode === session.teamA.code ? session.teamA : session.teamB;
    const otherTeam = tossTeam.code === session.teamA.code ? session.teamB : session.teamA;
    const first = dec === "Bat" ? tossTeam : otherTeam;
    const second = first.code === session.teamA.code ? session.teamB : session.teamA;
    const firstSq = first.code === session.teamA.code ? session.squadA : session.squadB;
    const secondSq = second.code === session.teamA.code ? session.squadA : session.squadB;
    const overs = session.format === "T10" ? 10 : session.format === "T20I" ? 20 : session.format === "ODI" ? 50 : 90;

    session.innings = [buildInningsState({
      teamObj: first, bowlTeamObj: second,
      batSquad: firstSq, bowlSquad: secondSq,
      format: session.format, maxOvers: overs, target: null
    })];
    session.currentInningsIdx = 0;
    session.status = "LIVE";
    return session;
  }

  function simOvers(session, oversCount, opts) {
    if (!session || session.status !== "LIVE") return { ballsSimulated: 0, lastEvent: null };
    const o = opts || {};
    const startInnIdx = session.currentInningsIdx;
    const stopAtInnings = o.stopAtInningsEnd !== false;
    let maxBallsToSim = oversCount === "INNINGS" || oversCount === "MATCH" ? 6000 : Number(oversCount) * 6;
    if (oversCount === 1) {
      const rem = 6 - (session.innings[startInnIdx].balls % 6);
      maxBallsToSim = rem;
    }

    let ballsSimulated = 0;
    let lastEvent = null;
    while (session.status === "LIVE" && ballsSimulated < maxBallsToSim) {
      if (stopAtInnings && oversCount !== "MATCH" && session.currentInningsIdx !== startInnIdx) break;
      const ev = playBall(session, o.ballOpts || {});
      if (!ev) break;
      lastEvent = ev;
      ballsSimulated++;
      if (ev.matchComplete) break;
      if (stopAtInnings && oversCount !== "MATCH" && ev.inningsComplete) break;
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
    const sess = createLiveSession({ format, teamA, teamB, squadA, squadB, stadium });
    if (sess.status === "TOSS_DECISION") {
      const dec = (stadium.pitch.dew >= 7 && format !== "TEST") ? "Bowl" : (Math.random() < 0.52 ? "Bat" : "Bowl");
      startAfterToss(sess, dec);
    }
    simOvers(sess, "MATCH", { stopAtInningsEnd: false });
    return toRecordableResult(sess);
  }

  window.AbristanHQ.MatchEngine = {
    fmtOvers,
    createLiveSession,
    startAfterToss,
    playBall,
    simOvers,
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
