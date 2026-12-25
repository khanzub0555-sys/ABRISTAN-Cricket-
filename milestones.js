// File: milestones.js (v1.01.23 — Dedicated Milestones Tab: Achievements, Fastest & Elite Clubs, Wins vs Teams, Most POTM & Most POTT)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  const HQ = window.AbristanHQ;

  let activeSubTab = "ACHIEVEMENTS"; // "ACHIEVEMENTS" | "CLUBS" | "AWARDS" | "STREAKS"
  let activeClubKey = "FASTEST";
  let activeStreakCat = "ALL";       // "ALL" | "WICKETS" | "FOURS" | "SIXES" | "MAIDENS" | "FIFTIES" | "HUNDREDS"      // "FASTEST" | "FOURS" | "SIXES" | "WICKETS" | "FIFTIES" | "HUNDREDS" | "WINS"
  let activeFmt = "ALL";             // "ALL" | "TEST" | "ODI" | "T20I"
  let activeCountry = "USER";        // "USER" (Controlled Team) | "ALL" (All 50) | specific code
  let activeComp = "ALL";            // "ALL" | "ODIWC" | "T20WC" | "WTC" | "CHAMPIONS" | "OLYMPICS" | "ASSOCIATE" | "SERIES" | "QUICK" | "ACL"
  let activeVenue = "ALL";           // "ALL" | "HOME" | "AWAY"
  let achFilter = "ALL";             // "ALL" | "UNLOCKED" | "LOCKED"

  function sumCareerField(p, fmt, field) {
    if (!p || !p.career) return 0;
    if (fmt === "ALL") {
      return ["TEST", "ODI", "T20I"].reduce((s, f) => s + ((p.career[f] && Number(p.career[f][field])) || 0), 0);
    }
    return (p.career[fmt] && Number(p.career[fmt][field])) || 0;
  }

  function bestMinField(p, fmt, field) {
    if (!p || !p.career) return 0;
    const fmts = fmt === "ALL" ? ["TEST", "ODI", "T20I"] : [fmt];
    let best = 0;
    fmts.forEach((f) => {
      const v = p.career[f] && Number(p.career[f][field]);
      if (v > 0 && (best === 0 || v < best)) best = v;
    });
    return best;
  }

  function bestMaxField(p, fmt, field) {
    if (!p || !p.career) return 0;
    const fmts = fmt === "ALL" ? ["TEST", "ODI", "T20I"] : [fmt];
    let best = 0;
    fmts.forEach((f) => {
      const v = p.career[f] && Number(p.career[f][field]);
      if (v > best) best = v;
    });
    return best;
  }

  function ledgerMatchFilter(m, fmtFilter, compFilter) {
    if (!m) return false;
    if (fmtFilter && fmtFilter !== "ALL" && m.format !== fmtFilter) return false;
    if (compFilter && compFilter !== "ALL") {
      if (compFilter.startsWith("SERNAME:")) return m.compName === compFilter.slice(8);
      return m.compKey === compFilter;
    }
    return true;
  }

  function computeTeamWinsMap(state, teamCode, fmtFilter, compFilter, venueSplit) {
    const useLedger = (compFilter && compFilter !== "ALL") || (venueSplit && venueSplit !== "ALL");
    if (useLedger) {
      const map = {};
      (state.countries || []).forEach((c) => {
        if (c.code === teamCode) return;
        map[c.code] = { code: c.code, name: c.name, p: 0, w: 0, l: 0, d: 0 };
      });
      (state.matchLedger || []).forEach((m) => {
        if (!ledgerMatchFilter(m, fmtFilter, compFilter)) return;
        if (m.teamA !== teamCode && m.teamB !== teamCode) return;
        const isHome = m.hostCountry === teamCode;
        if (venueSplit === "HOME" && !isHome) return;
        if (venueSplit === "AWAY" && isHome) return;
        const opp = m.teamA === teamCode ? m.teamB : m.teamA;
        if (!map[opp]) map[opp] = { code: opp, name: opp, p: 0, w: 0, l: 0, d: 0 };
        map[opp].p++;
        if (!m.winnerCode) map[opp].d++;
        else if (m.winnerCode === teamCode) map[opp].w++;
        else map[opp].l++;
      });
      return Object.values(map).sort((a, b) => b.w - a.w || b.p - a.p || a.name.localeCompare(b.name));
    }
    const map = {};
    (state.countries || []).forEach((c) => {
      if (c.code === teamCode) return;
      map[c.code] = { code: c.code, name: c.name, p: 0, w: 0, l: 0, d: 0 };
    });
    Object.values(state.h2h || {}).forEach((h) => {
      if (fmtFilter !== "ALL" && h.format !== fmtFilter) return;
      if (h.team1 !== teamCode && h.team2 !== teamCode) return;
      const isT1 = h.team1 === teamCode;
      const opp = isT1 ? h.team2 : h.team1;
      if (!map[opp]) map[opp] = { code: opp, name: opp, p: 0, w: 0, l: 0, d: 0 };
      map[opp].p += (h.p || 0);
      map[opp].w += isT1 ? (h.w1 || 0) : (h.w2 || 0);
      map[opp].l += isT1 ? (h.w2 || 0) : (h.w1 || 0);
      map[opp].d += (h.d || 0);
    });
    return Object.values(map).sort((a, b) => b.w - a.w || b.p - a.p || a.name.localeCompare(b.name));
  }

  function evaluateAchievements(state, userCode) {
    const sq = (state.playersByCountry && state.playersByCountry[userCode]) || [];
    const userCountry = (state.countries || []).find((c) => c.code === userCode);
    const winsList = computeTeamWinsMap(state, userCode, "ALL");
    const totalWins = winsList.reduce((s, r) => s + r.w, 0);
    const testWins = computeTeamWinsMap(state, userCode, "TEST").reduce((s, r) => s + r.w, 0);
    const odiWins = computeTeamWinsMap(state, userCode, "ODI").reduce((s, r) => s + r.w, 0);
    const t20Wins = computeTeamWinsMap(state, userCode, "T20I").reduce((s, r) => s + r.w, 0);
    const uniqueOppsBeaten = winsList.filter((r) => r.w > 0).length;

    const maxRuns = sq.reduce((m, p) => Math.max(m, sumCareerField(p, "ALL", "runs")), 0);
    const maxHS = sq.reduce((m, p) => Math.max(m, bestMaxField(p, "ALL", "hs")), 0);
    const max50s = sq.reduce((m, p) => Math.max(m, sumCareerField(p, "ALL", "fifties")), 0);
    const max100s = sq.reduce((m, p) => Math.max(m, sumCareerField(p, "ALL", "hundreds")), 0);
    const maxFours = sq.reduce((m, p) => Math.max(m, sumCareerField(p, "ALL", "fours")), 0);
    const maxSixes = sq.reduce((m, p) => Math.max(m, sumCareerField(p, "ALL", "sixes")), 0);
    const maxWkts = sq.reduce((m, p) => Math.max(m, sumCareerField(p, "ALL", "wickets")), 0);
    const maxFiveW = sq.reduce((m, p) => Math.max(m, sumCareerField(p, "ALL", "fiveW")), 0);
    const maxMaidens = sq.reduce((m, p) => Math.max(m, sumCareerField(p, "ALL", "maidens")), 0);
    const maxCatches = sq.reduce((m, p) => Math.max(m, sumCareerField(p, "ALL", "catches")), 0);
    const maxRunOuts = sq.reduce((m, p) => Math.max(m, sumCareerField(p, "ALL", "runOuts")), 0);
    const maxWK = sq.reduce((m, p) => Math.max(m, sumCareerField(p, "ALL", "wkCatches") + sumCareerField(p, "ALL", "stumpings")), 0);
    const maxPOTM = sq.reduce((m, p) => Math.max(m, sumCareerField(p, "ALL", "potmAwards")), 0);
    const maxPOTT = sq.reduce((m, p) => Math.max(m, sumCareerField(p, "ALL", "pottAwards")), 0);
    const slog = Array.isArray(state.streakLog) ? state.streakLog : [];
    const userLog = slog.filter((e) => !e.countryCode || e.countryCode === userCode);
    const maxHtW = Math.max(sq.reduce((m, p) => Math.max(m, sumCareerField(p, "ALL", "htWickets")), 0), userLog.some((e) => e.kind === "WICKETS" && e.tier === "HATTRICK") ? 1 : 0);
    const maxHt6 = Math.max(sq.reduce((m, p) => Math.max(m, sumCareerField(p, "ALL", "htSixes")), 0), userLog.some((e) => e.kind === "SIXES" && e.tier === "HATTRICK") ? 1 : 0);
    const maxHt4 = Math.max(sq.reduce((m, p) => Math.max(m, sumCareerField(p, "ALL", "htFours")), 0), userLog.some((e) => e.kind === "FOURS" && e.tier === "HATTRICK") ? 1 : 0);
    const maxHtM = Math.max(sq.reduce((m, p) => Math.max(m, sumCareerField(p, "ALL", "htMaidens")), 0), userLog.some((e) => e.kind === "MAIDENS" && e.tier === "HATTRICK") ? 1 : 0);
    const maxHt50 = Math.max(sq.reduce((m, p) => Math.max(m, sumCareerField(p, "ALL", "htFifties") + sumCareerField(p, "ALL", "htHundreds")), 0), userLog.some((e) => (e.kind === "FIFTIES" || e.kind === "HUNDREDS") && e.tier === "HATTRICK") ? 1 : 0);
    const anySuper6 = Math.max(sq.reduce((m, p) => Math.max(m, sumCareerField(p, "ALL", "s6Wickets") + sumCareerField(p, "ALL", "s6Sixes") + sumCareerField(p, "ALL", "s6Fours") + sumCareerField(p, "ALL", "s6Maidens") + sumCareerField(p, "ALL", "s6Fifties") + sumCareerField(p, "ALL", "s6Hundreds")), 0), userLog.some((e) => e.tier === "SUPER6") ? 1 : 0);

    const trophies = (state.trophies || []).filter((t) => t.winnerCode === userCode);
    const hasWC = trophies.some((t) => (t.title || "").toLowerCase().includes("world cup"));
    const hasCT = trophies.some((t) => (t.title || "").toLowerCase().includes("champions trophy"));
    const hasOly = trophies.some((t) => (t.category || "").toLowerCase().includes("olympic"));
    const hasSeries = trophies.some((t) => (t.category || "").toLowerCase().includes("series"));

    const bestRank = ["TEST", "ODI", "T20I"].reduce((best, fmt) => {
      const sorted = [...(state.countries || [])].sort((a, b) => (b.ratings[fmt] || 0) - (a.ratings[fmt] || 0));
      const idx = sorted.findIndex((c) => c.code === userCode);
      const rVal = userCountry && (userCountry.ratings[fmt] || 0) > 0 ? (idx + 1) : 25;
      return Math.min(best, rVal);
    }, 25);

    const beatTop5 = ["IND", "AUS", "ENG", "RSA", "NZL"].some((topC) => topC !== userCode && winsList.some((r) => r.code === topC && r.w > 0));
    const maxTeamTotal = userCountry && userCountry.teamRecords
      ? Math.max(userCountry.teamRecords.TEST?.highestTotalVal || 0, userCountry.teamRecords.ODI?.highestTotalVal || 0, userCountry.teamRecords.T20I?.highestTotalVal || 0)
      : 0;

    return [
      // Batting Milestones
      { id: "A01", cat: "Batting", title: "Maiden Fifty", desc: "Kisi bhi player se pehla 50+ score banayein", cur: Math.min(1, max50s + max100s), target: 1, tier: "Bronze" },
      { id: "A02", cat: "Batting", title: "Century Maker", desc: "Pehla International Hundred (100+) score karein", cur: Math.min(1, max100s), target: 1, tier: "Silver" },
      { id: "A03", cat: "Batting", title: "Double Centurion", desc: "Ek innings me 200+ individual score banayein", cur: Math.min(200, maxHS), target: 200, tier: "Gold" },
      { id: "A04", cat: "Batting", title: "1,000 Runs Club", desc: "Ek player ke 1,000 career runs poore karein", cur: Math.min(1000, maxRuns), target: 1000, tier: "Silver" },
      { id: "A05", cat: "Batting", title: "5,000 Runs Legend", desc: "Ek player ke 5,000 career runs poore karein", cur: Math.min(5000, maxRuns), target: 5000, tier: "Gold" },
      { id: "A06", cat: "Batting", title: "10,000 Runs Icon", desc: "All-time batting giant: 10,000 career runs", cur: Math.min(10000, maxRuns), target: 10000, tier: "Platinum" },
      { id: "A07", cat: "Batting", title: "Century Machine (10×100s)", desc: "Ek player ke 10 international centuries", cur: Math.min(10, max100s), target: 10, tier: "Gold" },
      { id: "A08", cat: "Batting", title: "Boundary King (100 Fours)", desc: "Ek player ke 100 career Fours (4s Club)", cur: Math.min(100, maxFours), target: 100, tier: "Silver" },
      { id: "A09", cat: "Batting", title: "Sixes Blaster (50 Sixes)", desc: "Ek player ke 50 career Sixes (6s Club)", cur: Math.min(50, maxSixes), target: 50, tier: "Gold" },

      // Bowling Milestones
      { id: "A10", cat: "Bowling", title: "First Five-For (5W)", desc: "Ek innings me 5 wicket haul hasil karein", cur: Math.min(1, maxFiveW), target: 1, tier: "Silver" },
      { id: "A11", cat: "Bowling", title: "50 Wickets Club", desc: "Ek bowler ke 50 international wickets", cur: Math.min(50, maxWkts), target: 50, tier: "Silver" },
      { id: "A12", cat: "Bowling", title: "100 Wickets Spearhead", desc: "Ek bowler ke 100 international wickets", cur: Math.min(100, maxWkts), target: 100, tier: "Gold" },
      { id: "A13", cat: "Bowling", title: "250 Wickets Legend", desc: "Ek bowler ke 250 career wickets", cur: Math.min(250, maxWkts), target: 250, tier: "Platinum" },
      { id: "A14", cat: "Bowling", title: "Maiden Master (15 Maidens)", desc: "Ek bowler ke 15 Maiden Overs", cur: Math.min(15, maxMaidens), target: 15, tier: "Silver" },
      { id: "A15", cat: "Bowling", title: "5-Fer Hunter (5×5W)", desc: "Ek bowler ke 5 baar Five-Wicket Hauls", cur: Math.min(5, maxFiveW), target: 5, tier: "Gold" },

      // Fielding & WK & Awards
      { id: "A16", cat: "Fielding", title: "Safe Hands (15 Catches)", desc: "Ek fielder ke 15 career catches", cur: Math.min(15, maxCatches), target: 15, tier: "Silver" },
      { id: "A17", cat: "Fielding", title: "Direct Hit Specialist", desc: "Ek fielder ke 5 career Run Outs", cur: Math.min(5, maxRunOuts), target: 5, tier: "Silver" },
      { id: "A18", cat: "Fielding", title: "Glovework Ace (20 WK)", desc: "Wicketkeeper ke 20 career dismissals (Catches+St)", cur: Math.min(20, maxWK), target: 20, tier: "Gold" },
      { id: "A19", cat: "Awards",   title: "Match Winner (5×POTM)", desc: "Ek player ko 5 Player of the Match awards", cur: Math.min(5, maxPOTM), target: 5, tier: "Gold" },
      { id: "A20", cat: "Awards",   title: "Series Dominator (POTT)", desc: "Player of the Series / Tournament award jeetein", cur: Math.min(1, maxPOTT), target: 1, tier: "Gold" },

      // Team, Wins & Trophies
      { id: "A21", cat: "Team", title: "Historic First Win", desc: "Pehla official international match jeetein", cur: Math.min(1, totalWins), target: 1, tier: "Bronze" },
      { id: "A22", cat: "Team", title: "Giant Killer", desc: "Kisi bhi Top-5 cricket nation ko harayein", cur: beatTop5 ? 1 : 0, target: 1, tier: "Gold" },
      { id: "A23", cat: "Team", title: "Test Triumph", desc: "Pehla 5-Day Test match jeetein", cur: Math.min(1, testWins), target: 1, tier: "Silver" },
      { id: "A24", cat: "Team", title: "25 Match Win Club", desc: "Team ke 25 international wins poore karein", cur: Math.min(25, totalWins), target: 25, tier: "Gold" },
      { id: "A25", cat: "Team", title: "Global Conquerors", desc: "10 alag-alag countries ke khilaf jeet darj karein", cur: Math.min(10, uniqueOppsBeaten), target: 10, tier: "Gold" },
      { id: "A26", cat: "Team", title: "400+ Powerhouse", desc: "Ek innings me 400+ team score banayein", cur: Math.min(400, maxTeamTotal), target: 400, tier: "Silver" },
      { id: "A27", cat: "Team", title: "Series & Cup Winner", desc: "Bilateral ya Multi-Team Series trophy jeetein", cur: hasSeries ? 1 : 0, target: 1, tier: "Silver" },
      { id: "A28", cat: "Team", title: "World / Olympic Champion", desc: "World Cup, Champions Trophy ya Olympics Medal jeetein", cur: (hasWC || hasCT || hasOly) ? 1 : 0, target: 1, tier: "Platinum" },
      { id: "A29", cat: "Team", title: "Break Into Top 10", desc: "Kisi bhi format ki ICC Rankings me Top 10 me aayein", cur: bestRank <= 10 ? 1 : 0, target: 1, tier: "Gold" },
      { id: "A30", cat: "Team", title: "World #1 Throne", desc: "Kisi bhi format me World Rank #1 hasil karein", cur: bestRank === 1 ? 1 : 0, target: 1, tier: "Platinum" },
      { id: "A31", cat: "Hat-Tricks", title: "Wicket Hat-Trick (3×W)", desc: "Lagatar 3 balls me 3 wickets lein", cur: Math.min(1, maxHtW), target: 1, tier: "Gold" },
      { id: "A32", cat: "Hat-Tricks", title: "6s Hat-Trick (3×6s)", desc: "Lagatar 3 balls par 3 chhakke marein", cur: Math.min(1, maxHt6), target: 1, tier: "Silver" },
      { id: "A33", cat: "Hat-Tricks", title: "4s Hat-Trick (3×4s)", desc: "Lagatar 3 balls par 3 chauke marein", cur: Math.min(1, maxHt4), target: 1, tier: "Silver" },
      { id: "A34", cat: "Hat-Tricks", title: "Maiden Hat-Trick (3×Mdn)", desc: "Lagatar 3 Maiden Overs dalein", cur: Math.min(1, maxHtM), target: 1, tier: "Gold" },
      { id: "A35", cat: "Hat-Tricks", title: "3×50s / 3×100s Streak", desc: "Lagatar 3 innings me 50+ ya 100+ score karein", cur: Math.min(1, maxHt50), target: 1, tier: "Gold" },
      { id: "A36", cat: "Super-6",    title: "Ultimate Super-6 (6-in-a-Row)", desc: "Lagatar 6 Wickets / 6×6s / 6×4s / 6×Mdn / 6×50s / 6×100s", cur: Math.min(1, anySuper6), target: 1, tier: "Platinum" }
    ];
  }

  function render({ container, state, getUserCode }) {
    if (!container) return;
    const userCode = getUserCode ? getUserCode() : (state.controlledCountry || "ABR");
    const userCountry = (state.countries || []).find((c) => c.code === userCode) || { code: userCode, name: userCode };
    const flagOf = (cc) => (HQ.Flags ? HQ.Flags.flagImgHTML(cc, 16) : "");
    const genderTag = state.activeGender === "WOMEN" ? "WOMEN'S" : "MEN'S";

    const rerender = () => render({ container, state, getUserCode });

    const topPills = '<div class="pill-row" id="msMainPills">'
      + '<button class="pill ' + (activeSubTab === "ACHIEVEMENTS" ? "active" : "") + '" data-sub="ACHIEVEMENTS" type="button">1. Achievements (36)</button>'
      + '<button class="pill ' + (activeSubTab === "CLUBS" ? "active" : "") + '" data-sub="CLUBS" type="button">2. Fastest &amp; Clubs</button>'
      + '<button class="pill ' + (activeSubTab === "AWARDS" ? "active" : "") + '" data-sub="AWARDS" type="button">3. Wins vs Teams &amp; POTM/POTT</button>'
      + '<button class="pill ' + (activeSubTab === "STREAKS" ? "active" : "") + '" data-sub="STREAKS" type="button">4. Hat-Tricks (3×) &amp; Super-6 (6×)</button>'
      + '</div>';

    let bodyHtml = "";

    // ==================== SUB-TAB 1: ACHIEVEMENTS ====================
    if (activeSubTab === "ACHIEVEMENTS") {
      const list = evaluateAchievements(state, userCode);
      const unlockedCnt = list.filter((a) => a.cur >= a.target).length;
      const pctAll = Math.round((unlockedCnt / list.length) * 100);
      const filtered = list.filter((a) => achFilter === "ALL" ? true : (achFilter === "UNLOCKED" ? a.cur >= a.target : a.cur < a.target));

      bodyHtml = '<div class="card">'
        + '<div class="section-title"><span>' + flagOf(userCode) + ' ' + userCountry.name + ' (' + genderTag + ') — Career Achievements</span>'
        + '<span class="gold" style="font-size:0.78rem;"><b>' + unlockedCnt + ' / ' + list.length + ' Unlocked (' + pctAll + '%)</b></span></div>'
        + '<div class="net-bar-track" style="margin-bottom:10px;"><div class="net-bar-fill" style="width:' + pctAll + '%;background:linear-gradient(90deg,#eab308,#10b981);"></div></div>'
        + '<div class="pill-row" id="achFilterPills">'
        + '<button class="pill ' + (achFilter === "ALL" ? "active" : "") + '" data-af="ALL" type="button">All (' + list.length + ')</button>'
        + '<button class="pill ' + (achFilter === "UNLOCKED" ? "active" : "") + '" data-af="UNLOCKED" type="button">Unlocked (' + unlockedCnt + ')</button>'
        + '<button class="pill ' + (achFilter === "LOCKED" ? "active" : "") + '" data-af="LOCKED" type="button">In Progress (' + (list.length - unlockedCnt) + ')</button>'
        + '</div>'
        + '<div class="ach-grid">'
        + filtered.map((a) => {
            const done = a.cur >= a.target;
            const p = Math.min(100, Math.round((a.cur / Math.max(1, a.target)) * 100));
            return '<div class="ach-card ' + (done ? "unlocked" : "locked") + '">'
              + '<div class="ach-head"><span class="ach-cat">' + a.cat + '</span><span class="ach-tier ' + a.tier.toLowerCase() + '">' + (done ? "UNLOCKED" : a.tier) + '</span></div>'
              + '<b style="font-size:0.83rem;display:block;margin-top:3px;">' + a.title + '</b>'
              + '<div class="muted" style="font-size:0.69rem;margin:3px 0 6px;">' + a.desc + '</div>'
              + '<div class="net-bar-track" style="height:7px;"><div class="net-bar-fill" style="width:' + p + '%;background:' + (done ? "#10b981" : "#eab308") + ';"></div></div>'
              + '<div style="display:flex;justify-content:space-between;font-size:0.66rem;margin-top:4px;"><span class="muted">Progress</span><b class="' + (done ? "green" : "gold") + '">' + a.cur + ' / ' + a.target + '</b></div>'
              + '</div>';
          }).join("")
        + '</div></div>';
    }

    // ==================== SUB-TAB 2: FASTEST & ELITE CLUBS ====================
    if (activeSubTab === "CLUBS") {
      const targetCC = activeCountry === "USER" ? userCode : activeCountry;
      let allPlayers = targetCC === "ALL"
        ? Object.values(state.playersByCountry || {}).flat()
        : ((state.playersByCountry && state.playersByCountry[targetCC]) || []);
      if (activeComp !== "ALL" || activeVenue !== "ALL") {
        const pAgg = {};
        const mkAgg = (id, name, cc) => {
          const k = (id || name) + "_" + cc;
          if (!pAgg[k]) {
            pAgg[k] = {
              id: id || name, fullName: name, countryCode: cc, _m: new Set(),
              career: {
                TEST: { matches: 0, runs: 0, fours: 0, sixes: 0, wickets: 0, fifties: 0, hundreds: 0, fastest50Balls: 0, fastest100Balls: 0, innsTo1000: 0, matchesTo50W: 0 },
                ODI:  { matches: 0, runs: 0, fours: 0, sixes: 0, wickets: 0, fifties: 0, hundreds: 0, fastest50Balls: 0, fastest100Balls: 0, innsTo1000: 0, matchesTo50W: 0 },
                T20I: { matches: 0, runs: 0, fours: 0, sixes: 0, wickets: 0, fifties: 0, hundreds: 0, fastest50Balls: 0, fastest100Balls: 0, innsTo1000: 0, matchesTo50W: 0 }
              }
            };
          }
          return pAgg[k];
        };
        const vOk = (cc, hc) => activeVenue === "ALL" ? true : (activeVenue === "HOME" ? cc === hc : cc !== hc);
        (state.matchLedger || []).forEach((m) => {
          if (!ledgerMatchFilter(m, activeFmt, activeComp)) return;
          const fKey = (m.format === "TEST" || m.format === "ODI" || m.format === "T20I") ? m.format : "T20I";
          (m.innings || []).forEach((inn) => {
            if ((targetCC === "ALL" || inn.teamCode === targetCC) && vOk(inn.teamCode, m.hostCountry)) {
              (inn.batters || []).forEach((b) => {
                const pa = mkAgg(b.id, b.name, inn.teamCode);
                const c = pa.career[fKey];
                if (!pa._m.has(m.id + "_" + fKey)) { pa._m.add(m.id + "_" + fKey); c.matches++; }
                c.runs += (b.r || 0); c.fours += (b.f || 0); c.sixes += (b.s || 0);
                if ((b.r || 0) >= 100) c.hundreds++; else if ((b.r || 0) >= 50) c.fifties++;
                if ((b.b50 || 0) > 0 && (!c.fastest50Balls || b.b50 < c.fastest50Balls)) c.fastest50Balls = b.b50;
                if ((b.b100 || 0) > 0 && (!c.fastest100Balls || b.b100 < c.fastest100Balls)) c.fastest100Balls = b.b100;
              });
            }
            if ((targetCC === "ALL" || inn.bowlTeamCode === targetCC) && vOk(inn.bowlTeamCode, m.hostCountry)) {
              (inn.bowlers || []).forEach((bw) => {
                const pa = mkAgg(bw.id, bw.name, inn.bowlTeamCode);
                const c = pa.career[fKey];
                if (!pa._m.has(m.id + "_" + fKey)) { pa._m.add(m.id + "_" + fKey); c.matches++; }
                c.wickets += (bw.w || 0);
              });
            }
          });
        });
        allPlayers = Object.values(pAgg);
      }

      const compOptsHtml = [
        ["ALL", "All Tournaments & Series"],
        ["ODIWC", "ODI World Cup"], ["T20WC", "T20 World Cup"], ["WTC", "World Test Championship"],
        ["CHAMPIONS", "Champions Trophy"], ["OLYMPICS", "Olympics Games"], ["ASSOCIATE", "Associate Cup"],
        ["SERIES", "Bilateral & Multi Series"], ["QUICK", "Quick International"], ["ACL", "ACL T10"]
      ].map(([k, l]) => '<option value="' + k + '"' + (activeComp === k ? " selected" : "") + '>' + l + '</option>').join("");
      const filterBar = '<div class="form-grid">'
        + '<div class="field"><label>Tournament</label><select id="msCompSel">' + compOptsHtml + '</select></div>'
        + '<div class="field"><label>Home / Away</label><select id="msVenueSel">'
        + '<option value="ALL"' + (activeVenue === "ALL" ? " selected" : "") + '>All (Home + Away)</option>'
        + '<option value="HOME"' + (activeVenue === "HOME" ? " selected" : "") + '>Home Only</option>'
        + '<option value="AWAY"' + (activeVenue === "AWAY" ? " selected" : "") + '>Away Only</option>'
        + '</select></div>'
        + '<div class="field"><label>Format</label><select id="msFmtSel">'
        + '<option value="ALL"' + (activeFmt === "ALL" ? " selected" : "") + '>All Formats</option>'
        + '<option value="TEST"' + (activeFmt === "TEST" ? " selected" : "") + '>TEST</option>'
        + '<option value="ODI"' + (activeFmt === "ODI" ? " selected" : "") + '>ODI</option>'
        + '<option value="T20I"' + (activeFmt === "T20I" ? " selected" : "") + '>T20I</option>'
        + '</select></div>'
        + '<div class="field"><label>Team Scope</label><select id="msCountrySel">'
        + '<option value="USER"' + (activeCountry === "USER" ? " selected" : "") + '>' + userCountry.name + ' Only</option>'
        + '<option value="ALL"' + (activeCountry === "ALL" ? " selected" : "") + '>All ' + (state.countries || []).length + ' Countries</option>'
        + (state.countries || []).map((c) => '<option value="' + c.code + '"' + (activeCountry === c.code ? " selected" : "") + '>' + c.name + ' (' + c.code + ')</option>').join("")
        + '</select></div></div>';

      const clubPills = '<div class="pill-row" id="msClubPills">'
        + [['FASTEST', 'Fastest Top List'], ['FOURS', '4s Club'], ['SIXES', '6s Club'], ['WICKETS', 'Wicket Club'], ['FIFTIES', '50s Club'], ['HUNDREDS', '100s Club'], ['WINS', 'Match Win Club']]
          .map(([k, lbl]) => '<button class="pill ' + (activeClubKey === k ? "active" : "") + '" data-ck="' + k + '" type="button">' + lbl + '</button>').join("")
        + '</div>';

      let clubBody = "";
      if (activeClubKey === "FASTEST") {
        const f50 = allPlayers.map((p) => ({ p, val: bestMinField(p, activeFmt, "fastest50Balls") })).filter((x) => x.val > 0).sort((a, b) => a.val - b.val).slice(0, 12);
        const f100 = allPlayers.map((p) => ({ p, val: bestMinField(p, activeFmt, "fastest100Balls") })).filter((x) => x.val > 0).sort((a, b) => a.val - b.val).slice(0, 12);
        const f1k = allPlayers.map((p) => ({ p, val: bestMinField(p, activeFmt, "innsTo1000") })).filter((x) => x.val > 0).sort((a, b) => a.val - b.val).slice(0, 10);
        const f50w = allPlayers.map((p) => ({ p, val: bestMinField(p, activeFmt, "matchesTo50W") })).filter((x) => x.val > 0).sort((a, b) => a.val - b.val).slice(0, 10);

        const mkFastTbl = (title, unit, rows) => '<div class="card" style="margin:0;"><div class="section-title"><span>' + title + '</span></div>'
          + '<div class="table-wrap"><table><thead><tr><th>#</th><th>Player</th><th>' + unit + '</th></tr></thead><tbody>'
          + (rows.length ? rows.map((x, i) => '<tr class="' + (x.p.countryCode === userCode ? "host-row" : "") + '"><td><b>#' + (i + 1) + '</b></td><td>' + flagOf(x.p.countryCode) + ' <b>' + x.p.fullName + '</b></td><td class="gold"><b>' + x.val + ' ' + unit + '</b></td></tr>').join("") : '<tr><td colspan="3" class="muted">Play matches to set Fastest records!</td></tr>')
          + '</tbody></table></div></div>';

        clubBody = '<div class="row-2" style="margin-bottom:10px;">'
          + mkFastTbl("Fastest 50 (Fewest Balls)", "Balls", f50)
          + mkFastTbl("Fastest 100 (Fewest Balls)", "Balls", f100)
          + '</div><div class="row-2">'
          + mkFastTbl("Fastest to 1,000 Runs", "Innings", f1k)
          + mkFastTbl("Fastest to 50 Wickets", "Matches", f50w)
          + '</div>';
      } else if (activeClubKey === "WINS") {
        // Match Win Club: Team Wins across all 25 nations (Home + Away + Live H2H!)
        const teamRows = (state.countries || []).map((c) => {
          const fmts = activeFmt === "ALL" ? ["TEST", "ODI", "T20I"] : [activeFmt];
          let hw = 0, aw = 0;
          fmts.forEach((f) => {
            const tr = c.teamRecords && c.teamRecords[f];
            if (tr) { hw += (tr.homeWins || 0); aw += (tr.awayWins || 0); }
          });
          return { c, hw, aw, tot: hw + aw };
        }).sort((a, b) => b.tot - a.tot);

        clubBody = '<div class="table-wrap"><table><thead><tr><th>#</th><th>Team</th><th>Home Wins</th><th>Away Wins</th><th>Total Wins</th><th>Club Badge</th></tr></thead><tbody>'
          + teamRows.map((r, i) => {
              const badge = r.tot >= 500 ? "500+ Legends" : r.tot >= 200 ? "200+ Elite" : r.tot >= 50 ? "50+ Club" : r.tot >= 10 ? "10+ Club" : (r.tot > 0 ? "Rising" : "0 Wins");
              return '<tr class="' + (r.c.code === userCode ? "host-row" : "") + '"><td><b>#' + (i + 1) + '</b></td><td>' + flagOf(r.c.code) + ' <b>' + r.c.name + '</b></td><td class="green">' + r.hw + '</td><td class="blue">' + r.aw + '</td><td class="gold"><b>' + r.tot + '</b></td><td><span class="ser-tba-pill">' + badge + '</span></td></tr>';
            }).join("")
          + '</tbody></table></div>';
      } else {
        const cfgMap = {
          FOURS:    { field: "fours",    lbl: "Fours (4s)",     tiers: [500, 250, 100, 50] },
          SIXES:    { field: "sixes",    lbl: "Sixes (6s)",     tiers: [200, 100, 50, 20] },
          WICKETS:  { field: "wickets",  lbl: "Wickets",        tiers: [300, 200, 100, 50] },
          FIFTIES:  { field: "fifties",  lbl: "Half-Centuries", tiers: [50, 25, 10, 5] },
          HUNDREDS: { field: "hundreds", lbl: "Centuries",      tiers: [25, 10, 5, 1] }
        };
        const cfg = cfgMap[activeClubKey] || cfgMap.FOURS;
        const sorted = allPlayers
          .map((p) => ({ p, val: sumCareerField(p, activeFmt, cfg.field), m: Math.floor(sumCareerField(p, activeFmt, "matches")) }))
          .sort((a, b) => b.val - a.val || a.m - b.m)
          .slice(0, 35);

        const clubBadge = (v) => {
          for (const t of cfg.tiers) { if (v >= t) return t + "+ Club"; }
          return v > 0 ? "Active" : "-";
        };

        clubBody = '<div class="table-wrap"><table><thead><tr><th>#</th><th>Player</th><th>Team</th><th>Matches</th><th>' + cfg.lbl + '</th><th>Club Tier</th></tr></thead><tbody>'
          + (sorted.length ? sorted.map((r, i) => '<tr class="' + (r.p.countryCode === userCode ? "host-row" : "") + '"><td><b>#' + (i + 1) + '</b></td><td><b>' + r.p.fullName + '</b></td><td>' + flagOf(r.p.countryCode) + ' ' + r.p.countryCode + '</td><td>' + r.m + '</td><td class="gold"><b>' + r.val + '</b></td><td><span class="ser-tba-pill">' + clubBadge(r.val) + '</span></td></tr>').join("") : '<tr><td colspan="6" class="muted">No players found.</td></tr>')
          + '</tbody></table></div>';
      }

      bodyHtml = '<div class="card">' + filterBar + clubPills + clubBody + '</div>';
    }

    // ==================== SUB-TAB 3: WINS VS EACH TEAM + MOST POTM + MOST POTT ====================
    if (activeSubTab === "AWARDS") {
      const targetCC = activeCountry === "USER" || activeCountry === "ALL" ? userCode : activeCountry;
      const targetObj = (state.countries || []).find((c) => c.code === targetCC) || userCountry;
      const oppBreakdown = computeTeamWinsMap(state, targetCC, activeFmt, activeComp, activeVenue);
      const totP = oppBreakdown.reduce((s, r) => s + r.p, 0);
      const totW = oppBreakdown.reduce((s, r) => s + r.w, 0);
      const totL = oppBreakdown.reduce((s, r) => s + r.l, 0);
      const totD = oppBreakdown.reduce((s, r) => s + r.d, 0);

      const allPlayers = Object.values(state.playersByCountry || {}).flat();
      const topPOTM = allPlayers.map((p) => ({ p, val: sumCareerField(p, activeFmt, "potmAwards") })).filter((x) => x.val > 0 || x.p.countryCode === userCode).sort((a, b) => b.val - a.val).slice(0, 15);
      const topPOTT = allPlayers.map((p) => ({ p, val: sumCareerField(p, activeFmt, "pottAwards") })).filter((x) => x.val > 0 || x.p.countryCode === userCode).sort((a, b) => b.val - a.val).slice(0, 15);

      bodyHtml = '<div class="card">'
        + '<div class="section-title"><span>' + flagOf(targetCC) + ' ' + targetObj.name + ' — Wins Against Each Team (Kis Team ke Against Kitne Jeete)</span>'
        + '<span class="gold" style="font-size:0.74rem;">Total: ' + totP + 'P · <b class="green">' + totW + 'W</b> · ' + totL + 'L · ' + totD + 'D</span></div>'
        + '<div class="form-grid">'
        + '<div class="field"><label>Tournament</label><select id="msCompSel">'
        + [["ALL", "All Tournaments & Series"], ["ODIWC", "ODI World Cup"], ["T20WC", "T20 World Cup"], ["WTC", "World Test Championship"], ["CHAMPIONS", "Champions Trophy"], ["OLYMPICS", "Olympics Games"], ["ASSOCIATE", "Associate Cup"], ["SERIES", "Bilateral & Multi Series"], ["QUICK", "Quick International"]]
          .map(([k, l]) => '<option value="' + k + '"' + (activeComp === k ? " selected" : "") + '>' + l + '</option>').join("")
        + '</select></div>'
        + '<div class="field"><label>Home / Away</label><select id="msVenueSel">'
        + '<option value="ALL"' + (activeVenue === "ALL" ? " selected" : "") + '>All (Home + Away)</option>'
        + '<option value="HOME"' + (activeVenue === "HOME" ? " selected" : "") + '>Home Only</option>'
        + '<option value="AWAY"' + (activeVenue === "AWAY" ? " selected" : "") + '>Away Only</option>'
        + '</select></div>'
        + '<div class="field"><label>Format</label><select id="msFmtSel">'
        + '<option value="ALL"' + (activeFmt === "ALL" ? " selected" : "") + '>All Formats Combined</option>'
        + '<option value="TEST"' + (activeFmt === "TEST" ? " selected" : "") + '>TEST</option>'
        + '<option value="ODI"' + (activeFmt === "ODI" ? " selected" : "") + '>ODI</option>'
        + '<option value="T20I"' + (activeFmt === "T20I" ? " selected" : "") + '>T20I</option>'
        + '</select></div>'
        + '<div class="field"><label>Inspect Team</label><select id="msCountrySel">'
        + '<option value="USER"' + (activeCountry === "USER" ? " selected" : "") + '>' + userCountry.name + ' (My Team)</option>'
        + (state.countries || []).map((c) => '<option value="' + c.code + '"' + (activeCountry === c.code ? " selected" : "") + '>' + c.name + ' (' + c.code + ')</option>').join("")
        + '</select></div></div>'
        + '<div class="table-wrap"><table><thead><tr><th>Opponent Team</th><th>Played</th><th>Won</th><th>Lost</th><th>Draw/Tie</th><th>Win %</th></tr></thead><tbody>'
        + oppBreakdown.map((r) => {
            const wp = r.p > 0 ? ((r.w / r.p) * 100).toFixed(1) + "%" : "-";
            return '<tr class="' + (r.w > 0 ? "qual-row" : "") + '"><td>' + flagOf(r.code) + ' <b>' + r.name + '</b> (' + r.code + ')</td><td>' + r.p + '</td><td class="green"><b>' + r.w + '</b></td><td class="red">' + r.l + '</td><td>' + r.d + '</td><td class="gold"><b>' + wp + '</b></td></tr>';
          }).join("")
        + '</tbody></table></div></div>'

        + '<div class="row-2">'
        + '<div class="card"><div class="section-title"><span>Most Player of the Match (POTM)</span></div>'
        + '<div class="table-wrap"><table><thead><tr><th>#</th><th>Player</th><th>Team</th><th>POTM Awards</th></tr></thead><tbody>'
        + topPOTM.map((x, i) => '<tr class="' + (x.p.countryCode === userCode ? "host-row" : "") + '"><td><b>#' + (i + 1) + '</b></td><td><b>' + x.p.fullName + '</b></td><td>' + flagOf(x.p.countryCode) + ' ' + x.p.countryCode + '</td><td class="gold"><b>' + x.val + '</b></td></tr>').join("")
        + '</tbody></table></div></div>'

        + '<div class="card"><div class="section-title"><span>Most Player of the Tournament / Series (POTT)</span></div>'
        + '<div class="table-wrap"><table><thead><tr><th>#</th><th>Player</th><th>Team</th><th>POTT Awards</th></tr></thead><tbody>'
        + topPOTT.map((x, i) => '<tr class="' + (x.p.countryCode === userCode ? "host-row" : "") + '"><td><b>#' + (i + 1) + '</b></td><td><b>' + x.p.fullName + '</b></td><td>' + flagOf(x.p.countryCode) + ' ' + x.p.countryCode + '</td><td class="gold"><b>' + x.val + '</b></td></tr>').join("")
        + '</tbody></table></div></div>'
        + '</div>';
    }

    // ==================== SUB-TAB 4: HAT-TRICKS (3x) & SUPER-6 (6x) HALL OF FAME ====================
    if (activeSubTab === "STREAKS") {
      const targetCC = activeCountry === "USER" ? userCode : activeCountry;
      const allPlayers = targetCC === "ALL"
        ? Object.values(state.playersByCountry || {}).flat()
        : ((state.playersByCountry && state.playersByCountry[targetCC]) || []);

      const filterBar = '<div class="form-grid">'
        + '<div class="field"><label>Format</label><select id="msFmtSel">'
        + '<option value="ALL"' + (activeFmt === "ALL" ? " selected" : "") + '>All Formats Combined</option>'
        + '<option value="TEST"' + (activeFmt === "TEST" ? " selected" : "") + '>TEST</option>'
        + '<option value="ODI"' + (activeFmt === "ODI" ? " selected" : "") + '>ODI</option>'
        + '<option value="T20I"' + (activeFmt === "T20I" ? " selected" : "") + '>T20I</option>'
        + '</select></div>'
        + '<div class="field"><label>Team Scope</label><select id="msCountrySel">'
        + '<option value="USER"' + (activeCountry === "USER" ? " selected" : "") + '>' + userCountry.name + ' Only</option>'
        + '<option value="ALL"' + (activeCountry === "ALL" ? " selected" : "") + '>All 50 Countries</option>'
        + (state.countries || []).map((c) => '<option value="' + c.code + '"' + (activeCountry === c.code ? " selected" : "") + '>' + c.name + ' (' + c.code + ')</option>').join("")
        + '</select></div></div>';

      const cats = [
        ["WICKETS", "Wickets (3W / 6W)", "htWickets", "s6Wickets"],
        ["SIXES", "Sixes (3×6s / 6×6s)", "htSixes", "s6Sixes"],
        ["FOURS", "Fours (3×4s / 6×4s)", "htFours", "s6Fours"],
        ["MAIDENS", "Maidens (3×Mdn / 6×Mdn)", "htMaidens", "s6Maidens"],
        ["FIFTIES", "50+ Innings (3×50 / 6×50)", "htFifties", "s6Fifties"],
        ["HUNDREDS", "100+ Innings (3×100 / 6×100)", "htHundreds", "s6Hundreds"]
      ];

      const totals = cats.map(([k, lbl, htF, s6F]) => {
        const htSum = allPlayers.reduce((s, p) => s + sumCareerField(p, activeFmt, htF), 0);
        const s6Sum = allPlayers.reduce((s, p) => s + sumCareerField(p, activeFmt, s6F), 0);
        return '<div class="kpi-box"><div class="k-label">' + lbl + '</div><div class="k-val gold">3×: ' + htSum + '</div><div class="k-sub" style="color:#e879f9;">6× Super-6: ' + s6Sum + '</div></div>';
      }).join("");

      const catPills = '<div class="pill-row" id="msStreakPills">'
        + '<button class="pill ' + (activeStreakCat === "ALL" ? "active" : "") + '" data-sc="ALL" type="button">All 12 Streaks</button>'
        + cats.map(([k, lbl]) => '<button class="pill ' + (activeStreakCat === k ? "active" : "") + '" data-sc="' + k + '" type="button">' + lbl + '</button>').join("")
        + '</div>';

      let rowsHtml = "";
      if (activeStreakCat === "ALL") {
        const scored = allPlayers.map((p) => {
          const htW = sumCareerField(p, activeFmt, "htWickets"), s6W = sumCareerField(p, activeFmt, "s6Wickets");
          const ht6 = sumCareerField(p, activeFmt, "htSixes"), s6_6 = sumCareerField(p, activeFmt, "s6Sixes");
          const ht4 = sumCareerField(p, activeFmt, "htFours"), s6_4 = sumCareerField(p, activeFmt, "s6Fours");
          const htM = sumCareerField(p, activeFmt, "htMaidens"), s6M = sumCareerField(p, activeFmt, "s6Maidens");
          const ht50 = sumCareerField(p, activeFmt, "htFifties"), s650 = sumCareerField(p, activeFmt, "s6Fifties");
          const ht100 = sumCareerField(p, activeFmt, "htHundreds"), s6100 = sumCareerField(p, activeFmt, "s6Hundreds");
          const tot = htW + ht6 + ht4 + htM + ht50 + ht100 + (s6W + s6_6 + s6_4 + s6M + s650 + s6100) * 3;
          return { p, tot, htW, s6W, ht6, s6_6, ht4, s6_4, htM, s6M, ht50, s650, ht100, s6100 };
        }).filter((x) => x.tot > 0 || x.p.countryCode === userCode).sort((a, b) => b.tot - a.tot).slice(0, 30);

        rowsHtml = '<div class="table-wrap"><table><thead><tr><th>Player</th><th>Wkt (3/6)</th><th>6s (3/6)</th><th>4s (3/6)</th><th>Mdn (3/6)</th><th>50s (3/6)</th><th>100s (3/6)</th></tr></thead><tbody>'
          + (scored.length ? scored.map((r) => '<tr class="' + (r.p.countryCode === userCode ? "host-row" : "") + '"><td>' + flagOf(r.p.countryCode) + ' <b>' + r.p.fullName + '</b></td>'
            + '<td><b class="gold">' + r.htW + '</b> / <b style="color:#e879f9;">' + r.s6W + '</b></td>'
            + '<td><b class="gold">' + r.ht6 + '</b> / <b style="color:#e879f9;">' + r.s6_6 + '</b></td>'
            + '<td><b class="gold">' + r.ht4 + '</b> / <b style="color:#e879f9;">' + r.s6_4 + '</b></td>'
            + '<td><b class="gold">' + r.htM + '</b> / <b style="color:#e879f9;">' + r.s6M + '</b></td>'
            + '<td><b class="gold">' + r.ht50 + '</b> / <b style="color:#e879f9;">' + r.s650 + '</b></td>'
            + '<td><b class="gold">' + r.ht100 + '</b> / <b style="color:#e879f9;">' + r.s6100 + '</b></td></tr>').join("") : '<tr><td colspan="7" class="muted">Play matches to record Hat-Tricks (3x) &amp; Super-6 (6x) streaks!</td></tr>')
          + '</tbody></table></div>';
      } else {
        const found = cats.find((c) => c[0] === activeStreakCat) || cats[0];
        const [, lbl, htF, s6F] = found;
        const ranked = allPlayers.map((p) => ({
          p, ht: sumCareerField(p, activeFmt, htF), s6: sumCareerField(p, activeFmt, s6F)
        })).filter((x) => x.ht > 0 || x.s6 > 0 || x.p.countryCode === userCode).sort((a, b) => (b.s6 * 3 + b.ht) - (a.s6 * 3 + a.ht)).slice(0, 25);

        rowsHtml = '<div class="table-wrap"><table><thead><tr><th>#</th><th>Player</th><th>Team</th><th>Hat-Tricks (3 in a Row)</th><th>Super-6 (6 in a Row)</th></tr></thead><tbody>'
          + ranked.map((r, i) => '<tr class="' + (r.p.countryCode === userCode ? "host-row" : "") + '"><td><b>#' + (i + 1) + '</b></td><td><b>' + r.p.fullName + '</b></td><td>' + flagOf(r.p.countryCode) + ' ' + r.p.countryCode + '</td><td class="gold"><b>' + r.ht + '</b></td><td style="color:#e879f9;"><b>' + r.s6 + '</b></td></tr>').join("")
          + '</tbody></table></div>';
      }

      const rawLog = Array.isArray(state.streakLog) ? state.streakLog : [];
      const filteredLog = rawLog.filter((e) => {
        const fmtOk = activeFmt === "ALL" || e.format === activeFmt;
        const ccOk = targetCC === "ALL" || !e.countryCode || e.countryCode === targetCC;
        const catOk = activeStreakCat === "ALL" || e.kind === activeStreakCat;
        return fmtOk && ccOk && catOk;
      });
      const hallOfFameHtml = '<div class="card"><div class="section-title"><span>Official Hat-Trick &amp; Super-6 Hall of Fame Log (' + filteredLog.length + ' Saved)</span>'
        + '<span class="gold" style="font-size:0.7rem;">Har Hat-Trick (3×) aur Super-6 (6×) yahan permanently save hota hai</span></div>'
        + '<div class="table-wrap"><table><thead><tr><th>Date</th><th>Fmt</th><th>Record</th><th>Player</th><th>Match &amp; Venue</th><th>Detail</th></tr></thead><tbody>'
        + (filteredLog.length
            ? filteredLog.slice(0, 60).map((e) => '<tr class="' + (e.countryCode === userCode ? "host-row" : "") + '">'
                + '<td class="muted">' + (e.date || "-") + '</td>'
                + '<td><span class="fmt-pill-tag ' + (e.format || "ODI") + '">' + (e.format || "ODI") + '</span></td>'
                + '<td><span class="bcs-st-chip ' + (e.tier === "SUPER6" ? "s6" : "ht") + '">' + (e.tier === "SUPER6" ? "SUPER-6 " : "HAT-TRICK ") + (e.kind || "") + '</span></td>'
                + '<td>' + flagOf(e.countryCode || userCode) + ' <b>' + (e.playerName || "-") + '</b></td>'
                + '<td class="muted">' + (e.match || "-") + (e.venue ? (' · ' + e.venue) : '') + '</td>'
                + '<td class="gold">' + (e.detail || "-") + (e.overs ? (' @ ' + e.overs + ' ov') : '') + '</td></tr>').join("")
            : '<tr><td colspan="6" class="muted" style="text-align:center;padding:12px;">Abhi koi Hat-Trick ya Super-6 record log nahi hua — lagatar 3 ya 6 Wickets, Sixes, Fours, Maidens, 50s ya 100s banate hi yahan save ho jayega!</td></tr>')
        + '</tbody></table></div></div>';

      bodyHtml = '<div class="card"><div class="section-title"><span>Hat-Tricks (Lagatar 3) &amp; Super-6 (Lagatar 6) Record Board</span><span class="muted" style="font-size:0.7rem;">Wickets · 6s · 4s · Maidens · 50s · 100s</span></div>'
        + filterBar
        + '<div class="kpi-grid">' + totals + '</div>'
        + catPills + rowsHtml + '</div>'
        + hallOfFameHtml;
    }

    container.innerHTML = topPills + bodyHtml;

    container.querySelectorAll("#msMainPills .pill").forEach((b) => {
      b.onclick = () => { activeSubTab = b.dataset.sub; rerender(); };
    });
    container.querySelectorAll("#achFilterPills .pill").forEach((b) => {
      b.onclick = () => { achFilter = b.dataset.af; rerender(); };
    });
    container.querySelectorAll("#msClubPills .pill").forEach((b) => {
      b.onclick = () => { activeClubKey = b.dataset.ck; rerender(); };
    });
    container.querySelectorAll("#msStreakPills .pill").forEach((b) => {
      b.onclick = () => { activeStreakCat = b.dataset.sc; rerender(); };
    });
    const fSel = document.getElementById("msFmtSel");
    if (fSel) fSel.onchange = (e) => { activeFmt = e.target.value; rerender(); };
    const cSel = document.getElementById("msCountrySel");
    if (cSel) cSel.onchange = (e) => { activeCountry = e.target.value; rerender(); };
    const cmpSel = document.getElementById("msCompSel");
    if (cmpSel) cmpSel.onchange = (e) => { activeComp = e.target.value; rerender(); };
    const vSel = document.getElementById("msVenueSel");
    if (vSel) vSel.onchange = (e) => { activeVenue = e.target.value; rerender(); };
  }

  window.AbristanHQ.Milestones = {
    computeTeamWinsMap,
    evaluateAchievements,
    render
  };
})();
