// File: match_engine.js (Place in same root folder as index.html)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  function formatOvers(balls) {
    return `${Math.floor(balls / 6)}.${balls % 6}`;
  }

  function simulateInnings(battingTeamName, batRating, bowlRating, maxOvers, pitch, target, squadPlayers) {
    const maxBalls = maxOvers * 6;
    let runs = 0;
    let wickets = 0;
    let balls = 0;
    const commentary = [];

    // Build 11 batters
    const batters = (squadPlayers && squadPlayers.length >= 11)
      ? squadPlayers.slice(0, 11).map((p) => ({
          id: p.id, name: p.fullName, runs: 0, balls: 0, fours: 0, sixes: 0, out: false, batSkill: p.batSkill
        }))
      : Array.from({ length: 11 }, (_, i) => ({
          id: `${battingTeamName}_${i + 1}`,
          name: `${battingTeamName} Batter ${i + 1}`,
          runs: 0, balls: 0, fours: 0, sixes: 0, out: false,
          batSkill: Math.max(45, Math.round(batRating - i * 3 + rand(-4, 4)))
        }));

    let striker = 0;
    let nonStriker = 1;
    let nextBatter = 2;

    const pitchBatBoost = (pitch.batting - 6) * 0.012;
    const pitchWicketBoost = ((pitch.pace + pitch.spin + pitch.swing) / 3 - 6) * 0.004;
    const isTest = maxOvers >= 90;
    const isT20 = maxOvers <= 20;

    while (balls < maxBalls && wickets < 10) {
      if (target !== null && runs >= target) break;

      balls++;
      const cur = batters[striker];
      cur.balls++;

      const skillEdge = (cur.batSkill - bowlRating) / 250;
      let wicketChance = (isTest ? 0.022 : isT20 ? 0.052 : 0.032) + pitchWicketBoost - skillEdge * 0.6;
      wicketChance = Math.min(0.11, Math.max(0.012, wicketChance));

      const r = Math.random();
      if (r < wicketChance) {
        wickets++;
        cur.out = true;
        if (commentary.length < 40 || wickets >= 8) {
          commentary.unshift({ type: "wicket", text: `${formatOvers(balls)} ov — WICKET! ${cur.name} departs for ${cur.runs} (${cur.balls}). Score: ${runs}/${wickets}` });
        }
        if (nextBatter < 11) {
          striker = nextBatter++;
        } else {
          break;
        }
      } else {
        const scoringRoll = Math.random() + pitchBatBoost + skillEdge;
        let run = 0;
        if (isT20) {
          if (scoringRoll > 0.92) run = 6;
          else if (scoringRoll > 0.78) run = 4;
          else if (scoringRoll > 0.68) run = 2;
          else if (scoringRoll > 0.36) run = 1;
        } else if (isTest) {
          if (scoringRoll > 0.97) run = 6;
          else if (scoringRoll > 0.87) run = 4;
          else if (scoringRoll > 0.78) run = 2;
          else if (scoringRoll > 0.54) run = 1;
        } else {
          if (scoringRoll > 0.95) run = 6;
          else if (scoringRoll > 0.83) run = 4;
          else if (scoringRoll > 0.73) run = 2;
          else if (scoringRoll > 0.43) run = 1;
        }

        runs += run;
        cur.runs += run;
        if (run === 4) {
          cur.fours++;
          if (commentary.length < 30) commentary.unshift({ type: "boundary", text: `${formatOvers(balls)} ov — FOUR! ${cur.name} drives it past cover.` });
        } else if (run === 6) {
          cur.sixes++;
          if (commentary.length < 30) commentary.unshift({ type: "boundary", text: `${formatOvers(balls)} ov — SIX! Massive strike by ${cur.name}!` });
        }
        if (run % 2 === 1) {
          [striker, nonStriker] = [nonStriker, striker];
        }
      }
      if (balls % 6 === 0) {
        [striker, nonStriker] = [nonStriker, striker];
      }
    }

    return {
      team: battingTeamName,
      runs,
      wickets,
      balls,
      oversText: formatOvers(balls),
      batters,
      commentary: commentary.slice(0, 28)
    };
  }

  function ratingToSkill(rating, format) {
    if (format === "T20I") return Math.min(95, Math.max(58, Math.round(rating / 2.95)));
    return Math.min(95, Math.max(58, Math.round(rating * 0.75)));
  }

  window.AbristanHQ.MatchEngine = {
    simulateMatch({ format, teamA, teamB, stadium, abristanXI }) {
      const overs = format === "T20I" ? 20 : format === "ODI" ? 50 : 90;
      const aSkill = teamA.code === "ABR" && abristanXI.length >= 11
        ? Math.round(abristanXI.reduce((s, p) => s + (p.batSkill + p.bowlSkill) / 2, 0) / abristanXI.length)
        : ratingToSkill(teamA.ratings[format], format);
      const bSkill = teamB.code === "ABR" && abristanXI.length >= 11
        ? Math.round(abristanXI.reduce((s, p) => s + (p.batSkill + p.bowlSkill) / 2, 0) / abristanXI.length)
        : ratingToSkill(teamB.ratings[format], format);

      const tossWinner = Math.random() < 0.5 ? teamA : teamB;
      const tossDecision = stadium.pitch.dew >= 7 && format !== "TEST" ? "Bowl" : (Math.random() < 0.55 ? "Bat" : "Bowl");
      const firstBat = (tossDecision === "Bat") ? tossWinner : (tossWinner.code === teamA.code ? teamB : teamA);
      const secondBat = firstBat.code === teamA.code ? teamB : teamA;

      const firstSkill = firstBat.code === teamA.code ? aSkill : bSkill;
      const secondSkill = secondBat.code === teamA.code ? aSkill : bSkill;

      if (format === "TEST") {
        // 2-innings per side Test simulation
        const inn1 = simulateInnings(firstBat.name, firstSkill, secondSkill, 95, stadium.pitch, null, firstBat.code === "ABR" ? abristanXI : null);
        const inn2 = simulateInnings(secondBat.name, secondSkill, firstSkill, 95, stadium.pitch, null, secondBat.code === "ABR" ? abristanXI : null);
        const inn3 = simulateInnings(firstBat.name, firstSkill - 3, secondSkill + 2, 75, stadium.pitch, null, firstBat.code === "ABR" ? abristanXI : null);
        const target = Math.max(1, inn1.runs + inn3.runs - inn2.runs + 1);
        const inn4 = simulateInnings(secondBat.name, secondSkill - 4, firstSkill + 3, 75, stadium.pitch, target, secondBat.code === "ABR" ? abristanXI : null);

        const totalFirst = inn1.runs + inn3.runs;
        const totalSecond = inn2.runs + inn4.runs;
        let winner = null;
        let summary = "Match Drawn";
        if (totalSecond >= totalFirst + 1) {
          winner = secondBat;
          summary = `${secondBat.name} won by ${10 - inn4.wickets} wickets`;
        } else if (inn4.wickets >= 10 && totalFirst > totalSecond) {
          winner = firstBat;
          summary = `${firstBat.name} won by ${totalFirst - totalSecond} runs`;
        } else if (totalFirst === totalSecond && inn4.wickets >= 10) {
          summary = "Test Match Tied";
        } else {
          summary = `Test Match Drawn (${secondBat.name} ${inn4.runs}/${inn4.wickets} chasing ${target})`;
        }

        const topBat = [...inn1.batters, ...inn2.batters, ...inn3.batters, ...inn4.batters].sort((a, b) => b.runs - a.runs)[0];
        return {
          format,
          stadium,
          teamA,
          teamB,
          toss: `${tossWinner.name} won the toss and elected to ${tossDecision.toLowerCase()}`,
          innings: [inn1, inn2, inn3, inn4],
          winner,
          summary,
          motm: topBat ? `${topBat.name} (${topBat.runs} runs)` : "Team Effort"
        };
      } else {
        const inn1 = simulateInnings(firstBat.name, firstSkill, secondSkill, overs, stadium.pitch, null, firstBat.code === "ABR" ? abristanXI : null);
        const inn2 = simulateInnings(secondBat.name, secondSkill, firstSkill, overs, stadium.pitch, inn1.runs + 1, secondBat.code === "ABR" ? abristanXI : null);

        let winner = null;
        let summary = "";
        if (inn2.runs > inn1.runs) {
          winner = secondBat;
          summary = `${secondBat.name} won by ${10 - inn2.wickets} wickets (${inn2.oversText} ov)`;
        } else if (inn1.runs > inn2.runs) {
          winner = firstBat;
          summary = `${firstBat.name} won by ${inn1.runs - inn2.runs} runs`;
        } else {
          winner = Math.random() < 0.5 ? firstBat : secondBat;
          summary = `Match Tied! ${winner.name} won via Super Over`;
        }

        const topBat = [...inn1.batters, ...inn2.batters].sort((a, b) => b.runs - a.runs)[0];
        return {
          format,
          stadium,
          teamA,
          teamB,
          toss: `${tossWinner.name} won the toss and elected to ${tossDecision.toLowerCase()}`,
          innings: [inn1, inn2],
          winner,
          summary,
          motm: topBat ? `${topBat.name} (${topBat.runs} off ${topBat.balls})` : "Team Effort"
        };
      }
    },

    createWorldCupState(countries, excludedCode, format) {
      const safeEx = excludedCode === "ABR" ? "HKG" : (excludedCode || "HKG");
      const sorted = [...countries].sort((a, b) => b.ratings[format] - a.ratings[format]);
      const teams24 = sorted.filter((c) => c.code !== safeEx).slice(0, 24);

      const shuffle = (arr) => {
        const copy = [...arr];
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
      };

      const host = teams24.find((c) => c.code === "ABR");
      const pot1 = [host, ...shuffle(teams24.filter((c) => c.code !== "ABR").slice(0, 5))];
      const remaining = teams24.filter((c) => !pot1.some((p) => p.code === c.code));
      const pot2 = shuffle(remaining.slice(0, 6));
      const pot3 = shuffle(remaining.slice(6, 12));
      const pot4 = shuffle(remaining.slice(12, 18));

      const gNames = ["Group A", "Group B", "Group C", "Group D", "Group E", "Group F"];
      const groups = gNames.map((name, idx) => {
        const tList = [pot1[idx], pot2[idx], pot3[idx], pot4[idx]];
        const table = tList.map((t) => ({
          code: t.code, name: t.name, isHost: !!t.isHost,
          p: 0, w: 0, l: 0, pts: 0, runsFor: 0, oversFor: 0, runsAg: 0, oversAg: 0, nrr: 0
        }));
        const fixtures = [];
        for (let i = 0; i < tList.length; i++) {
          for (let j = i + 1; j < tList.length; j++) {
            fixtures.push({ a: tList[i].code, b: tList[j].code, played: false, result: "" });
          }
        }
        return { name, table, fixtures };
      });

      return {
        format,
        excludedCode: safeEx,
        stage: "GROUPS",
        groups,
        knockouts: { r16: [], qf: [], sf: [], final: null },
        champion: null
      };
    }
  };
})();
