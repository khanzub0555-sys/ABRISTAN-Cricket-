// File: academy_module.js (v1.01.25 — Regional Trials, National Academy & Training Camp, 5-Region Domestic Trophy & Promotion)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  const HQ = window.AbristanHQ;

  const REGIONS = [
    { key: "Samayun",   teamId: "DOM_SAM", teamName: "Samayun Lions",     cities: ["Samayun City", "New Samayun", "Shaan City", "Abriyah", "Zarah"], venueId: "ST_SAM_01" },
    { key: "Paristan",  teamId: "DOM_PAR", teamName: "Paristan Falcons",  cities: ["Mohammaddan", "Zayd", "Saba"],                                  venueId: "ST_PAR_02" },
    { key: "Kohistan",  teamId: "DOM_KOH", teamName: "Kohistan Eagles",   cities: ["Koh-E-Qaf", "Koh-e-Nidah"],                                     venueId: "ST_KOH_01" },
    { key: "Al Nooriz", teamId: "DOM_ALN", teamName: "Al Nooriz Royals",  cities: ["Madinat-Ul-Fatah", "Al Noor City", "Al Zahra"],                 venueId: "ST_ALN_01" },
    { key: "Zanooriz",  teamId: "DOM_ZAN", teamName: "Zanooriz Sharks",   cities: ["Arabian City", "Zariz"],                                        venueId: "ST_ZAN_02" }
  ];

  const FIRST_NAMES_MEN = [
    "Saad", "Bilal", "Danish", "Tariq", "Usman", "Salman", "Imran", "Ahsan", "Zeeshan", "Kamran",
    "Haris", "Sameer", "Sufiyan", "Adnan", "Rizwan", "Noman", "Kashif", "Taha", "Umar", "Huzaifa",
    "Arsalan", "Rayyan", "Mubashir", "Ehtisham", "Wahab", "Shoaib", "Yasir", "Fawad", "Irfan", "Owais",
    "Subhan", "Maaz", "Azaan", "Aftab", "Sajid", "Azhar", "Rameez", "Zohaib", "Fahad", "Shahzaib"
  ];
  const FIRST_NAMES_WOMEN = [
    "Amina", "Zoya", "Sana", "Hira", "Fatima", "Ayesha", "Noor", "Mehak", "Maham", "Sidra",
    "Nida", "Aliza", "Rida", "Mariam", "Kiran", "Laiba", "Areeba", "Tuba", "Hania", "Iqra"
  ];
  const LAST_NAMES = [
    "Khan", "Ahmed", "Ali", "Hussain", "Rizvi", "Siddiqui", "Ansari", "Qureshi",
    "Mirza", "Shaikh", "Malik", "Farooqui", "Baig", "Chishti", "Pathan", "Jafri"
  ];

  const ROLE_TEMPLATES = [
    { role: "Batsman",            bat: [67, 77], bowl: [20, 32], bowlStyles: ["None (Non-Bowler)"] },
    { role: "Opening Batter",     bat: [68, 78], bowl: [20, 30], bowlStyles: ["None (Non-Bowler)"] },
    { role: "Wicketkeeper",       bat: [65, 75], bowl: [20, 26], bowlStyles: ["None (Non-Bowler)"] },
    { role: "Batting Allrounder", bat: [66, 75], bowl: [60, 72], bowlStyles: ["Right Arm Off Break", "Right Arm Leg Break", "Right Arm Fast Medium"] },
    { role: "Bowling Allrounder", bat: [58, 69], bowl: [66, 76], bowlStyles: ["Left Arm Orthodox", "Right Arm Off Break", "Right Arm Fast Medium", "Left Arm Fast Medium"] },
    { role: "Fast Bowler",        bat: [28, 45], bowl: [68, 78], bowlStyles: ["Right Arm Fast", "Left Arm Fast", "Right Arm Fast Medium", "Left Arm Fast Medium"] },
    { role: "Spin Bowler",        bat: [30, 48], bowl: [68, 78], bowlStyles: ["Right Arm Off Break", "Right Arm Leg Break", "Left Arm Orthodox", "Left Arm Wrist Spinner"] }
  ];

  let activeSubView = "SCOUT"; // "SCOUT" | "ACADEMY" | "DOMESTIC"
  let selectedScoutRegion = "ALL";

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function makeDomesticTournament(format, stadiums) {
    const fmt = (format === "TEST" || format === "ODI" || format === "T20I") ? format : "T20I";
    const teams = REGIONS.map((r) => ({
      id: r.teamId,
      region: r.key,
      name: r.teamName,
      venueId: r.venueId
    }));
    const table = teams.map((t) => ({
      id: t.id, name: t.name, region: t.region,
      p: 0, w: 0, l: 0, d: 0, pts: 0, rf: 0, of: 0, ra: 0, oa: 0, nrr: 0
    }));
    const schedule = [];
    let mNo = 1;
    for (let i = 0; i < teams.length; i++) {
      for (let j = i + 1; j < teams.length; j++) {
        const home = teams[i];
        const away = teams[j];
        const stObj = (stadiums || []).find((s) => s.id === home.venueId) || (stadiums || [])[0];
        schedule.push({
          id: "DM" + mNo,
          matchNo: mNo++,
          a: home.id, b: away.id,
          venueId: stObj ? stObj.id : home.venueId,
          venueName: stObj ? (stObj.name + ", " + stObj.city) : home.region,
          isFinal: false,
          played: false,
          result: "",
          winnerId: null
        });
      }
    }
    return {
      version: "1.01.25",
      title: "ABRISTAN Regional Trophy",
      format: fmt,
      userTeamId: "DOM_SAM",
      teams,
      table,
      schedule,
      finalMatch: null,
      stage: "LEAGUE",
      champion: null,
      topScorers: {},
      topWicketTakers: {}
    };
  }

  const DEFAULT_10_REGIONAL_TRAINEES = [
    { id: "ACA_REG_01", fullName: "Saad Mirza",      age: 18, role: "Opening Batter",     region: "Samayun",   city: "Samayun City",     battingHand: "LHB", bowlingStyle: "None (Non-Bowler)",      batSkill: 76, bowlSkill: 25, potential: 91 },
    { id: "ACA_REG_02", fullName: "Bilal Qureshi",   age: 19, role: "Fast Bowler",        region: "Samayun",   city: "Abriyah",          battingHand: "RHB", bowlingStyle: "Right Arm Fast",         batSkill: 36, bowlSkill: 77, potential: 92 },
    { id: "ACA_REG_03", fullName: "Danish Siddiqui", age: 18, role: "Batsman",            region: "Paristan",  city: "Mohammaddan",      battingHand: "RHB", bowlingStyle: "None (Non-Bowler)",      batSkill: 75, bowlSkill: 26, potential: 90 },
    { id: "ACA_REG_04", fullName: "Huzaifa Ansari",  age: 20, role: "Spin Bowler",        region: "Paristan",  city: "Saba",             battingHand: "LHB", bowlingStyle: "Left Arm Orthodox",      batSkill: 42, bowlSkill: 77, potential: 91 },
    { id: "ACA_REG_05", fullName: "Haris Pathan",    age: 19, role: "Fast Bowler",        region: "Kohistan",  city: "Koh-E-Qaf",        battingHand: "RHB", bowlingStyle: "Right Arm Fast",         batSkill: 34, bowlSkill: 78, potential: 93 },
    { id: "ACA_REG_06", fullName: "Ahsan Malik",     age: 20, role: "Bowling Allrounder", region: "Kohistan",  city: "Koh-e-Nidah",      battingHand: "RHB", bowlingStyle: "Right Arm Fast Medium",  batSkill: 66, bowlSkill: 75, potential: 89 },
    { id: "ACA_REG_07", fullName: "Rayyan Shaikh",   age: 17, role: "Wicketkeeper",       region: "Al Nooriz", city: "Madinat-Ul-Fatah", battingHand: "RHB", bowlingStyle: "None (Non-Bowler)",      batSkill: 74, bowlSkill: 22, potential: 90 },
    { id: "ACA_REG_08", fullName: "Taha Farooqui",   age: 19, role: "Batting Allrounder", region: "Al Nooriz", city: "Al Noor City",     battingHand: "LHB", bowlingStyle: "Right Arm Off Break",    batSkill: 74, bowlSkill: 68, potential: 91 },
    { id: "ACA_REG_09", fullName: "Subhan Chishti",  age: 18, role: "Spin Bowler",        region: "Zanooriz",  city: "Arabian City",     battingHand: "RHB", bowlingStyle: "Right Arm Leg Break",    batSkill: 38, bowlSkill: 76, potential: 92 },
    { id: "ACA_REG_10", fullName: "Zohaib Baig",     age: 20, role: "Fast Bowler",        region: "Zanooriz",  city: "Zariz",            battingHand: "LHB", bowlingStyle: "Left Arm Fast Medium",   batSkill: 40, bowlSkill: 76, potential: 90 }
  ];

  function buildSeededRegionalTrainees() {
    return DEFAULT_10_REGIONAL_TRAINEES.map((tpl, idx) => {
      const shotSkills = {};
      for (let i = 1; i <= 12; i++) shotSkills[String(i)] = Math.min(95, Math.max(30, tpl.batSkill + ((i % 3) - 1) * 4));
      const bowlVariations = {};
      const grp = HQ.getBowlingGroup ? HQ.getBowlingGroup(tpl.bowlingStyle) : "NONE";
      if (grp !== "NONE" && HQ.BOWLING_VARIATION_CATALOG && HQ.BOWLING_VARIATION_CATALOG[grp]) {
        HQ.BOWLING_VARIATION_CATALOG[grp].variations.forEach((v) => {
          bowlVariations[String(v.num)] = Math.min(95, Math.max(35, tpl.bowlSkill + ((v.num % 3) - 1) * 4));
        });
      }
      return {
        ...tpl,
        countryCode: "ABR",
        jerseyName: tpl.fullName.split(" ").pop().toUpperCase().slice(0, 14),
        jerseyNumber: 70 + idx,
        confidence: 72,
        formScore: 65,
        form: "NORMAL",
        fatigue: 0,
        trainingSessions: 0,
        campSessions: 0,
        stage: "ACADEMY",
        underTraining: true,
        promotedToNational: false,
        shotSkills,
        bowlVariations,
        domesticStats: { matches: 0, runs: 0, hs: 0, wickets: 0, bestW: 0, bestR: 0 }
      };
    });
  }

  function ensureAcademyState(state) {
    if (!Array.isArray(state.scoutedProspects)) state.scoutedProspects = [];
    if (!Array.isArray(state.academyPool)) state.academyPool = [];
    // Guarantee 10 ABRISTAN under-training regional players exist for Uncapped Squad, Domestic Trophy & ACL Pool 6!
    if (state.academyPool.length < 10 && !state._regional10Seeded) {
      const existingIds = new Set(state.academyPool.map((p) => p.id));
      buildSeededRegionalTrainees().forEach((p) => {
        if (!existingIds.has(p.id) && state.academyPool.length < 10) {
          state.academyPool.push(p);
        }
      });
      state._regional10Seeded = true;
    }
    if (!state.domesticCup || state.domesticCup.version !== "1.01.25") {
      state.domesticCup = makeDomesticTournament("T20I", state.stadiums);
    }
  }

  function existingNamesSet(state) {
    const s = new Set();
    ((state.playersByCountry && state.playersByCountry["ABR"]) || []).forEach((p) => {
      if (p && p.fullName) s.add(p.fullName.trim().toLowerCase());
    });
    (state.academyPool || []).forEach((p) => {
      if (p && p.fullName) s.add(p.fullName.trim().toLowerCase());
    });
    (state.scoutedProspects || []).forEach((p) => {
      if (p && p.fullName) s.add(p.fullName.trim().toLowerCase());
    });
    return s;
  }

  function generateProspect(state, regionKey) {
    const isWomen = state.activeGender === "WOMEN";
    const firstPool = isWomen ? FIRST_NAMES_WOMEN : FIRST_NAMES_MEN;
    const used = existingNamesSet(state);
    let fullName = "";
    for (let tries = 0; tries < 40; tries++) {
      const fn = firstPool[randInt(0, firstPool.length - 1)];
      const ln = LAST_NAMES[randInt(0, LAST_NAMES.length - 1)];
      const cand = fn + " " + ln;
      if (!used.has(cand.toLowerCase())) { fullName = cand; break; }
    }
    if (!fullName) fullName = firstPool[randInt(0, firstPool.length - 1)] + " " + LAST_NAMES[randInt(0, LAST_NAMES.length - 1)] + " Jr";

    const regObj = REGIONS.find((r) => r.key === regionKey) || REGIONS[randInt(0, REGIONS.length - 1)];
    const city = regObj.cities[randInt(0, regObj.cities.length - 1)];
    const tpl = ROLE_TEMPLATES[randInt(0, ROLE_TEMPLATES.length - 1)];
    const batSkill = randInt(tpl.bat[0], tpl.bat[1]);
    const bowlSkill = randInt(tpl.bowl[0], tpl.bowl[1]);
    const potential = randInt(84, 96);
    const bowlingStyle = tpl.bowlStyles[randInt(0, tpl.bowlStyles.length - 1)];
    const battingHand = Math.random() < 0.34 ? "LHB" : "RHB";
    const age = randInt(16, 21);

    const shotSkills = {};
    for (let i = 1; i <= 12; i++) shotSkills[String(i)] = Math.min(95, Math.max(30, batSkill + randInt(-5, 6)));

    const bowlVariations = {};
    const grp = HQ.getBowlingGroup ? HQ.getBowlingGroup(bowlingStyle) : "NONE";
    if (grp !== "NONE" && HQ.BOWLING_VARIATION_CATALOG && HQ.BOWLING_VARIATION_CATALOG[grp]) {
      HQ.BOWLING_VARIATION_CATALOG[grp].variations.forEach((v) => {
        bowlVariations[String(v.num)] = Math.min(95, Math.max(35, bowlSkill + randInt(-4, 6)));
      });
    }

    return {
      id: "ACA_" + Date.now().toString(36).slice(-4) + "_" + randInt(100, 999),
      countryCode: "ABR",
      fullName,
      age,
      jerseyName: fullName.split(" ").pop().toUpperCase(),
      jerseyNumber: randInt(24, 99),
      role: tpl.role,
      region: regObj.key,
      city,
      battingHand,
      bowlingStyle,
      batSkill,
      bowlSkill,
      potential,
      confidence: 72,
      formScore: 65,
      form: "NORMAL",
      fatigue: 0,
      trainingSessions: 0,
      campSessions: 0,
      stage: "REGIONAL", // REGIONAL -> ACADEMY -> NATIONAL
      promotedToNational: false,
      shotSkills,
      bowlVariations,
      domesticStats: { matches: 0, runs: 0, hs: 0, wickets: 0, bestW: 0, bestR: 0 }
    };
  }

  function runRegionalTrial(state, regionChoice) {
    ensureAcademyState(state);
    const list = [];
    for (let i = 0; i < 4; i++) {
      const rKey = (regionChoice && regionChoice !== "ALL")
        ? regionChoice
        : REGIONS[i % REGIONS.length].key;
      list.push(generateProspect(state, rKey));
    }
    state.scoutedProspects = list;
    return list;
  }

  function buildDomesticSquad(teamObj, state) {
    ensureAcademyState(state);
    const regKey = teamObj.region;
    const picked = [];
    const seen = new Set();
    const pushP = (p) => {
      if (!p || seen.has(p.id) || picked.length >= 11) return;
      seen.add(p.id);
      picked.push({
        id: p.id,
        fullName: p.fullName,
        role: p.role || "Batsman",
        battingHand: p.battingHand || "RHB",
        bowlingStyle: p.bowlingStyle || "None (Non-Bowler)",
        batSkill: p.batSkill || 70,
        bowlSkill: p.bowlSkill || 35,
        shotSkills: p.shotSkills || {},
        bowlVariations: p.bowlVariations || {},
        confidence: typeof p.confidence === "number" ? p.confidence : 70,
        formScore: typeof p.formScore === "number" ? p.formScore : 60,
        career: {}
      });
    };

    // 1. Prioritize Academy / Regional prospects from this region!
    (state.academyPool || []).filter((p) => p.region === regKey).forEach(pushP);
    // 2. Add ABR national bench players from this region (or general ABR bench)
    const abrAll = (state.playersByCountry && state.playersByCountry["ABR"]) || [];
    abrAll.filter((p) => p.region === regKey && !p.inXI).forEach(pushP);
    abrAll.filter((p) => p.region === regKey).forEach(pushP);
    // 3. Fill remaining up to 11 with regional club players
    let idx = picked.length + 1;
    while (picked.length < 11) {
      const isBwl = idx >= 7;
      const isWK = idx === 5;
      picked.push({
        id: teamObj.id + "_CLUB_" + idx,
        fullName: regKey + " Club XI #" + idx,
        role: isWK ? "Wicketkeeper" : (isBwl ? (idx % 2 === 0 ? "Spin Bowler" : "Fast Bowler") : "Batsman"),
        battingHand: idx % 3 === 0 ? "LHB" : "RHB",
        bowlingStyle: isBwl ? (idx % 2 === 0 ? "Right Arm Off Break" : "Right Arm Fast Medium") : "None (Non-Bowler)",
        batSkill: isBwl ? 42 : 71,
        bowlSkill: isBwl ? 72 : 24,
        career: {}
      });
      idx++;
    }
    return HQ.MatchEngine ? HQ.MatchEngine.sortBattingOrder(picked).slice(0, 11) : picked.slice(0, 11);
  }

  function recordDomesticMatchResult(state, matchObj, res, isFinal) {
    ensureAcademyState(state);
    const cup = state.domesticCup;
    matchObj.played = true;
    matchObj.result = res.summary;
    matchObj.winnerId = res.winner ? res.winner.code : null;

    if (!isFinal) {
      const rA = cup.table.find((t) => t.id === matchObj.a);
      const rB = cup.table.find((t) => t.id === matchObj.b);
      const iA = res.innings.find((i) => i.teamCode === matchObj.a) || res.innings[0];
      const iB = res.innings.find((i) => i.teamCode === matchObj.b) || res.innings[1];
      if (rA && rB && iA && iB) {
        rA.p++; rB.p++;
        rA.rf += iA.runs; rA.of += Math.max(1, iA.balls / 6); rA.ra += iB.runs; rA.oa += Math.max(1, iB.balls / 6);
        rB.rf += iB.runs; rB.of += Math.max(1, iB.balls / 6); rB.ra += iA.runs; rB.oa += Math.max(1, iA.balls / 6);
        if (!matchObj.winnerId) { rA.d++; rB.d++; rA.pts += 1; rB.pts += 1; }
        else if (matchObj.winnerId === matchObj.a) { rA.w++; rA.pts += 2; rB.l++; }
        else { rB.w++; rB.pts += 2; rA.l++; }
        rA.nrr = Number(((rA.rf / rA.of) - (rA.ra / rA.oa)).toFixed(2));
        rB.nrr = Number(((rB.rf / rB.of) - (rB.ra / rB.oa)).toFixed(2));
      }
    }

    const growthNotes = [];
    const academyById = {};
    (state.academyPool || []).forEach((p) => { academyById[p.id] = p; });
    const playedIds = new Set();

    (res.innings || []).forEach((inn) => {
      (inn.batters || []).forEach((b) => {
        if (b.runs > 0) cup.topScorers[b.name] = (cup.topScorers[b.name] || 0) + b.runs;
        const ap = academyById[b.id];
        if (ap) {
          if (!ap.domesticStats) ap.domesticStats = { matches: 0, runs: 0, hs: 0, wickets: 0, bestW: 0, bestR: 0 };
          if (!playedIds.has(ap.id)) { playedIds.add(ap.id); ap.domesticStats.matches += 1; }
          ap.domesticStats.runs += (b.runs || 0);
          if ((b.runs || 0) > ap.domesticStats.hs) ap.domesticStats.hs = b.runs;
          if (b.runs >= 40 && ap.batSkill < (ap.potential || 92)) {
            const gain = b.runs >= 80 ? 2 : 1;
            ap.batSkill = Math.min(ap.potential || 95, ap.batSkill + gain);
            ap.formScore = Math.min(100, (ap.formScore || 65) + 8);
            growthNotes.push(ap.fullName + " +" + gain + " BAT (" + ap.batSkill + ")");
          }
        }
      });
      (inn.bowlers || []).forEach((bw) => {
        if (bw.wickets > 0) cup.topWicketTakers[bw.name] = (cup.topWicketTakers[bw.name] || 0) + bw.wickets;
        const ap = academyById[bw.id];
        if (ap && bw.balls > 0) {
          if (!ap.domesticStats) ap.domesticStats = { matches: 0, runs: 0, hs: 0, wickets: 0, bestW: 0, bestR: 0 };
          if (!playedIds.has(ap.id)) { playedIds.add(ap.id); ap.domesticStats.matches += 1; }
          ap.domesticStats.wickets += (bw.wickets || 0);
          if (bw.wickets > ap.domesticStats.bestW || (bw.wickets === ap.domesticStats.bestW && (ap.domesticStats.bestR === 0 || bw.runs < ap.domesticStats.bestR))) {
            ap.domesticStats.bestW = bw.wickets;
            ap.domesticStats.bestR = bw.runs;
          }
          if (bw.wickets >= 2 && ap.bowlSkill < (ap.potential || 92)) {
            const gain = bw.wickets >= 4 ? 2 : 1;
            ap.bowlSkill = Math.min(ap.potential || 95, ap.bowlSkill + gain);
            ap.formScore = Math.min(100, (ap.formScore || 65) + 8);
            growthNotes.push(ap.fullName + " +" + gain + " BWL (" + ap.bowlSkill + ")");
          }
        }
      });
    });

    // Check league completion -> unlock Grand Final
    if (!isFinal && cup.schedule.every((m) => m.played) && !cup.finalMatch) {
      const sorted = [...cup.table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
      const stObj = (state.stadiums || []).find((s) => s.id === "ST_SAM_01") || (state.stadiums || [])[0];
      cup.finalMatch = {
        id: "DM_FINAL",
        matchNo: 11,
        a: sorted[0].id, b: sorted[1].id,
        venueId: stObj ? stObj.id : "ST_SAM_01",
        venueName: stObj ? (stObj.name + ", " + stObj.city) : "Samayun City",
        isFinal: true,
        played: false,
        result: "",
        winnerId: null
      };
      cup.stage = "FINAL";
    } else if (isFinal) {
      const champObj = cup.teams.find((t) => t.id === (matchObj.winnerId || matchObj.a));
      cup.champion = champObj ? champObj.name : "Champion";
      cup.stage = "COMPLETED";
    }
    return { growthNotes };
  }

  function promotePlayerToNational(state, academyPlayer, normalizePlayerFn) {
    if (!state.playersByCountry) state.playersByCountry = {};
    if (!Array.isArray(state.playersByCountry["ABR"])) state.playersByCountry["ABR"] = [];
    const abrList = state.playersByCountry["ABR"];
    if (abrList.some((p) => p.id === academyPlayer.id || (p.fullName || "").toLowerCase() === academyPlayer.fullName.toLowerCase())) {
      academyPlayer.promotedToNational = true;
      academyPlayer.stage = "NATIONAL";
      return false;
    }
    const newNational = {
      id: academyPlayer.id,
      countryCode: "ABR",
      fullName: academyPlayer.fullName,
      age: academyPlayer.age,
      jerseyName: academyPlayer.jerseyName,
      jerseyNumber: academyPlayer.jerseyNumber,
      role: academyPlayer.role,
      city: academyPlayer.city,
      region: academyPlayer.region,
      battingHand: academyPlayer.battingHand,
      bowlingStyle: academyPlayer.bowlingStyle,
      batSkill: academyPlayer.batSkill,
      bowlSkill: academyPlayer.bowlSkill,
      confidence: academyPlayer.confidence || 75,
      formScore: academyPlayer.formScore || 68,
      form: (academyPlayer.formScore || 68) >= 70 ? "HOT" : "NORMAL",
      fatigue: 0,
      trainingSessions: academyPlayer.campSessions || 0,
      shotSkills: { ...(academyPlayer.shotSkills || {}) },
      bowlVariations: { ...(academyPlayer.bowlVariations || {}) },
      formats: { TEST: true, ODI: true, T20I: true },
      xiByFormat: { TEST: false, ODI: false, T20I: false },
      captainByFormat: { TEST: false, ODI: false, T20I: false },
      vcByFormat: { TEST: false, ODI: false, T20I: false },
      orderByFormat: { TEST: abrList.length + 1, ODI: abrList.length + 1, T20I: abrList.length + 1 },
      inXI: false, isCaptain: false, isVC: false
    };
    abrList.push(normalizePlayerFn ? normalizePlayerFn(newNational) : newNational);
    academyPlayer.promotedToNational = true;
    academyPlayer.stage = "NATIONAL";
    return true;
  }


  function renameAcademyPlayer(state, pid, newName, newCity) {
    ensureAcademyState(state);
    const cleanName = String(newName || "").trim();
    const cleanCity = String(newCity || "").trim();
    if (!cleanName) return false;

    let found = false;
    let oldName = "";
    const jName = cleanName.split(" ").pop().toUpperCase().slice(0, 14);

    const patchObj = (p) => {
      if (!p) return;
      if (!oldName) oldName = p.fullName || p.name || "";
      if (p.fullName !== undefined) p.fullName = cleanName;
      if (p.name !== undefined) p.name = cleanName;
      if (p.jerseyName !== undefined) p.jerseyName = jName;
      if (cleanCity && p.city !== undefined) p.city = cleanCity;
      found = true;
    };

    (state.academyPool || []).forEach((p) => { if (p && p.id === pid) patchObj(p); });
    (state.scoutedProspects || []).forEach((p) => { if (p && p.id === pid) patchObj(p); });
    ((state.playersByCountry && state.playersByCountry["ABR"]) || []).forEach((p) => { if (p && p.id === pid) patchObj(p); });

    // Sync into ACL Auction Pool & 6 Franchise Squads & Season Records!
    if (state.acl) {
      (state.acl.auctionPool || []).forEach((p) => {
        if (p && p.id === pid) { p.name = cleanName; found = true; }
      });
      (state.acl.teams || []).forEach((tm) => {
        (tm.squad || []).forEach((p) => {
          if (p && p.id === pid) { p.name = cleanName; found = true; }
        });
      });
      if (oldName && oldName !== cleanName && state.acl.records) {
        ["topScorers", "topWicketTakers", "playerStats"].forEach((rk) => {
          const map = state.acl.records[rk];
          if (map && map[oldName] !== undefined) {
            map[cleanName] = map[oldName];
            if (typeof map[cleanName] === "object" && map[cleanName] !== null) map[cleanName].name = cleanName;
            delete map[oldName];
          }
        });
      }
    }
    return found;
  }

  function openRenameAcademyModal(playerObj) {
    if (!playerObj) return;
    const modal = document.getElementById("renameVenueModal");
    if (!modal) return;
    document.getElementById("renameVenueModalTitle").textContent = "Rename Uncapped / Academy Player";
    document.getElementById("renameVenueNameInput").value = playerObj.fullName || playerObj.name || "";
    document.getElementById("renameVenueCityInput").value = playerObj.city || playerObj.region || "Samayun City";
    modal.dataset.mode = "ACADEMY_PLAYER";
    modal.dataset.targetId = playerObj.id;
    modal.classList.add("open");
  }

  function addCustomUncappedPlayer(state, { fullName, role, battingHand, bowlingStyle, region, city, age, batSkill, bowlSkill }) {
    ensureAcademyState(state);
    const cleanName = String(fullName || "").trim();
    if (!cleanName) return null;
    const regObj = REGIONS.find((r) => r.key === region) || REGIONS[0];
    const safeBat = Math.max(25, Math.min(90, Number(batSkill) || 72));
    const safeBowl = Math.max(20, Math.min(90, Number(bowlSkill) || (bowlingStyle && bowlingStyle !== "None (Non-Bowler)" ? 72 : 25)));
    const safeAge = Math.max(15, Math.min(26, Number(age) || 19));
    const shotSkills = {};
    for (let i = 1; i <= 12; i++) shotSkills[String(i)] = Math.min(95, Math.max(30, safeBat + ((i % 3) - 1) * 4));
    const bowlVariations = {};
    const grp = HQ.getBowlingGroup ? HQ.getBowlingGroup(bowlingStyle) : "NONE";
    if (grp !== "NONE" && HQ.BOWLING_VARIATION_CATALOG && HQ.BOWLING_VARIATION_CATALOG[grp]) {
      HQ.BOWLING_VARIATION_CATALOG[grp].variations.forEach((v) => {
        bowlVariations[String(v.num)] = Math.min(95, Math.max(35, safeBowl + ((v.num % 3) - 1) * 4));
      });
    }
    const newP = {
      id: "ACA_" + Date.now().toString(36).slice(-5) + "_" + randInt(100, 999),
      countryCode: "ABR",
      fullName: cleanName,
      age: safeAge,
      jerseyName: cleanName.split(" ").pop().toUpperCase().slice(0, 14),
      jerseyNumber: randInt(24, 99),
      role: role || "Batsman",
      region: regObj.key,
      city: String(city || "").trim() || regObj.cities[0],
      battingHand: battingHand === "LHB" ? "LHB" : "RHB",
      bowlingStyle: bowlingStyle || "None (Non-Bowler)",
      batSkill: safeBat,
      bowlSkill: safeBowl,
      potential: Math.min(96, Math.max(85, Math.max(safeBat, safeBowl) + 12)),
      confidence: 74,
      formScore: 66,
      form: "NORMAL",
      fatigue: 0,
      trainingSessions: 0,
      campSessions: 0,
      stage: "ACADEMY",
      promotedToNational: false,
      shotSkills,
      bowlVariations,
      domesticStats: { matches: 0, runs: 0, hs: 0, wickets: 0, bestW: 0, bestR: 0 }
    };
    state.academyPool.unshift(newP);
    return newP;
  }

  let uncappedShowAll = false;
  let uncappedAddFormOpen = false;

  function renderUncappedSquad({ container, state, saveState, showToast, normalizePlayer, renderAll }) {
    ensureAcademyState(state);
    if (!container) return;
    const rerender = () => renderUncappedSquad({ container, state, saveState, showToast, normalizePlayer, renderAll });

    const allAca = state.academyPool || [];
    const uncappedOnly = allAca.filter((p) => !p.promotedToNational);
    const list = uncappedShowAll ? allAca : uncappedOnly;

    const addFormHtml = uncappedAddFormOpen
      ? '<div class="card" style="padding:11px;margin-bottom:10px;border-color:var(--gold);background:#071428;">'
        + '<div class="section-title" style="margin-bottom:8px;"><span>+ Add Custom Uncapped Academy Player</span><button class="btn btn-sm" id="btnCloseAddUncap" type="button">Close</button></div>'
        + '<div class="form-grid">'
        + '<div class="field"><label>Player Full Name</label><input type="text" id="uncapNewName" placeholder="e.g. Ayaan Malik" /></div>'
        + '<div class="field"><label>Age (15–26)</label><input type="number" id="uncapNewAge" min="15" max="26" value="19" /></div>'
        + '<div class="field"><label>Role</label><select id="uncapNewRole">'
        + '<option value="Batsman">Batsman</option><option value="Opening Batter">Opening Batter</option><option value="Wicketkeeper">Wicketkeeper</option>'
        + '<option value="Batting Allrounder">Batting Allrounder</option><option value="Bowling Allrounder">Bowling Allrounder</option>'
        + '<option value="Fast Bowler">Fast Bowler</option><option value="Spin Bowler">Spin Bowler</option>'
        + '</select></div>'
        + '<div class="field"><label>Batting Hand</label><select id="uncapNewHand"><option value="RHB">RHB</option><option value="LHB">LHB</option></select></div>'
        + '<div class="field"><label>Bowling Style</label><select id="uncapNewBowl">'
        + '<option value="None (Non-Bowler)">None (Non-Bowler)</option>'
        + '<option value="Right Arm Fast">Right Arm Fast</option><option value="Left Arm Fast">Left Arm Fast</option>'
        + '<option value="Right Arm Fast Medium">Right Arm Fast Medium</option><option value="Left Arm Fast Medium">Left Arm Fast Medium</option>'
        + '<option value="Right Arm Off Break">Right Arm Off Break</option><option value="Right Arm Leg Break">Right Arm Leg Break</option>'
        + '<option value="Left Arm Orthodox">Left Arm Orthodox</option><option value="Left Arm Wrist Spinner">Left Arm Wrist Spinner</option>'
        + '</select></div>'
        + '<div class="field"><label>ABRISTAN Region</label><select id="uncapNewReg">'
        + REGIONS.map((r) => '<option value="' + r.key + '">' + r.key + '</option>').join("")
        + '</select></div>'
        + '<div class="field"><label>City</label><input type="text" id="uncapNewCity" placeholder="Samayun City" /></div>'
        + '<div class="field"><label>BAT / BWL Start Skill</label><div style="display:flex;gap:5px;"><input type="number" id="uncapNewBat" min="25" max="88" value="74" /><input type="number" id="uncapNewBwl" min="20" max="88" value="30" /></div></div>'
        + '</div>'
        + '<div style="text-align:right;margin-top:6px;"><button class="btn btn-gold btn-sm" id="btnSaveCustomUncap" type="button">Add to Uncapped Squad</button></div>'
        + '</div>'
      : '';

    const rowsHtml = list.length
      ? list.map((p, idx) => {
          const isBwl = p.bowlingStyle && p.bowlingStyle !== "None (Non-Bowler)";
          const ds = p.domesticStats || { matches: 0, runs: 0, wickets: 0 };
          return '<tr>'
            + '<td><span class="sq-ord-badge bench">' + (idx + 1) + '</span></td>'
            + '<td><b>' + p.fullName + '</b> <span class="fmt-pill-tag ' + (p.promotedToNational ? "T20I" : "ODI") + '" style="font-size:0.58rem;">' + (p.promotedToNational ? "CAPPED/NAT" : "UNCAPPED") + '</span>'
            + '<div class="muted" style="font-size:0.65rem;">Age ' + (p.age || 19) + ' · ' + p.role + ' · ' + (p.battingHand || "RHB") + ' · ' + (isBwl ? p.bowlingStyle : "Non-Bowler") + '</div>'
            + '<div class="muted" style="font-size:0.63rem;">' + (p.region || "Samayun") + (p.city ? (", " + p.city) : "") + ' · Dom: ' + ds.matches + 'M ' + ds.runs + 'R ' + ds.wickets + 'W</div></td>'
            + '<td><b class="gold">' + p.batSkill + '</b> / ' + (isBwl ? ('<b class="green">' + p.bowlSkill + '</b>') : '<span class="muted">NB</span>')
            + '<div class="muted" style="font-size:0.62rem;">Pot <b class="blue">' + (p.potential || 90) + '</b></div></td>'
            + '<td><div class="sq-act-grp" style="flex-wrap:wrap;">'
            + '<button class="lc-mini-btn on uncap-rename-btn" data-pid="' + p.id + '" type="button" title="Rename Uncapped Player">✏️ Rename</button>'
            + '<button class="lc-mini-btn uncap-train-btn" data-pid="' + p.id + '" type="button" title="Quick Camp Boost (+1 Skill)">Train</button>'
            + (!p.promotedToNational ? '<button class="lc-mini-btn uncap-prom-btn" data-pid="' + p.id + '" type="button" title="Promote to Senior National Squad">↑ Cap</button>' : '')
            + '<button class="lc-mini-btn danger uncap-del-btn" data-pid="' + p.id + '" type="button" title="Remove">×</button>'
            + '</div></td></tr>';
        }).join("")
      : '<tr><td colspan="4" class="muted" style="text-align:center;padding:18px;">Abhi Uncapped Academy Squad khali hai! Upar <b>+ Scout 4 Uncapped</b> ya <b>+ Add Custom Uncapped</b> dabayein — phir kisi bhi player ko <b>✏️ Rename</b> kar sakte hain.</td></tr>';

    container.innerHTML = '<div class="card" style="padding:11px;margin-bottom:10px;border-color:rgba(16,185,129,0.45);">'
      + '<div class="section-title" style="margin-bottom:6px;">'
      + '<span>ABRISTAN Uncapped Academy Squad (' + uncappedOnly.length + ' Uncapped · ' + allAca.length + ' Total Academy)</span>'
      + '<div style="display:flex;gap:5px;flex-wrap:wrap;">'
      + '<button class="btn btn-gold btn-sm" id="btnUncapQuickScout" type="button">+ Scout &amp; Sign 4 Uncapped</button>'
      + '<button class="btn btn-primary btn-sm" id="btnUncapOpenAdd" type="button">+ Add Custom Uncapped</button>'
      + '<button class="btn btn-sm" id="btnUncapToggleFilter" type="button">' + (uncappedShowAll ? "Show Uncapped Only" : "Show All (" + allAca.length + ")") + '</button>'
      + '</div></div>'
      + '<div class="muted" style="font-size:0.7rem;margin-bottom:8px;">Yeh aapki Academy ke <b>Uncapped Players</b> ka alag squad hai. Kisi bhi player ko <b>✏️ Rename</b> karein — naya naam Academy, Domestic Trophy, ACL Auction (Pool 6) aur National Squad har jagah auto-sync ho jayega!</div>'
      + addFormHtml
      + '<div class="table-wrap"><table class="sq-list-table">'
      + '<thead><tr><th>#</th><th>Uncapped Player &amp; Region</th><th>BAT/BWL</th><th>Rename / Actions</th></tr></thead>'
      + '<tbody>' + rowsHtml + '</tbody></table></div></div>';

    const btnScout = document.getElementById("btnUncapQuickScout");
    if (btnScout) {
      btnScout.onclick = () => {
        const fresh = [];
        for (let i = 0; i < 4; i++) {
          const p = generateProspect(state, REGIONS[i % REGIONS.length].key);
          p.stage = "ACADEMY";
          state.academyPool.unshift(p);
          fresh.push(p);
        }
        saveState(true);
        if (renderAll) renderAll(); else rerender();
        showToast("4 Naye Uncapped Academy Players aapke Uncapped Squad me add ho gaye!");
      };
    }
    const btnOpenAdd = document.getElementById("btnUncapOpenAdd");
    if (btnOpenAdd) btnOpenAdd.onclick = () => { uncappedAddFormOpen = !uncappedAddFormOpen; rerender(); };
    const btnCloseAdd = document.getElementById("btnCloseAddUncap");
    if (btnCloseAdd) btnCloseAdd.onclick = () => { uncappedAddFormOpen = false; rerender(); };
    const btnToggleF = document.getElementById("btnUncapToggleFilter");
    if (btnToggleF) btnToggleF.onclick = () => { uncappedShowAll = !uncappedShowAll; rerender(); };

    const btnSaveNew = document.getElementById("btnSaveCustomUncap");
    if (btnSaveNew) {
      btnSaveNew.onclick = () => {
        const nm = document.getElementById("uncapNewName").value.trim();
        if (!nm) return showToast("Player ka naam likhein!");
        addCustomUncappedPlayer(state, {
          fullName: nm,
          age: document.getElementById("uncapNewAge").value,
          role: document.getElementById("uncapNewRole").value,
          battingHand: document.getElementById("uncapNewHand").value,
          bowlingStyle: document.getElementById("uncapNewBowl").value,
          region: document.getElementById("uncapNewReg").value,
          city: document.getElementById("uncapNewCity").value,
          batSkill: document.getElementById("uncapNewBat").value,
          bowlSkill: document.getElementById("uncapNewBwl").value
        });
        uncappedAddFormOpen = false;
        saveState(true);
        if (renderAll) renderAll(); else rerender();
        showToast(nm + " Uncapped Academy Squad me add ho gaya!");
      };
    }

    container.querySelectorAll(".uncap-rename-btn").forEach((b) => {
      b.onclick = () => {
        const p = (state.academyPool || []).find((x) => x.id === b.dataset.pid);
        if (p) openRenameAcademyModal(p);
      };
    });
    container.querySelectorAll(".uncap-train-btn").forEach((b) => {
      b.onclick = () => {
        const p = (state.academyPool || []).find((x) => x.id === b.dataset.pid);
        if (!p) return;
        const cap = p.potential || 92;
        if (p.batSkill < cap) p.batSkill = Math.min(cap, p.batSkill + 1);
        if (p.bowlingStyle && p.bowlingStyle !== "None (Non-Bowler)" && p.bowlSkill < cap) p.bowlSkill = Math.min(cap, p.bowlSkill + 1);
        p.campSessions = (p.campSessions || 0) + 1;
        p.confidence = Math.min(100, (p.confidence || 72) + 4);
        saveState(true); rerender();
        showToast(p.fullName + " trained! BAT " + p.batSkill + " / BWL " + p.bowlSkill);
      };
    });
    container.querySelectorAll(".uncap-prom-btn").forEach((b) => {
      b.onclick = () => {
        const p = (state.academyPool || []).find((x) => x.id === b.dataset.pid);
        if (!p) return;
        const ok = promotePlayerToNational(state, p, normalizePlayer);
        saveState(true);
        if (renderAll) renderAll(); else rerender();
        showToast(ok ? (p.fullName + " Senior National Squad me promote (Capped) ho gaya!") : (p.fullName + " pehle se National Squad me hai."));
      };
    });
    container.querySelectorAll(".uncap-del-btn").forEach((b) => {
      b.onclick = () => {
        state.academyPool = (state.academyPool || []).filter((x) => x.id !== b.dataset.pid);
        saveState(true);
        if (renderAll) renderAll(); else rerender();
        showToast("Uncapped player removed from Academy Squad.");
      };
    });
  }

  function render({ container, state, saveState, showToast, normalizePlayer, launchDomesticLiveMatch, renderAll }) {
    ensureAcademyState(state);
    if (!container) return;
    const rerender = () => render({ container, state, saveState, showToast, normalizePlayer, launchDomesticLiveMatch, renderAll });

    const subPills = '<div class="pill-row" id="acaSubPills" style="margin-bottom:10px;">'
      + '<button class="pill ' + (activeSubView === "SCOUT" ? "active" : "") + '" data-av="SCOUT" type="button">1. Regional Trials &amp; Scouting</button>'
      + '<button class="pill ' + (activeSubView === "ACADEMY" ? "active" : "") + '" data-av="ACADEMY" type="button">2. Academy &amp; Training Camp (' + state.academyPool.length + ')</button>'
      + '<button class="pill ' + (activeSubView === "DOMESTIC" ? "active" : "") + '" data-av="DOMESTIC" type="button">3. Regional Domestic Trophy</button>'
      + '</div>';

    let bodyHtml = "";

    // 1. REGIONAL SCOUTING & TRIALS
    if (activeSubView === "SCOUT") {
      const regOpts = '<option value="ALL"' + (selectedScoutRegion === "ALL" ? " selected" : "") + '>All 5 ABRISTAN Regions</option>'
        + REGIONS.map((r) => '<option value="' + r.key + '"' + (selectedScoutRegion === r.key ? " selected" : "") + '>' + r.key + ' (' + r.cities.join(", ") + ')</option>').join("");

      const prospectsHtml = state.scoutedProspects.length
        ? '<div class="ach-grid">' + state.scoutedProspects.map((p) => {
            const isBwl = p.bowlingStyle && p.bowlingStyle !== "None (Non-Bowler)";
            const inAca = state.academyPool.some((x) => x.id === p.id);
            return '<div class="ach-card">'
              + '<div class="ach-head"><span class="ach-cat">' + p.region + ' · ' + p.city + '</span><span class="ach-tier gold">POT ' + p.potential + '</span></div>'
              + '<b style="font-size:0.86rem;display:block;margin-top:4px;">' + p.fullName + '</b>'
              + '<div class="muted" style="font-size:0.7rem;margin:3px 0 6px;">Age ' + p.age + ' · ' + p.role + ' · ' + p.battingHand + '<br/>' + (isBwl ? p.bowlingStyle : "Non-Bowler") + '</div>'
              + '<div style="display:flex;justify-content:space-between;font-size:0.72rem;margin-bottom:8px;">'
              + '<span>BAT: <b class="gold">' + p.batSkill + '</b></span>'
              + '<span>BWL: <b class="green">' + (isBwl ? p.bowlSkill : "-") + '</b></span>'
              + '<span>Stage: <b class="blue">Regional</b></span></div>'
              + '<div style="display:flex;gap:5px;">'
              + '<button class="btn btn-sm aca-rename-scout-btn" data-pid="' + p.id + '" type="button" title="Rename">✏️</button>'
              + '<button class="btn btn-gold btn-sm aca-sign-btn" data-pid="' + p.id + '" type="button" style="flex:1;"' + (inAca ? " disabled" : "") + '>' + (inAca ? "In Academy ✓" : "+ Sign to Academy") + '</button>'
              + '<button class="btn btn-danger btn-sm aca-dismiss-btn" data-pid="' + p.id + '" type="button">×</button>'
              + '</div></div>';
          }).join("") + '</div>'
        : '<div class="muted" style="text-align:center;padding:18px;font-size:0.78rem;">Abhi koi regional trial report nahi hai. Upar region select karke <b>Run Regional Talent Trial</b> dabayein — naye young players (Age 16–21) milenge!</div>';

      bodyHtml = '<div class="card">'
        + '<div class="section-title"><span>Regional Talent Scouting (5 ABRISTAN Regions)</span><span class="gold" style="font-size:0.72rem;">Fresh Youngsters · Age 16–21</span></div>'
        + '<div class="muted" style="font-size:0.72rem;margin-bottom:10px;">Region level par trials conduct karein -> best youngsters ko <b>Academy / Training Camp</b> me sign karein -> <b>Domestic Regional Trophy</b> khilayein -> phir <b>National Squad &amp; ACL Auction</b> me promote karein!</div>'
        + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">'
        + '<select id="acaRegionSelect" style="flex:1;min-width:170px;background:#071222;color:#fff;border:1px solid var(--border);padding:7px 9px;border-radius:8px;font-size:0.76rem;">' + regOpts + '</select>'
        + '<button class="btn btn-gold" id="btnRunRegionalTrial" type="button">Run Regional Trial (2M ZED)</button>'
        + '</div>'
        + prospectsHtml
        + '</div>';
    }

    // 2. NATIONAL ACADEMY & TRAINING CAMP
    if (activeSubView === "ACADEMY") {
      const rowsHtml = state.academyPool.length
        ? state.academyPool.map((p) => {
            const isBwl = p.bowlingStyle && p.bowlingStyle !== "None (Non-Bowler)";
            const ds = p.domesticStats || { matches: 0, runs: 0, hs: 0, wickets: 0, bestW: 0, bestR: 0 };
            return '<div class="card" style="padding:10px;margin-bottom:8px;background:#071428;">'
              + '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">'
              + '<div><b style="font-size:0.86rem;">' + p.fullName + '</b> <span class="muted" style="font-size:0.7rem;">(Age ' + p.age + ' · ' + p.region + ', ' + p.city + ')</span>'
              + '<div class="muted" style="font-size:0.7rem;margin-top:2px;">' + p.role + ' · ' + p.battingHand + ' · ' + (isBwl ? p.bowlingStyle : "Non-Bowler") + ' · Camp Sessions: <b>' + (p.campSessions || 0) + '</b></div>'
              + '<div style="font-size:0.72rem;margin-top:4px;">BAT <b class="gold">' + p.batSkill + '</b> / BWL <b class="green">' + (isBwl ? p.bowlSkill : "-") + '</b> · Potential <b class="blue">' + (p.potential || 90) + '</b> · Domestic: <b>' + ds.matches + 'M · ' + ds.runs + 'R (HS ' + ds.hs + ') · ' + ds.wickets + 'W</b></div>'
              + '</div>'
              + '<span class="fmt-pill-tag ' + (p.promotedToNational ? "T20I" : "ODI") + '">' + (p.promotedToNational ? "NATIONAL SQUAD ✓" : "ACADEMY CAMP") + '</span>'
              + '</div>'
              + '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:8px;">'
              + '<button class="btn btn-sm aca-rename-btn" data-pid="' + p.id + '" type="button">✏️ Rename</button>'
              + '<button class="btn btn-sm aca-train-bat" data-pid="' + p.id + '" type="button">Bat Camp (+BAT · 1M)</button>'
              + (isBwl ? '<button class="btn btn-sm aca-train-bowl" data-pid="' + p.id + '" type="button">Bowl Camp (+BWL · 1M)</button>' : '')
              + '<button class="btn btn-primary btn-sm aca-train-all" data-pid="' + p.id + '" type="button">Fitness &amp; Form Camp</button>'
              + '<button class="btn btn-gold btn-sm aca-promote-btn" data-pid="' + p.id + '" type="button"' + (p.promotedToNational ? " disabled" : "") + '>' + (p.promotedToNational ? "Promoted ✓" : "Promote to National & ACL") + '</button>'
              + '<button class="btn btn-danger btn-sm aca-release-btn" data-pid="' + p.id + '" type="button">Release</button>'
              + '</div></div>';
          }).join("")
        : '<div class="muted" style="text-align:center;padding:18px;font-size:0.78rem;">Academy abhi khali hai! Step 1 (<b>Regional Trials &amp; Scouting</b>) me jakar naye regional players sign karein.</div>';

      bodyHtml = '<div class="card">'
        + '<div class="section-title"><span>ABRISTAN National Cricket Academy &amp; Training Camp</span>'
        + (state.academyPool.length ? '<button class="btn btn-gold btn-sm" id="btnCampTrainAll" type="button">Run Full Camp Session (All Players)</button>' : '')
        + '</div>'
        + '<div class="muted" style="font-size:0.71rem;margin-bottom:10px;">Yahan youngsters ko Training Camp me groom karein (BAT/BWL skills unke Potential tak badhengi), Domestic Trophy khilayein, aur ready hote hi <b>National Squad</b> me promote karein!</div>'
        + rowsHtml
        + '</div>';
    }

    // 3. 5-REGION DOMESTIC TOURNAMENT (ABRISTAN REGIONAL TROPHY)
    if (activeSubView === "DOMESTIC") {
      const cup = state.domesticCup;
      const tName = (id) => (cup.teams.find((t) => t.id === id)?.name || id);
      const sortedTable = [...cup.table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
      const topR = Object.entries(cup.topScorers || {}).sort((a, b) => b[1] - a[1]).slice(0, 6);
      const topW = Object.entries(cup.topWicketTakers || {}).sort((a, b) => b[1] - a[1]).slice(0, 6);

      const userOpts = cup.teams.map((t) => '<option value="' + t.id + '"' + (t.id === cup.userTeamId ? " selected" : "") + '>' + t.name + ' (' + t.region + ')</option>').join("");
      const fmtOpts = [["T20I", "Regional T20"], ["ODI", "Regional 50-Over (List A)"], ["TEST", "Regional First-Class (5-Day)"]]
        .map(([k, l]) => '<option value="' + k + '"' + (cup.format === k ? " selected" : "") + '>' + l + '</option>').join("");

      const allFixtures = [...cup.schedule, ...(cup.finalMatch ? [cup.finalMatch] : [])];
      const fixHtml = allFixtures.map((m, idx) => {
        const isFin = !!m.isFinal;
        const involv = (m.a === cup.userTeamId || m.b === cup.userTeamId);
        return '<div class="ser-fix-row ' + (m.played ? "done" : (involv ? "next" : "")) + (isFin ? " ko-fix" : "") + '">'
          + '<div style="min-width:0;flex:1;">'
          + '<span class="gold" style="font-size:0.71rem;font-weight:800;">' + (isFin ? "GRAND FINAL" : ("Match " + m.matchNo)) + '</span> · <b>' + tName(m.a) + ' vs ' + tName(m.b) + '</b>'
          + '<div class="muted" style="font-size:0.68rem;">' + m.venueName + (m.played ? (' · <b class="green">' + m.result + '</b>') : '') + '</div></div>'
          + (!m.played
              ? '<div style="display:flex;gap:4px;flex-shrink:0;">'
                + (involv ? '<button class="btn btn-gold btn-sm dom-play-live" data-isfin="' + (isFin ? "1" : "0") + '" data-idx="' + idx + '" type="button">Play Live</button>' : '')
                + '<button class="btn btn-sm dom-quick-sim" data-isfin="' + (isFin ? "1" : "0") + '" data-idx="' + idx + '" type="button">Sim</button>'
                + '</div>'
              : '<span class="green" style="font-size:0.69rem;font-weight:800;">Done</span>')
          + '</div>';
      }).join("");

      bodyHtml = '<div class="card">'
        + '<div class="section-title"><span>' + cup.title + ' (5 Regions · Domestic Pathway)</span><span class="gold" style="font-size:0.74rem;">' + (cup.champion ? ("CHAMPION: " + cup.champion) : ("Stage: " + cup.stage)) + '</span></div>'
        + '<div class="form-grid">'
        + '<div class="field"><label>Control Region Team</label><select id="domUserTeamSel">' + userOpts + '</select></div>'
        + '<div class="field"><label>Domestic Format (New Season)</label><select id="domFmtSel">' + fmtOpts + '</select></div>'
        + '</div>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">'
        + '<button class="btn btn-primary btn-sm" id="btnDomSimAllLeague" type="button">Sim All League Matches</button>'
        + '<button class="btn btn-gold btn-sm" id="btnDomNewSeason" type="button">New Domestic Season</button>'
        + '</div>'
        + '<div class="table-wrap" style="margin-bottom:10px;"><table><thead><tr><th>#</th><th>Region Team</th><th>P</th><th>W</th><th>L</th><th>D</th><th>Pts</th><th>NRR</th></tr></thead><tbody>'
        + sortedTable.map((r, i) => '<tr class="' + (i < 2 ? "qual-row " : "") + (r.id === cup.userTeamId ? "host-row" : "") + '"><td><b>#' + (i + 1) + '</b></td><td><b>' + r.name + '</b></td><td>' + r.p + '</td><td class="green">' + r.w + '</td><td class="red">' + r.l + '</td><td>' + r.d + '</td><td class="gold"><b>' + r.pts + '</b></td><td>' + (r.nrr >= 0 ? "+" : "") + r.nrr.toFixed(2) + '</td></tr>').join("")
        + '</tbody></table></div>'
        + '<div class="ser-fix-list" style="margin-bottom:10px;">' + fixHtml + '</div>'
        + '<div class="row-2">'
        + '<div class="table-wrap"><div class="gold" style="font-size:0.74rem;font-weight:800;margin-bottom:4px;">Domestic Top Run-Scorers</div><table><thead><tr><th>Player</th><th>Runs</th></tr></thead><tbody>' + (topR.length ? topR.map(([n, r]) => '<tr><td>' + n + '</td><td><b>' + r + '</b></td></tr>').join("") : '<tr><td colspan="2" class="muted">Play domestic matches</td></tr>') + '</tbody></table></div>'
        + '<div class="table-wrap"><div class="gold" style="font-size:0.74rem;font-weight:800;margin-bottom:4px;">Domestic Top Wicket-Takers</div><table><thead><tr><th>Player</th><th>Wkts</th></tr></thead><tbody>' + (topW.length ? topW.map(([n, w]) => '<tr><td>' + n + '</td><td><b>' + w + '</b></td></tr>').join("") : '<tr><td colspan="2" class="muted">Play domestic matches</td></tr>') + '</tbody></table></div>'
        + '</div></div>';
    }

    container.innerHTML = subPills + bodyHtml;

    container.querySelectorAll("#acaSubPills .pill").forEach((b) => {
      b.onclick = () => { activeSubView = b.dataset.av; rerender(); };
    });

    if (activeSubView === "SCOUT") {
      const regSel = document.getElementById("acaRegionSelect");
      if (regSel) regSel.onchange = (e) => { selectedScoutRegion = e.target.value; };
      const btnTrial = document.getElementById("btnRunRegionalTrial");
      if (btnTrial) {
        btnTrial.onclick = () => {
          if (state.fundMillions >= 2) state.fundMillions -= 2;
          runRegionalTrial(state, selectedScoutRegion);
          saveState(true); rerender();
          showToast("4 Naye Regional Youngsters scout ho gaye!");
        };
      }
      container.querySelectorAll(".aca-rename-scout-btn").forEach((b) => {
        b.onclick = () => {
          const p = (state.scoutedProspects || []).find((x) => x.id === b.dataset.pid);
          if (p) openRenameAcademyModal(p);
        };
      });
      container.querySelectorAll(".aca-sign-btn").forEach((b) => {
        b.onclick = () => {
          const p = state.scoutedProspects.find((x) => x.id === b.dataset.pid);
          if (!p) return;
          if (!state.academyPool.some((x) => x.id === p.id)) {
            p.stage = "ACADEMY";
            state.academyPool.unshift(p);
          }
          state.scoutedProspects = state.scoutedProspects.filter((x) => x.id !== p.id);
          saveState(true); rerender();
          showToast(p.fullName + " (" + p.region + ") Academy Camp me sign ho gaya!");
        };
      });
      container.querySelectorAll(".aca-dismiss-btn").forEach((b) => {
        b.onclick = () => {
          state.scoutedProspects = state.scoutedProspects.filter((x) => x.id !== b.dataset.pid);
          saveState(true); rerender();
        };
      });
    }

    if (activeSubView === "ACADEMY") {
      const trainOne = (pid, mode) => {
        const p = state.academyPool.find((x) => x.id === pid);
        if (!p) return;
        const cap = p.potential || 92;
        if (mode === "BAT") {
          if (state.fundMillions >= 1) state.fundMillions -= 1;
          const gain = p.batSkill < cap ? randInt(2, 3) : 0;
          p.batSkill = Math.min(cap, p.batSkill + gain);
          Object.keys(p.shotSkills || {}).forEach((k) => { p.shotSkills[k] = Math.min(98, (p.shotSkills[k] || p.batSkill) + 1); });
          p.campSessions = (p.campSessions || 0) + 1;
          p.confidence = Math.min(100, (p.confidence || 70) + 4);
          showToast(p.fullName + " Batting Camp: BAT -> " + p.batSkill + " (Pot " + cap + ")");
        } else if (mode === "BOWL") {
          if (state.fundMillions >= 1) state.fundMillions -= 1;
          const gain = p.bowlSkill < cap ? randInt(2, 3) : 0;
          p.bowlSkill = Math.min(cap, p.bowlSkill + gain);
          Object.keys(p.bowlVariations || {}).forEach((k) => { p.bowlVariations[k] = Math.min(98, (p.bowlVariations[k] || p.bowlSkill) + 1); });
          p.campSessions = (p.campSessions || 0) + 1;
          p.confidence = Math.min(100, (p.confidence || 70) + 4);
          showToast(p.fullName + " Bowling Camp: BWL -> " + p.bowlSkill + " (Pot " + cap + ")");
        } else {
          if (p.batSkill < cap) p.batSkill = Math.min(cap, p.batSkill + 1);
          if (p.bowlingStyle && p.bowlingStyle !== "None (Non-Bowler)" && p.bowlSkill < cap) p.bowlSkill = Math.min(cap, p.bowlSkill + 1);
          p.formScore = Math.min(100, (p.formScore || 65) + 8);
          p.confidence = Math.min(100, (p.confidence || 70) + 6);
          p.fatigue = 0;
          p.campSessions = (p.campSessions || 0) + 1;
          showToast(p.fullName + " Fitness & Form Camp complete!");
        }
        // Sync skills if already promoted to National Squad
        const nat = (state.playersByCountry["ABR"] || []).find((x) => x.id === p.id);
        if (nat) {
          nat.batSkill = Math.max(nat.batSkill || 0, p.batSkill);
          nat.bowlSkill = Math.max(nat.bowlSkill || 0, p.bowlSkill);
          nat.confidence = Math.max(nat.confidence || 70, p.confidence || 70);
          nat.formScore = Math.max(nat.formScore || 60, p.formScore || 60);
        }
        saveState(true); rerender();
      };

      container.querySelectorAll(".aca-rename-btn").forEach((b) => {
        b.onclick = () => {
          const p = (state.academyPool || []).find((x) => x.id === b.dataset.pid);
          if (p) openRenameAcademyModal(p);
        };
      });
      container.querySelectorAll(".aca-train-bat").forEach((b) => { b.onclick = () => trainOne(b.dataset.pid, "BAT"); });
      container.querySelectorAll(".aca-train-bowl").forEach((b) => { b.onclick = () => trainOne(b.dataset.pid, "BOWL"); });
      container.querySelectorAll(".aca-train-all").forEach((b) => { b.onclick = () => trainOne(b.dataset.pid, "ALL"); });

      const btnAll = document.getElementById("btnCampTrainAll");
      if (btnAll) {
        btnAll.onclick = () => {
          state.academyPool.forEach((p) => {
            const cap = p.potential || 92;
            if (p.batSkill < cap) p.batSkill = Math.min(cap, p.batSkill + 1);
            if (p.bowlingStyle && p.bowlingStyle !== "None (Non-Bowler)" && p.bowlSkill < cap) p.bowlSkill = Math.min(cap, p.bowlSkill + 1);
            p.formScore = Math.min(100, (p.formScore || 65) + 6);
            p.confidence = Math.min(100, (p.confidence || 70) + 5);
            p.campSessions = (p.campSessions || 0) + 1;
          });
          saveState(true); rerender();
          showToast("Full Academy Training Camp complete for all " + state.academyPool.length + " players!");
        };
      }

      container.querySelectorAll(".aca-promote-btn").forEach((b) => {
        b.onclick = () => {
          const p = state.academyPool.find((x) => x.id === b.dataset.pid);
          if (!p) return;
          const ok = promotePlayerToNational(state, p, normalizePlayer);
          saveState(true);
          if (renderAll) renderAll(); else rerender();
          showToast(ok ? (p.fullName + " ABRISTAN National Squad & ACL Pool me promote ho gaya!") : (p.fullName + " pehle se National Squad me hai."));
        };
      });

      container.querySelectorAll(".aca-release-btn").forEach((b) => {
        b.onclick = () => {
          state.academyPool = state.academyPool.filter((x) => x.id !== b.dataset.pid);
          saveState(true); rerender();
          showToast("Player released from Academy.");
        };
      });
    }

    if (activeSubView === "DOMESTIC") {
      const cup = state.domesticCup;
      const uSel = document.getElementById("domUserTeamSel");
      if (uSel) uSel.onchange = (e) => { cup.userTeamId = e.target.value; saveState(true); rerender(); };
      const fSel = document.getElementById("domFmtSel");
      if (fSel) fSel.onchange = (e) => {
        const keepU = cup.userTeamId;
        state.domesticCup = makeDomesticTournament(e.target.value, state.stadiums);
        state.domesticCup.userTeamId = keepU;
        saveState(true); rerender();
        showToast("New Domestic Season (" + e.target.value + ") started!");
      };
      const btnNew = document.getElementById("btnDomNewSeason");
      if (btnNew) btnNew.onclick = () => {
        const keepU = cup.userTeamId;
        const keepF = cup.format;
        state.domesticCup = makeDomesticTournament(keepF, state.stadiums);
        state.domesticCup.userTeamId = keepU;
        saveState(true); rerender();
        showToast("Fresh Regional Trophy Season ready!");
      };

      const simOneDom = (mObj, isFin) => {
        if (!mObj || mObj.played) return;
        const tA = cup.teams.find((t) => t.id === mObj.a);
        const tB = cup.teams.find((t) => t.id === mObj.b);
        const st = (state.stadiums || []).find((s) => s.id === mObj.venueId) || state.stadiums[0];
        const res = HQ.MatchEngine.simulateMatch({
          format: cup.format,
          teamA: { code: tA.id, name: tA.name },
          teamB: { code: tB.id, name: tB.name },
          squadA: buildDomesticSquad(tA, state),
          squadB: buildDomesticSquad(tB, state),
          stadium: st,
          difficulty: state.matchDifficulty || "MEDIUM"
        });
        const out = recordDomesticMatchResult(state, mObj, res, isFin);
        saveState(true); rerender();
        showToast(res.summary + (out.growthNotes.length ? (" · Growth: " + out.growthNotes.slice(0, 2).join(", ")) : ""));
      };

      container.querySelectorAll(".dom-quick-sim").forEach((b) => {
        b.onclick = () => {
          const isFin = b.dataset.isfin === "1";
          const mObj = isFin ? cup.finalMatch : cup.schedule[Number(b.dataset.idx)];
          simOneDom(mObj, isFin);
        };
      });
      container.querySelectorAll(".dom-play-live").forEach((b) => {
        b.onclick = () => {
          const isFin = b.dataset.isfin === "1";
          if (launchDomesticLiveMatch) launchDomesticLiveMatch({ isFinal: isFin, matchIdx: Number(b.dataset.idx) });
        };
      });
      const btnSimAll = document.getElementById("btnDomSimAllLeague");
      if (btnSimAll) {
        btnSimAll.onclick = () => {
          let cnt = 0;
          cup.schedule.forEach((m) => {
            if (m.played) return;
            const tA = cup.teams.find((t) => t.id === m.a);
            const tB = cup.teams.find((t) => t.id === m.b);
            const st = (state.stadiums || []).find((s) => s.id === m.venueId) || state.stadiums[0];
            const res = HQ.MatchEngine.simulateMatch({
              format: cup.format,
              teamA: { code: tA.id, name: tA.name },
              teamB: { code: tB.id, name: tB.name },
              squadA: buildDomesticSquad(tA, state),
              squadB: buildDomesticSquad(tB, state),
              stadium: st,
              difficulty: state.matchDifficulty || "MEDIUM"
            });
            recordDomesticMatchResult(state, m, res, false);
            cnt++;
          });
          saveState(true); rerender();
          showToast(cnt + " Domestic Regional matches simulated! Final unlocked.");
        };
      }
    }
  }

  window.AbristanHQ.AcademyModule = {
    REGIONS,
    ensureAcademyState,
    makeDomesticTournament,
    runRegionalTrial,
    buildDomesticSquad,
    recordDomesticMatchResult,
    promotePlayerToNational,
    renameAcademyPlayer,
    openRenameAcademyModal,
    addCustomUncappedPlayer,
    renderUncappedSquad,
    render
  };
})();
