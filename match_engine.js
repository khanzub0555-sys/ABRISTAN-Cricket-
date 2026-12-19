// File: match_engine.js (Flat root file)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  const RUN_MILESTONES = [500, 1000, 2000, 3000, 4000, 5000, 7500, 10000, 12000, 15000];
  const WKT_MILESTONES = [25, 50, 100, 150, 200, 250, 300, 400, 500];

  function fmtOvers(balls) { return `${Math.floor(balls / 6)}.${balls % 6}`; }

  function nextMilestone(val, list) {
    for (const m of list) {
      if (val < m) return m;
    }
    return null;
  }

  function simulateInnings(teamName, batSquad, bowlSquad, format, maxOvers, pitch, target) {
    const maxBalls = maxOvers * 6;
    let runs = 0, wickets = 0, balls = 0;
    const commentary = [];

    const batters = batSquad.slice(0, 11).map((p) => {
      const priorRuns = (p.career && p.career[format]) ? p.career[format].runs : 0;
      const targetCareerM = nextMilestone(priorRuns, RUN_MILESTONES);
      return {
        id: p.id, name: p.fullName, batSkill: p.batSkill,
        runs: 0, balls: 0, fours: 0, sixes: 0, out: false,
        priorRuns, targetCareerM, nearCareerWarned: false, hitCareerDone: false,
        near50Warned: false, hit50: false, near100Warned: false, hit100: false
      };
    });

    const bowlersPool = [...bowlSquad]
      .sort((a, b) => b.bowlSkill - a.bowlSkill)
      .slice(0, 6)
      .map((p) => {
        const priorW = (p.career && p.career[format]) ? p.career[format].wickets : 0;
        const targetWktM = nextMilestone(priorW, WKT_MILESTONES);
        return {
          id: p.id, name: p.fullName, bowlSkill: p.bowlSkill,
          balls: 0, runs: 0, wickets: 0,
          priorW, targetWktM, nearWktWarned: false, hitWktDone: false, near5ferWarned: false, hit5fer: false
        };
      });

    // Pre-innings milestone watch commentary
    batters.slice(0, 5).forEach((b) => {
      if (b.targetCareerM && (b.targetCareerM - b.priorRuns) <= 45) {
        commentary.push({
          type: "milestone-near",
          text: `[MILESTONE WATCH] ${b.name} needs just ${b.targetCareerM - b.priorRuns} runs to reach ${b.targetCareerM} ${format} career runs!`
        });
      }
    });
    bowlersPool.slice(0, 4).forEach((bw) => {
      if (bw.targetWktM && (bw.targetWktM - bw.priorW) <= 3) {
        commentary.push({
          type: "milestone-near",
          text: `[MILESTONE WATCH] ${bw.name} is ${bw.targetWktM - bw.priorW} wicket(s) away from ${bw.targetWktM} ${format} career wickets!`
        });
      }
    });

    let striker = 0, nonStriker = 1, nextBat = 2;
    const isTest = format === "TEST";
    const isT20 = format === "T20I" || format === "T10";
    const pitchBatBoost = (pitch.batting - 6) * 0.012;
    const pitchBowlBoost = ((pitch.pace + pitch.spin + pitch.swing) / 3 - 6) * 0.004;

    while (balls < maxBalls && wickets < 10) {
      if (target !== null && runs >= target) break;

      const overIdx = Math.floor(balls / 6);
      const bowler = bowlersPool[overIdx % bowlersPool.length];
      balls++;
      bowler.balls++;

      const cur = batters[striker];
      cur.balls++;

      const edge = (cur.batSkill - bowler.bowlSkill) / 240;
      let wChance = (isTest ? 0.023 : isT20 ? 0.05 : 0.032) + pitchBowlBoost - edge * 0.65;
      wChance = Math.min(0.11, Math.max(0.012, wChance));

      if (Math.random() < wChance) {
        wickets++;
        cur.out = true;
        bowler.wickets++;
        const totW = bowler.priorW + bowler.wickets;

        commentary.unshift({
          type: "wicket",
          text: `${fmtOvers(balls)} ov — WICKET! ${bowler.name} removes ${cur.name} for ${cur.runs} (${cur.balls}). Score: ${runs}/${wickets}`
        });

        // Bowler Milestone Watch & Achieved
        if (bowler.targetWktM && !bowler.hitWktDone && totW === bowler.targetWktM) {
          bowler.hitWktDone = true;
          commentary.unshift({ type: "milestone-hit", text: `[MILESTONE REACHED] ${bowler.name} claims ${bowler.targetWktM} career ${format} wickets!` });
        } else if (bowler.targetWktM && !bowler.nearWktWarned && (bowler.targetWktM - totW) === 1) {
          bowler.nearWktWarned = true;
          commentary.unshift({ type: "milestone-near", text: `[MILESTONE WATCH] ${bowler.name} is now just 1 wicket away from ${bowler.targetWktM} ${format} wickets!` });
        }
        if (bowler.wickets === 4 && !bowler.near5ferWarned) {
          bowler.near5ferWarned = true;
          commentary.unshift({ type: "milestone-near", text: `[MILESTONE WATCH] ${bowler.name} has 4/${bowler.runs} — 1 wicket away from a 5-wicket haul!` });
        } else if (bowler.wickets === 5 && !bowler.hit5fer) {
          bowler.hit5fer = true;
          commentary.unshift({ type: "milestone-hit", text: `[MILESTONE REACHED] FIVE-FOR! ${bowler.name} completes 5/${bowler.runs}!` });
        }

        if (nextBat < 11) striker = nextBat++;
        else break;
      } else {
        const roll = Math.random() + pitchBatBoost + edge;
        let r = 0;
        if (isT20) {
          if (roll > 0.91) r = 6; else if (roll > 0.77) r = 4; else if (roll > 0.66) r = 2; else if (roll > 0.35) r = 1;
        } else if (isTest) {
          if (roll > 0.97) r = 6; else if (roll > 0.86) r = 4; else if (roll > 0.77) r = 2; else if (roll > 0.52) r = 1;
        } else {
          if (roll > 0.95) r = 6; else if (roll > 0.82) r = 4; else if (roll > 0.72) r = 2; else if (roll > 0.42) r = 1;
        }

        runs += r;
        cur.runs += r;
        bowler.runs += r;

        if (r === 4) {
          cur.fours++;
          if (commentary.length < 36) commentary.unshift({ type: "boundary", text: `${fmtOvers(balls)} ov — FOUR! ${cur.name} strokes ${bowler.name} to the fence.` });
        } else if (r === 6) {
          cur.sixes++;
          if (commentary.length < 36) commentary.unshift({ type: "boundary", text: `${fmtOvers(balls)} ov — SIX! Huge hit by ${cur.name} off ${bowler.name}!` });
        }

        // Batter Innings & Career Milestone Alerts
        if (!cur.hit50 && cur.runs >= 50) {
          cur.hit50 = true;
          commentary.unshift({ type: "milestone-hit", text: `[MILESTONE REACHED] FIFTY for ${cur.name}! (${cur.runs} off ${cur.balls} balls)` });
        } else if (!cur.near50Warned && cur.runs >= 44 && cur.runs < 50) {
          cur.near50Warned = true;
          commentary.unshift({ type: "milestone-near", text: `[MILESTONE WATCH] ${cur.name} moves to ${cur.runs} — closing in on a half-century!` });
        }

        if (!cur.hit100 && cur.runs >= 100) {
          cur.hit100 = true;
          commentary.unshift({ type: "milestone-hit", text: `[MILESTONE REACHED] CENTURY! Brilliant hundred by ${cur.name} (${cur.runs} off ${cur.balls})!` });
        } else if (!cur.near100Warned && cur.runs >= 92 && cur.runs < 100) {
          cur.near100Warned = true;
          commentary.unshift({ type: "milestone-near", text: `[MILESTONE WATCH] Nervous 90s! ${cur.name} on ${cur.runs} — just ${100 - cur.runs} away from a century!` });
        }

        const totalCareerR = cur.priorRuns + cur.runs;
        if (cur.targetCareerM && !cur.hitCareerDone && totalCareerR >= cur.targetCareerM) {
          cur.hitCareerDone = true;
          commentary.unshift({ type: "milestone-hit", text: `[MILESTONE REACHED] ${cur.name} crosses ${cur.targetCareerM} ${format} career runs!` });
        } else if (cur.targetCareerM && !cur.nearCareerWarned && (cur.targetCareerM - totalCareerR) > 0 && (cur.targetCareerM - totalCareerR) <= 10) {
          cur.nearCareerWarned = true;
          commentary.unshift({ type: "milestone-near", text: `[MILESTONE WATCH] ${cur.name} is only ${cur.targetCareerM - totalCareerR} runs away from ${cur.targetCareerM} ${format} career runs!` });
        }

        if (r % 2 === 1) [striker, nonStriker] = [nonStriker, striker];
      }
      if (balls % 6 === 0) [striker, nonStriker] = [nonStriker, striker];
    }

    return { team: teamName, runs, wickets, balls, oversText: fmtOvers(balls), batters, bowlers: bowlersPool, commentary: commentary.slice(0, 40) };
  }

  window.AbristanHQ.MatchEngine = {
    simulateMatch({ format, teamA, teamB, squadA, squadB, stadium }) {
      const overs = format === "T10" ? 10 : format === "T20I" ? 20 : format === "ODI" ? 50 : 90;
      const tossWinner = Math.random() < 0.5 ? teamA : teamB;
      const decision = (stadium.pitch.dew >= 7 && format !== "TEST") ? "Bowl" : (Math.random() < 0.52 ? "Bat" : "Bowl");
      const first = decision === "Bat" ? tossWinner : (tossWinner.code === teamA.code ? teamB : teamA);
      const second = first.code === teamA.code ? teamB : teamA;
      const firstSq = first.code === teamA.code ? squadA : squadB;
      const secondSq = second.code === teamA.code ? squadA : squadB;

      if (format === "TEST") {
        const inn1 = simulateInnings(first.name, firstSq, secondSq, "TEST", 90, stadium.pitch, null);
        const inn2 = simulateInnings(second.name, secondSq, firstSq, "TEST", 90, stadium.pitch, null);
        const inn3 = simulateInnings(first.name, firstSq, secondSq, "TEST", 70, stadium.pitch, null);
        const target = Math.max(1, inn1.runs + inn3.runs - inn2.runs + 1);
        const inn4 = simulateInnings(second.name, secondSq, firstSq, "TEST", 70, stadium.pitch, target);

        const t1 = inn1.runs + inn3.runs;
        const t2 = inn2.runs + inn4.runs;
        let winner = null, summary = "Test Match Drawn";
        if (t2 >= t1 + 1) { winner = second; summary = `${second.name} won by ${10 - inn4.wickets} wickets`; }
        else if (inn4.wickets >= 10 && t1 > t2) { winner = first; summary = `${first.name} won by ${t1 - t2} runs`; }
        else if (t1 === t2 && inn4.wickets >= 10) { summary = "Test Match Tied"; }

        const allBats = [...inn1.batters, ...inn2.batters, ...inn3.batters, ...inn4.batters].sort((a, b) => b.runs - a.runs);
        return {
          format, stadium, teamA, teamB,
          toss: `${tossWinner.name} won toss & elected to ${decision.toLowerCase()}`,
          innings: [inn1, inn2, inn3, inn4],
          winner, summary,
          motm: allBats[0] ? `${allBats[0].name} (${allBats[0].runs})` : "-"
        };
      } else {
        const inn1 = simulateInnings(first.name, firstSq, secondSq, format, overs, stadium.pitch, null);
        const inn2 = simulateInnings(second.name, secondSq, firstSq, format, overs, stadium.pitch, inn1.runs + 1);

        let winner = null, summary = "";
        if (inn2.runs > inn1.runs) { winner = second; summary = `${second.name} won by ${10 - inn2.wickets} wickets`; }
        else if (inn1.runs > inn2.runs) { winner = first; summary = `${first.name} won by ${inn1.runs - inn2.runs} runs`; }
        else { winner = Math.random() < 0.5 ? first : second; summary = `Match Tied! ${winner.name} won Super Over`; }

        const allBats = [...inn1.batters, ...inn2.batters].sort((a, b) => b.runs - a.runs);
        return {
          format, stadium, teamA, teamB,
          toss: `${tossWinner.name} won toss & elected to ${decision.toLowerCase()}`,
          innings: [inn1, inn2],
          winner, summary,
          motm: allBats[0] ? `${allBats[0].name} (${allBats[0].runs} off ${allBats[0].balls})` : "-"
        };
      }
    },

    // POINT 5: 24 Teams -> 4 Groups of 6 (Top 3 in, 3 out) -> Super 12 (4 Groups of 3, Top 2 in, 1 out) -> QF -> SF -> Final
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
        format,
        hostCode,
        excludedCode: safeEx,
        stage: "GROUP_STAGE", // GROUP_STAGE -> SUPER_12 -> QUARTER_FINALS -> SEMI_FINALS -> FINAL -> COMPLETED
        groups,
        super12: [],
        knockouts: { qf: [], sf: [], final: null },
        champion: null
      };
    }
  };
})();
