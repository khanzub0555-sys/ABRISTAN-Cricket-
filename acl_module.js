// File: acl_module.js (v1.01.25 — 6-Team ACL T10, Manual ABRISTAN Distribution, Strict 10 Overseas Limit & Pool-by-Pool Auction!)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  const HQ = window.AbristanHQ;
  const ACL_VER = "1.01.25";
  const MAX_OVERSEAS = 10;
  const MAX_SQUAD = 16;

  const POOL_META = [
    { order: 1, short: "P1 Bat",  label: "Pool 1: Batting" },
    { order: 2, short: "P2 WK",   label: "Pool 2: Wicket-Keeper" },
    { order: 3, short: "P3 AR",   label: "Pool 3: All-Rounder" },
    { order: 4, short: "P4 Spin", label: "Pool 4: Spin Bowlers" },
    { order: 5, short: "P5 Fast", label: "Pool 5: Fast Bowlers" },
    { order: 6, short: "P6 ABR",  label: "Pool 6: Abristan Uncapped & Academy" }
  ];

  function makeSixTeamACL(teams, stadiums) {
    const cleanTeams = (teams || HQ.DEFAULT_ACL_TEAMS).slice(0, 6).map((t) => ({
      id: t.id, name: t.name, region: t.region || "Samayun", city: t.city || t.name,
      homeVenueId: t.homeVenueId || (stadiums && stadiums[0] ? stadiums[0].id : "ST_SAM_01"),
      budget: 100, rating: t.rating || 83, squad: []
    }));

    const abrVenues = (stadiums || []).filter((s) => s.countryCode === "ABR");
    const fallbackV = abrVenues[0] ? abrVenues[0].id : "ST_SAM_01";

    const schedule = [];
    for (let i = 0; i < cleanTeams.length; i++) {
      for (let j = 0; j < cleanTeams.length; j++) {
        if (i === j) continue;
        const home = cleanTeams[i];
        const away = cleanTeams[j];
        schedule.push({
          id: "M" + (schedule.length + 1),
          leg: i < j ? "Home Leg" : "Away Leg",
          homeId: home.id, awayId: away.id,
          a: home.id, b: away.id,
          venueId: home.homeVenueId || fallbackV,
          played: false, result: "", winnerId: null
        });
      }
    }
    const mixed = [];
    const half = schedule.length / 2;
    for (let k = 0; k < half; k++) {
      mixed.push(schedule[k]);
      mixed.push(schedule[half + k]);
    }
    mixed.forEach((m, idx) => { m.id = "M" + (idx + 1); });

    const table = cleanTeams.map((t) => ({
      id: t.id, name: t.name, region: t.region, city: t.city,
      p: 0, w: 0, l: 0, pts: 0, rf: 0, ra: 0, of: 0, oa: 0, nrr: 0
    }));

    return {
      version: ACL_VER,
      userTeamId: "ACL1",
      teams: cleanTeams,
      table,
      schedule: mixed,
      playoffs: { sf1: null, sf2: null, final: null },
      stage: "LEAGUE",
      auctionPool: [],
      auctionIdx: 0,
      currentBid: 2,
      highestBidderId: null,
      bidLog: [],
      hammerStage: 0,
      userPassedLot: false,
      auctionDone: false,
      records: { champions: [], topScorers: {}, topWicketTakers: {}, highestTeamScore: "0/0" }
    };
  }

  function classifyAuctionPool(p) {
    const r = (p.role || "").toLowerCase();
    const bs = (p.bowlingStyle || "").toLowerCase();
    const isAbr = p.countryCode === "ABR";
    if (isAbr && (p._fromAcademy || (!p.inXI && Math.max(p.batSkill || 0, p.bowlSkill || 0) < 85))) {
      return { order: 6, label: "Pool 6: Abristan Uncapped & Academy" };
    }
    if (r.includes("keep") || r.includes("wk")) return { order: 2, label: "Pool 2: Wicket-Keeper" };
    if (r.includes("all")) return { order: 3, label: "Pool 3: All-Rounder" };
    if (r.includes("spin") || bs.includes("spin") || bs.includes("break") || bs.includes("orthodox")) return { order: 4, label: "Pool 4: Spin Bowlers" };
    if (r.includes("fast") || r.includes("bowl") || bs.includes("fast") || bs.includes("medium")) return { order: 5, label: "Pool 5: Fast Bowlers" };
    return { order: 1, label: "Pool 1: Batting" };
  }

  function countOverseas(team) {
    return (team && Array.isArray(team.squad))
      ? team.squad.filter((p) => p.countryCode && p.countryCode !== "ABR").length
      : 0;
  }

  function buildPool(playersByCountry, excludeIds, academyPool) {
    const skip = new Set(excludeIds || []);
    const seen = new Set();
    const buckets = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };

    const addCandidate = (p, isAcademy) => {
      if (!p || !p.id || skip.has(p.id) || seen.has(p.id)) return;
      seen.add(p.id);
      const copy = isAcademy ? { ...p, _fromAcademy: true, countryCode: "ABR" } : p;
      const star = Math.max(copy.batSkill || 65, copy.bowlSkill || 40);
      const base = isAcademy ? 1 : (star >= 88 ? 5 : star >= 82 ? 3 : 2);
      const cat = classifyAuctionPool(copy);
      buckets[cat.order].push({
        id: copy.id,
        name: copy.fullName || copy.name,
        countryCode: copy.countryCode || "ABR",
        role: copy.role || "Batsman",
        battingHand: copy.battingHand || "RHB",
        bowlingStyle: copy.bowlingStyle || "None (Non-Bowler)",
        batSkill: copy.batSkill || 65,
        bowlSkill: copy.bowlSkill || 35,
        poolOrder: cat.order,
        poolLabel: cat.label,
        basePrice: base,
        soldTo: null,
        soldPrice: 0
      });
    };

    Object.entries(playersByCountry || {}).forEach(([cc, list]) => {
      const cap = cc === "ABR" ? 40 : 10;
      (list || []).slice(0, cap).forEach((p) => addCandidate(p, false));
    });
    (academyPool || []).forEach((p) => addCandidate(p, true));

    const limits = { 1: 18, 2: 8, 3: 14, 4: 12, 5: 14, 6: 18 };
    const orderedPool = [];
    [1, 2, 3, 4, 5, 6].forEach((k) => {
      const shuffled = buckets[k].sort(() => Math.random() - 0.5).slice(0, limits[k]);
      orderedPool.push(...shuffled);
    });
    return orderedPool;
  }

  function ensureSixTeamACL(state) {
    if (!state.acl || !Array.isArray(state.acl.teams) || state.acl.teams.length !== 6) {
      const oldRecords = (state.acl && state.acl.records) ? state.acl.records : null;
      state.acl = makeSixTeamACL(HQ.DEFAULT_ACL_TEAMS, state.stadiums);
      state.acl.auctionPool = buildPool(state.playersByCountry, [], state.academyPool);
      if (oldRecords) state.acl.records = oldRecords;
    } else if (state.acl.version !== ACL_VER) {
      // Non-destructive upgrade: preserve existing teams, squads, schedule & records, upgrade auctionPool to Pool-by-Pool if missing poolOrder
      state.acl.version = ACL_VER;
      if (!Array.isArray(state.acl.auctionPool) || !state.acl.auctionPool.length) {
        const assigned = state.acl.teams.flatMap((t) => (t.squad || []).map((p) => p.id));
        state.acl.auctionPool = buildPool(state.playersByCountry, assigned, state.academyPool);
        state.acl.auctionIdx = 0;
        resetLot(state.acl);
      } else if (state.acl.auctionPool.some((x) => !x.poolOrder || !x.poolLabel)) {
        state.acl.auctionPool.forEach((x) => {
          const cat = classifyAuctionPool(x);
          x.poolOrder = cat.order;
          x.poolLabel = cat.label;
        });
        const done = state.acl.auctionPool.slice(0, state.acl.auctionIdx);
        const rem = state.acl.auctionPool.slice(state.acl.auctionIdx).sort((a, b) => (a.poolOrder || 1) - (b.poolOrder || 1));
        state.acl.auctionPool = [...done, ...rem];
      }
    }
    if (!state.acl.bidLog) state.acl.bidLog = [];
    if (!state.acl.playoffs) state.acl.playoffs = { sf1: null, sf2: null, final: null };
  }

  function bidStep(curBid) {
    if (curBid < 10) return 1;
    if (curBid < 24) return 2;
    return 5;
  }

  function aiMaxValuation(team, player) {
    if (team.squad.length >= MAX_SQUAD) return 0;
    if (player.countryCode && player.countryCode !== "ABR" && countOverseas(team) >= MAX_OVERSEAS) return 0;
    const slotsLeft = Math.max(1, 11 - team.squad.length);
    const reserveNeeded = Math.max(0, (slotsLeft - 1) * 1.5);
    const maxSpend = Math.max(0, team.budget - reserveNeeded);
    const star = Math.max(player.batSkill || 65, player.bowlSkill || 35);
    const roleLower = (player.role || "").toLowerCase();
    const sameRoleCount = team.squad.filter((p) => (p.role || "").toLowerCase().includes(roleLower.slice(0, 4))).length;
    const needBonus = sameRoleCount === 0 ? 4 : sameRoleCount <= 2 ? 2 : -2;
    const ideal = (star >= 90 ? 18 : star >= 85 ? 13 : star >= 80 ? 9 : star >= 74 ? 6 : 3) + needBonus + Math.floor(Math.random() * 5);
    return Math.min(maxSpend, Math.max(player.basePrice, ideal));
  }

  function finalizeCurrentLot(acl) {
    const p = acl.auctionPool[acl.auctionIdx];
    if (!p) return null;
    if (acl.highestBidderId) {
      const winTeam = acl.teams.find((t) => t.id === acl.highestBidderId);
      const isOS = p.countryCode && p.countryCode !== "ABR";
      if (winTeam && winTeam.squad.length < MAX_SQUAD && (!isOS || countOverseas(winTeam) < MAX_OVERSEAS)) {
        p.soldTo = winTeam.id;
        p.soldPrice = acl.currentBid;
        winTeam.budget = Math.max(0, Number((winTeam.budget - acl.currentBid).toFixed(1)));
        winTeam.squad.push({
          id: p.id, name: p.name, countryCode: p.countryCode, role: p.role,
          battingHand: p.battingHand, bowlingStyle: p.bowlingStyle,
          batSkill: p.batSkill, bowlSkill: p.bowlSkill, price: acl.currentBid, manualAbr: false
        });
        acl.bidLog.unshift("SOLD! " + p.name + " -> " + winTeam.name + " (" + acl.currentBid + "M Dinar)");
        acl.auctionIdx++;
        resetLot(acl);
        return { status: "SOLD", team: winTeam.name, player: p.name, price: acl.currentBid };
      }
    }
    p.soldTo = "UNSOLD";
    acl.bidLog.unshift("UNSOLD: " + p.name + " (No takers)");
    acl.auctionIdx++;
    resetLot(acl);
    return { status: "UNSOLD", player: p.name };
  }

  function resetLot(acl) {
    const nextP = acl.auctionPool[acl.auctionIdx];
    acl.currentBid = nextP ? nextP.basePrice : 2;
    acl.highestBidderId = null;
    acl.hammerStage = 0;
    acl.userPassedLot = false;
    acl.auctionDone = !nextP;
    if (acl.bidLog.length > 24) acl.bidLog.length = 24;
  }

  function runAICounterBids(acl, allowUserTeamAuto) {
    const p = acl.auctionPool[acl.auctionIdx];
    if (!p) return false;
    const isOS = p.countryCode && p.countryCode !== "ABR";
    const nextBid = acl.highestBidderId ? (acl.currentBid + bidStep(acl.currentBid)) : p.basePrice;
    const rivals = acl.teams.filter((t) => {
      if (t.id === acl.highestBidderId) return false;
      if (!allowUserTeamAuto && t.id === acl.userTeamId) return false;
      if (t.budget < nextBid || t.squad.length >= MAX_SQUAD) return false;
      if (isOS && countOverseas(t) >= MAX_OVERSEAS) return false;
      return aiMaxValuation(t, p) >= nextBid;
    });
    if (rivals.length > 0) {
      const chosen = rivals[Math.floor(Math.random() * rivals.length)];
      acl.currentBid = nextBid;
      acl.highestBidderId = chosen.id;
      acl.hammerStage = 0;
      acl.bidLog.unshift(chosen.name + " bids " + nextBid + "M Dinar!");
      if (acl.bidLog.length > 24) acl.bidLog.length = 24;
      return true;
    }
    return false;
  }

  function syncTeamRename(acl, teamId, newName) {
    const clean = String(newName || "").trim();
    if (!clean) return false;
    const t = acl.teams.find((x) => x.id === teamId);
    if (t) t.name = clean;
    const row = acl.table.find((x) => x.id === teamId);
    if (row) row.name = clean;
    return true;
  }

  function buildACLMatchSquad(tm, state) {
    const base = (tm.squad || []).map((p) => ({
      id: p.id, fullName: p.name, role: p.role,
      battingHand: p.battingHand || "RHB",
      bowlingStyle: p.bowlingStyle || "None (Non-Bowler)",
      batSkill: p.batSkill || 72, bowlSkill: p.bowlSkill || 45, career: {}
    }));
    let i = base.length + 1;
    while (base.length < 11) {
      const isBowl = i > 6;
      base.push({
        id: tm.id + "_R" + i, fullName: tm.name.split(" ")[0] + " Star " + i,
        role: isBowl ? "Fast Bowler" : (i === 5 ? "Wicketkeeper" : "Batsman"),
        battingHand: "RHB",
        bowlingStyle: isBowl ? "Right Arm Fast Medium" : "None (Non-Bowler)",
        batSkill: isBowl ? 48 : Math.max(66, (tm.rating || 80) - 4),
        bowlSkill: isBowl ? Math.max(68, (tm.rating || 80) - 3) : 25,
        career: {}
      });
      i++;
    }
    return HQ.MatchEngine.sortBattingOrder(base).slice(0, 11);
  }

  function recordACLMatchResult(acl, matchObj, res, isPlayoff, roundKey, appState) {
    matchObj.played = true;
    matchObj.result = res.summary;
    matchObj.winnerId = res.winner ? res.winner.code : matchObj.a;

    if (!isPlayoff) {
      const rowA = acl.table.find((x) => x.id === matchObj.a);
      const rowB = acl.table.find((x) => x.id === matchObj.b);
      const iA = res.innings.find((i) => i.teamCode === matchObj.a) || res.innings[0];
      const iB = res.innings.find((i) => i.teamCode === matchObj.b) || res.innings[1];
      if (rowA && rowB && iA && iB) {
        rowA.p++; rowB.p++;
        rowA.rf += iA.runs; rowA.of += Math.max(1, iA.balls / 6); rowA.ra += iB.runs; rowA.oa += Math.max(1, iB.balls / 6);
        rowB.rf += iB.runs; rowB.of += Math.max(1, iB.balls / 6); rowB.ra += iA.runs; rowB.oa += Math.max(1, iA.balls / 6);
        if (matchObj.winnerId === matchObj.a) { rowA.w++; rowA.pts += 2; rowB.l++; }
        else { rowB.w++; rowB.pts += 2; rowA.l++; }
        rowA.nrr = Number(((rowA.rf / rowA.of) - (rowA.ra / rowA.oa)).toFixed(2));
        rowB.nrr = Number(((rowB.rf / rowB.of) - (rowB.ra / rowB.oa)).toFixed(2));
      }
    }

    res.innings.forEach((inn) => {
      const prevH = parseInt((acl.records.highestTeamScore || "0/0").split("/")[0], 10) || 0;
      if (inn.runs > prevH) acl.records.highestTeamScore = inn.runs + "/" + inn.wickets + " (" + inn.team + ")";
      inn.batters.forEach((b) => { if (b.runs > 0) acl.records.topScorers[b.name] = (acl.records.topScorers[b.name] || 0) + b.runs; });
      inn.bowlers.forEach((bw) => { if (bw.wickets > 0) acl.records.topWicketTakers[bw.name] = (acl.records.topWicketTakers[bw.name] || 0) + bw.wickets; });
      if (appState && Array.isArray(inn.streakEvents) && inn.streakEvents.length) {
        if (!Array.isArray(appState.streakLog)) appState.streakLog = [];
        const dt = new Date().toLocaleDateString();
        const venueTxt = res.stadium ? (res.stadium.name + ", " + res.stadium.city) : "ACL Venue";
        inn.streakEvents.forEach((ev) => {
          const eid = "ACL_" + matchObj.id + "_" + ev.kind + "_" + ev.tier + "_" + ev.playerName + "_" + ev.overs;
          if (!appState.streakLog.some((x) => x.id === eid)) {
            appState.streakLog.unshift({
              id: eid, date: dt, format: "T10",
              match: res.teamA.name + " vs " + res.teamB.name + " (ACL)",
              venue: venueTxt, playerName: ev.playerName, countryCode: "ABR",
              tier: ev.tier, kind: ev.kind, title: ev.title, detail: ev.detail, overs: ev.overs
            });
          }
        });
        if (appState.streakLog.length > 200) appState.streakLog.length = 200;
      }
    });

    if (!isPlayoff && acl.schedule.every((x) => x.played) && acl.stage === "LEAGUE") {
      const top4 = [...acl.table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
      acl.playoffs.sf1 = { id: "SF1", a: top4[0].id, b: top4[3].id, venueId: acl.teams[0].homeVenueId, played: false, result: "", winnerId: null };
      acl.playoffs.sf2 = { id: "SF2", a: top4[1].id, b: top4[2].id, venueId: acl.teams[1].homeVenueId, played: false, result: "", winnerId: null };
      acl.stage = "PLAYOFFS";
    } else if (isPlayoff && (roundKey === "sf1" || roundKey === "sf2") && acl.playoffs.sf1.played && acl.playoffs.sf2.played && !acl.playoffs.final) {
      acl.playoffs.final = { id: "FINAL", a: acl.playoffs.sf1.winnerId, b: acl.playoffs.sf2.winnerId, venueId: acl.teams[0].homeVenueId, played: false, result: "", winnerId: null };
      acl.stage = "FINAL";
    } else if (isPlayoff && roundKey === "final") {
      const champTeam = acl.teams.find((t) => t.id === matchObj.winnerId);
      if (champTeam) {
        acl.records.champions.unshift(champTeam.name + " (Season)");
        acl.stage = "COMPLETED";
      }
    }
  }

  function render({ state, saveState, showToast, launchACLLiveMatch, renderAll }) {
    ensureSixTeamACL(state);
    const acl = state.acl;
    const teamSel = document.getElementById("aclUserTeamSelect");
    if (teamSel) {
      teamSel.innerHTML = acl.teams.map((t) => '<option value="' + t.id + '"' + (t.id === acl.userTeamId ? " selected" : "") + '>' + t.name + ' (' + t.region + ')</option>').join("");
      teamSel.onchange = (e) => { acl.userTeamId = e.target.value; saveState(true); render({ state, saveState, showToast, launchACLLiveMatch, renderAll }); };
    }

    document.querySelectorAll("#aclSubPills .pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.sub === state.activeACLSubTab);
    });

    const container = document.getElementById("aclContentBox");
    if (!container) return;
    const userTeam = acl.teams.find((t) => t.id === acl.userTeamId) || acl.teams[0];
    const abrVenues = state.stadiums.filter((s) => s.countryCode === "ABR");
    const rerender = () => render({ state, saveState, showToast, launchACLLiveMatch, renderAll });

    // 1. LIVE COMPETITIVE POOL-BY-POOL AUCTION + PRE-AUCTION MANUAL ABRISTAN DISTRIBUTION
    if (state.activeACLSubTab === "AUCTION") {
      const curP = acl.auctionPool[acl.auctionIdx];
      const nextStep = curP ? (acl.highestBidderId ? (acl.currentBid + bidStep(acl.currentBid)) : curP.basePrice) : 0;
      const highTeam = acl.highestBidderId ? acl.teams.find((x) => x.id === acl.highestBidderId) : null;
      const hammerTxt = acl.hammerStage === 1 ? "GOING ONCE..." : acl.hammerStage === 2 ? "GOING TWICE..." : "LIVE BIDDING OPEN";
      const flagUrl = curP && HQ.Flags ? HQ.Flags.getFlagUrl(curP.countryCode) : "";

      const isCurOS = !!(curP && curP.countryCode && curP.countryCode !== "ABR");
      const userOS = countOverseas(userTeam);
      const osFull = isCurOS && userOS >= MAX_OVERSEAS;
      const sqFull = userTeam.squad.length >= MAX_SQUAD;
      const bidDisabled = !curP || userTeam.budget < nextStep || acl.highestBidderId === userTeam.id || osFull || sqFull;
      const bidBtnLabel = osFull
        ? ("Overseas Limit Full (" + MAX_OVERSEAS + "/" + MAX_OVERSEAS + ")")
        : sqFull
        ? ("Squad Full (" + MAX_SQUAD + "/" + MAX_SQUAD + ")")
        : ("Bid " + nextStep + "M (" + userTeam.name + ")");

      // Pool-by-Pool progress strip
      const curPoolOrd = curP ? (curP.poolOrder || 1) : 7;
      const poolStripHtml = '<div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:center;margin-bottom:8px;">'
        + POOL_META.map((pm) => {
            const totalInPool = acl.auctionPool.filter((x) => (x.poolOrder || 1) === pm.order).length;
            const remInPool = acl.auctionPool.slice(acl.auctionIdx).filter((x) => (x.poolOrder || 1) === pm.order).length;
            const cls = pm.order === curPoolOrd ? "active" : (pm.order < curPoolOrd ? "done" : "");
            return '<span class="ser-tba-pill" style="'
              + (cls === "active" ? "background:var(--gold);color:#09111d;border-color:var(--gold);" : cls === "done" ? "background:rgba(16,185,129,0.22);color:#6ee7b7;border-color:#10b981;" : "opacity:0.65;")
              + '">' + pm.short + ' (' + (totalInPool - remInPool) + '/' + totalInPool + ')</span>';
          }).join("")
        + '</div>';

      // Step 1: Manual ABRISTAN Distribution Card (Right at TOP so it's immediately visible & working!)
      const abrNational = (state.playersByCountry && state.playersByCountry["ABR"]) || [];
      const abrAcademy = (state.academyPool || []).filter((ap) => !abrNational.some((np) => np.id === ap.id));
      const abrAll = [...abrNational, ...abrAcademy];
      const assignedIds = new Set(acl.teams.flatMap((t) => (t.squad || []).map((p) => p.id)));
      const unassignedAbr = abrAll.filter((p) => !assignedIds.has(p.id));

      const distCardHtml = '<div class="card" style="padding:10px;margin-bottom:10px;border-color:rgba(234,179,8,0.45);">'
        + '<div class="section-title" style="margin-bottom:6px;">'
        + '<span>Step 1: Manual ABRISTAN Player Distribution (' + unassignedAbr.length + ' Unassigned)</span>'
        + '<div style="display:flex;gap:5px;flex-wrap:wrap;">'
        + '<button class="btn btn-gold btn-sm" id="btnAclAutoDistAbr" type="button"' + (unassignedAbr.length ? "" : " disabled") + '>Auto Equal Split (3/Team)</button>'
        + '<button class="btn btn-danger btn-sm" id="btnAclRestartAuction" type="button" title="Reset squads & start Pool 1 auction fresh">Fresh Auction</button>'
        + '</div></div>'
        + '<div class="muted" style="font-size:0.7rem;margin-bottom:8px;">Auction se pehle (ya beech me) ABRISTAN players ko 6 teams me manually assign/remove karein. Baaki uncapped &amp; Academy players <b>Pool 6</b> me aayenge. Overseas limit har team ke liye strict <b>10/10</b> hai.</div>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">'
        + '<select id="aclDistPlayerSel" style="flex:1;min-width:150px;background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:7px;padding:6px;font-size:0.72rem;">'
        + (unassignedAbr.length
            ? unassignedAbr.map((p) => '<option value="' + p.id + '">' + p.fullName + ' (' + p.role + ' · BAT ' + (p.batSkill || 70) + '/BWL ' + (p.bowlSkill || 30) + ')</option>').join("")
            : '<option value="">All ABRISTAN Players Assigned</option>')
        + '</select>'
        + '<select id="aclDistTeamSel" style="flex:1;min-width:140px;background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:7px;padding:6px;font-size:0.72rem;">'
        + acl.teams.map((t) => '<option value="' + t.id + '">' + t.name + ' (ABR: ' + t.squad.filter((x) => x.countryCode === "ABR").length + ' · Sq ' + t.squad.length + '/16)</option>').join("")
        + '</select>'
        + '<button class="btn btn-primary btn-sm" id="btnAclAssignOneAbr" type="button"' + (unassignedAbr.length ? "" : " disabled") + '>Assign ABR</button>'
        + '</div>'
        + '<div class="team-chips-wrap" style="margin-top:8px;">'
        + acl.teams.map((t) => {
            const abrInTeam = (t.squad || []).filter((x) => x.countryCode === "ABR");
            return '<div style="background:#071325;border:1px solid var(--border);border-radius:8px;padding:5px 8px;font-size:0.68rem;flex:1;min-width:150px;">'
              + '<b class="gold">' + t.name + '</b> <span class="muted">(ABR: ' + abrInTeam.length + ' · OS: ' + countOverseas(t) + '/10)</span>'
              + '<div style="margin-top:3px;display:flex;flex-wrap:wrap;gap:3px;">'
              + (abrInTeam.length
                  ? abrInTeam.map((p) => '<span class="team-chip abr" style="padding:1px 6px;font-size:0.64rem;">' + p.name + ' <button class="chip-x acl-unassign-abr" data-tid="' + t.id + '" data-pid="' + p.id + '" type="button" title="Remove & return to pool">×</button></span>').join("")
                  : '<span class="muted">No ABR assigned</span>')
              + '</div></div>';
          }).join("")
        + '</div></div>';

      const logHtml = (acl.bidLog || []).slice(0, 8).map((l) => '<div class="comm-line ' + (l.startsWith("SOLD") ? "milestone-hit" : l.startsWith("UNSOLD") ? "wicket" : "") + '">' + l + '</div>').join("");

      const stageHtml = curP
        ? '<div class="auction-stage">'
          + poolStripHtml
          + '<div class="auc-top-bar"><span class="blue"><b>' + (curP.poolLabel || "ACL POOL") + '</b> · LOT #' + (acl.auctionIdx + 1) + '/' + acl.auctionPool.length + '</span><span class="gold"><b>' + hammerTxt + '</b></span></div>'
          + '<div style="display:flex;align-items:center;justify-content:center;gap:10px;margin:8px 0;">'
          + '<img class="flag-circle" src="' + flagUrl + '" alt="" style="width:36px;height:36px;" />'
          + '<div style="text-align:left;"><h2 style="margin:0;color:#fff;font-size:1.15rem;">' + curP.name + (isCurOS ? ' <span class="fmt-pill-tag ODI" style="font-size:0.6rem;vertical-align:middle;">OVERSEAS</span>' : ' <span class="fmt-pill-tag T20I" style="font-size:0.6rem;vertical-align:middle;">ABRISTAN</span>') + '</h2>'
          + '<div class="muted" style="font-size:0.74rem;">' + curP.countryCode + ' · ' + curP.role + ' · BAT ' + curP.batSkill + ' / BWL ' + curP.bowlSkill + ' · Base <b>' + curP.basePrice + 'M</b></div></div></div>'
          + '<div class="auc-price-box">'
          + '<span class="muted" style="font-size:0.7rem;">CURRENT HIGHEST BID</span>'
          + '<div class="gold" style="font-size:1.35rem;font-weight:900;">' + acl.currentBid + 'M Dinar</div>'
          + '<div style="font-size:0.76rem;color:#6ee7b7;font-weight:800;">' + (highTeam ? (highTeam.name + (highTeam.id === acl.userTeamId ? " (YOU)" : " (AI)")) : "No Bids Yet — Opening") + '</div>'
          + '</div>'
          + '<div class="muted" style="margin-bottom:8px;font-size:0.75rem;">Your Team (<b>' + userTeam.name + '</b>) Purse: <b class="green">' + userTeam.budget + 'M</b> · Squad: <b>' + userTeam.squad.length + '/' + MAX_SQUAD + '</b> · Overseas: <b class="' + (userOS >= MAX_OVERSEAS ? "red" : "gold") + '">' + userOS + '/' + MAX_OVERSEAS + '</b></div>'
          + '<div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;">'
          + '<button class="btn btn-gold" id="btnAclBid" type="button"' + (bidDisabled ? " disabled" : "") + '>' + bidBtnLabel + '</button>'
          + '<button class="btn btn-primary btn-sm" id="btnAclAiBattle" type="button">AI Counter / Hammer</button>'
          + '<button class="btn btn-danger btn-sm" id="btnAclPass" type="button">Pass &amp; Settle Lot</button>'
          + '<button class="btn btn-sm" id="btnAclAutoPool" type="button">Auto-Finish Pool ' + curPoolOrd + '</button>'
          + '<button class="btn btn-sm" id="btnAclAutoAuction" type="button">Auto-Finish All</button>'
          + '</div>'
          + '<div class="commentary-box" style="max-height:110px;margin-top:9px;text-align:left;">' + (logHtml || '<div class="muted">Pool-by-Pool Auction live! Bid lagayein ya AI Counter dekhein.</div>') + '</div>'
          + '</div>'
        : '<div class="card" style="text-align:center;padding:16px;"><b class="gold">ACL T10 Pool-by-Pool Auction Complete!</b><br/><span class="muted" style="font-size:0.78rem;">Schedule tab me jakar Home &amp; Away 30 league matches aur Playoffs khelein.</span><br/><br/><button class="btn btn-gold btn-sm" id="btnAclResetSeason" type="button">New ACL Season &amp; Fresh Auction</button></div>';

      const teamsTableHtml = '<div class="table-wrap" style="margin-top:10px;"><table><thead><tr><th>Team</th><th>Region</th><th>Purse</th><th>Squad</th><th>ABR</th><th>OS (Max 10)</th><th>Rename</th></tr></thead><tbody>'
        + acl.teams.map((t) => {
            const os = countOverseas(t);
            const abrC = t.squad.length - os;
            return '<tr class="' + (t.id === acl.userTeamId ? "host-row" : "") + '"><td><b>' + t.name + '</b></td><td class="muted">' + t.region + '</td><td class="green"><b>' + t.budget + 'M</b></td><td>' + t.squad.length + '/' + MAX_SQUAD + '</td><td class="blue"><b>' + abrC + '</b></td><td class="' + (os >= MAX_OVERSEAS ? "red" : "gold") + '"><b>' + os + '/' + MAX_OVERSEAS + '</b></td><td><button class="btn btn-sm acl-ren-btn" data-tid="' + t.id + '" type="button">Rename</button></td></tr>';
          }).join("")
        + '</tbody></table></div>';

      container.innerHTML = distCardHtml + stageHtml + teamsTableHtml;

      const btnRestart = document.getElementById("btnAclRestartAuction");
      if (btnRestart) {
        btnRestart.onclick = () => {
          const keepNames = acl.teams.map((t) => ({ ...t }));
          const keepRec = acl.records;
          const keepUser = acl.userTeamId;
          state.acl = makeSixTeamACL(keepNames, state.stadiums);
          state.acl.userTeamId = keepUser;
          state.acl.auctionPool = buildPool(state.playersByCountry, [], state.academyPool);
          state.acl.records = keepRec;
          resetLot(state.acl);
          saveState(true); rerender();
          showToast("Fresh Pool-by-Pool ACL Auction reset! Pehle ABRISTAN players distribute kar sakte hain.");
        };
      }

      const btnAutoDist = document.getElementById("btnAclAutoDistAbr");
      if (btnAutoDist) {
        btnAutoDist.onclick = () => {
          const toSplit = unassignedAbr.slice(0, 18);
          toSplit.forEach((p, idx) => {
            const tm = acl.teams[idx % acl.teams.length];
            if (tm.squad.length < MAX_SQUAD) {
              tm.squad.push({
                id: p.id, name: p.fullName, countryCode: "ABR", role: p.role,
                battingHand: p.battingHand || "RHB", bowlingStyle: p.bowlingStyle || "None (Non-Bowler)",
                batSkill: p.batSkill || 75, bowlSkill: p.bowlSkill || 40, price: 0, manualAbr: true
              });
            }
          });
          const allAss = acl.teams.flatMap((t) => t.squad.map((p) => p.id));
          acl.auctionPool = buildPool(state.playersByCountry, allAss, state.academyPool);
          acl.auctionIdx = 0;
          resetLot(acl);
          saveState(true); rerender();
          showToast(toSplit.length + " ABRISTAN players equally distributed across 6 teams!");
        };
      }

      const btnOneAbr = document.getElementById("btnAclAssignOneAbr");
      if (btnOneAbr) {
        btnOneAbr.onclick = () => {
          const pid = document.getElementById("aclDistPlayerSel").value;
          const tid = document.getElementById("aclDistTeamSel").value;
          const p = abrAll.find((x) => x.id === pid);
          const tm = acl.teams.find((x) => x.id === tid);
          if (!p || !tm) return;
          if (tm.squad.length >= MAX_SQUAD) return showToast(tm.name + " squad full (" + MAX_SQUAD + "/" + MAX_SQUAD + ")!");
          tm.squad.push({
            id: p.id, name: p.fullName, countryCode: "ABR", role: p.role,
            battingHand: p.battingHand || "RHB", bowlingStyle: p.bowlingStyle || "None (Non-Bowler)",
            batSkill: p.batSkill || 75, bowlSkill: p.bowlSkill || 40, price: 0, manualAbr: true
          });
          const remIdx = acl.auctionPool.findIndex((x) => x.id === p.id);
          if (remIdx !== -1) {
            acl.auctionPool.splice(remIdx, 1);
            if (remIdx < acl.auctionIdx) acl.auctionIdx = Math.max(0, acl.auctionIdx - 1);
            else if (remIdx === acl.auctionIdx) resetLot(acl);
          }
          saveState(true); rerender();
          showToast(p.fullName + " assigned to " + tm.name + "!");
        };
      }

      container.querySelectorAll(".acl-unassign-abr").forEach((btn) => {
        btn.onclick = () => {
          const tm = acl.teams.find((x) => x.id === btn.dataset.tid);
          if (!tm) return;
          const pIdx = tm.squad.findIndex((x) => x.id === btn.dataset.pid);
          if (pIdx === -1) return;
          const removed = tm.squad.splice(pIdx, 1)[0];
          if (removed.price > 0) tm.budget = Number((tm.budget + removed.price).toFixed(1));
          saveState(true); rerender();
          showToast(removed.name + " removed from " + tm.name + " — wapas assign kar sakte hain!");
        };
      });

      if (curP) {
        document.getElementById("btnAclBid").onclick = () => {
          if (userTeam.squad.length >= MAX_SQUAD) return showToast("Squad full (" + MAX_SQUAD + "/" + MAX_SQUAD + ")!");
          if (userTeam.budget < nextStep) return showToast("Purse kam hai!");
          if (isCurOS && countOverseas(userTeam) >= MAX_OVERSEAS) return showToast("10 Overseas players limit full ho chuki hai!");
          acl.currentBid = nextStep;
          acl.highestBidderId = userTeam.id;
          acl.hammerStage = 0;
          acl.bidLog.unshift("YOU (" + userTeam.name + ") bid " + nextStep + "M Dinar!");
          const aiCountered = runAICounterBids(acl, false);
          if (aiCountered) showToast("Rival AI countered! Competition on!");
          saveState(true); rerender();
        };
        document.getElementById("btnAclAiBattle").onclick = () => {
          const countered = runAICounterBids(acl, false);
          if (!countered) {
            acl.hammerStage++;
            if (acl.hammerStage >= 3) {
              const out = finalizeCurrentLot(acl);
              if (out) showToast(out.status === "SOLD" ? (out.player + " SOLD to " + out.team + " for " + out.price + "M!") : (out.player + " UNSOLD"));
            } else {
              acl.bidLog.unshift(acl.hammerStage === 1 ? "Auctioneer: Going ONCE..." : "Auctioneer: Going TWICE...");
            }
          }
          saveState(true); rerender();
        };
        document.getElementById("btnAclPass").onclick = () => {
          acl.userPassedLot = true;
          let loops = 0;
          while (loops < 10 && runAICounterBids(acl, false)) { loops++; }
          const out = finalizeCurrentLot(acl);
          if (out) showToast(out.status === "SOLD" ? (out.player + " SOLD to " + out.team + " (" + out.price + "M)") : (out.player + " UNSOLD"));
          saveState(true); rerender();
        };
        document.getElementById("btnAclAutoPool").onclick = () => {
          const targetPool = curP.poolOrder || 1;
          let cnt = 0;
          while (acl.auctionIdx < acl.auctionPool.length && (acl.auctionPool[acl.auctionIdx].poolOrder || 1) === targetPool) {
            let loops = 0;
            while (loops < 10 && runAICounterBids(acl, true)) { loops++; }
            finalizeCurrentLot(acl);
            cnt++;
          }
          saveState(true); rerender();
          showToast("Pool " + targetPool + " finished (" + cnt + " players settled)!");
        };
        document.getElementById("btnAclAutoAuction").onclick = () => {
          while (acl.auctionIdx < acl.auctionPool.length) {
            let loops = 0;
            while (loops < 10 && runAICounterBids(acl, true)) { loops++; }
            finalizeCurrentLot(acl);
          }
          saveState(true); rerender();
          showToast("All 6 Pools Competitive AI Auction Complete!");
        };
      } else {
        document.getElementById("btnAclResetSeason").onclick = () => {
          const keepNames = acl.teams.map((t) => ({ ...t }));
          const keepRec = acl.records;
          state.acl = makeSixTeamACL(keepNames, state.stadiums);
          state.acl.auctionPool = buildPool(state.playersByCountry, [], state.academyPool);
          state.acl.records = keepRec;
          saveState(true); rerender();
          showToast("New 6-Team ACL T10 Season & Fresh Pool-by-Pool Auction started!");
        };
      }
      bindRenameButtons(container, acl, saveState, showToast, rerender);
      return;
    }

    // 2. HOME & AWAY SCHEDULE (30 LEAGUE MATCHES + PER-MATCH VENUE DROPDOWN + PLAY LIVE + PLAYOFFS!)
    if (state.activeACLSubTab === "SCHEDULE") {
      const rem = acl.schedule.filter((m) => !m.played);
      const teamName = (id) => acl.teams.find((x) => x.id === id)?.name || id;
      const venueOptionsHTML = (selId) => abrVenues.map((v) => '<option value="' + v.id + '"' + (v.id === selId ? " selected" : "") + '>' + v.name + ' (' + v.city + ')</option>').join("");

      const playoffRows = [];
      const addPO = (label, rk, m) => {
        if (!m) return;
        const involves = (m.a === acl.userTeamId || m.b === acl.userTeamId);
        playoffRows.push(
          '<div class="ser-fix-row ' + (m.played ? "done" : "next") + '">'
          + '<div style="min-width:0;flex:1;"><span class="gold" style="font-size:0.72rem;font-weight:800;">' + label + '</span> · <b>' + teamName(m.a) + ' vs ' + teamName(m.b) + '</b>'
          + (m.played ? ('<div class="green" style="font-size:0.7rem;">' + m.result + '</div>') : ('<div style="margin-top:4px;"><select class="acl-po-ven" data-rk="' + rk + '" style="width:100%;max-width:290px;background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:6px;padding:3px;font-size:0.68rem;">' + venueOptionsHTML(m.venueId) + '</select></div>'))
          + '</div>'
          + (!m.played ? '<div style="display:flex;gap:4px;">' + (involves ? '<button class="btn btn-gold btn-sm acl-po-live" data-rk="' + rk + '" type="button">Play Live</button>' : '') + '<button class="btn btn-sm acl-po-sim" data-rk="' + rk + '" type="button">Sim</button></div>' : '<span class="green" style="font-size:0.7rem;font-weight:800;">Done</span>')
          + '</div>'
        );
      };
      addPO("SEMI-FINAL 1", "sf1", acl.playoffs.sf1);
      addPO("SEMI-FINAL 2", "sf2", acl.playoffs.sf2);
      addPO("GRAND FINAL", "final", acl.playoffs.final);

      container.innerHTML = '<div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:10px;">'
        + '<button class="btn btn-gold btn-sm" id="btnAclNextMatch" type="button">Sim Next Match (' + rem.length + ' left)</button>'
        + '<button class="btn btn-primary btn-sm" id="btnAclSimAll" type="button">Sim All League Matches</button>'
        + '</div>'
        + (playoffRows.length ? ('<div class="card" style="padding:10px;margin-bottom:10px;"><div class="gold" style="font-weight:800;font-size:0.8rem;margin-bottom:6px;">ACL T10 PLAYOFFS</div><div class="ser-fix-list">' + playoffRows.join("") + '</div></div>') : "")
        + '<div class="muted" style="font-size:0.72rem;margin-bottom:6px;">Home &amp; Away Double Round-Robin: 6 Teams × 10 Matches = <b>30 League Matches</b> (Har match ka apna Venue dropdown)</div>'
        + '<div class="ser-fix-list">'
        + acl.schedule.map((m, idx) => {
            const involves = (m.a === acl.userTeamId || m.b === acl.userTeamId);
            return '<div class="ser-fix-row ' + (m.played ? "done" : (involves ? "next" : "")) + '">'
              + '<div style="min-width:0;flex:1;">'
              + '<span class="gold" style="font-size:0.7rem;font-weight:800;">' + m.id + ' · ' + m.leg + '</span> · <b>' + teamName(m.a) + ' (H) vs ' + teamName(m.b) + ' (A)</b>'
              + (m.played
                  ? ('<div class="green" style="font-size:0.69rem;">' + m.result + '</div>')
                  : ('<div style="margin-top:4px;"><select class="acl-ven-sel" data-idx="' + idx + '" style="width:100%;max-width:300px;background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:6px;padding:3px 5px;font-size:0.68rem;">' + venueOptionsHTML(m.venueId) + '</select></div>'))
              + '</div>'
              + (!m.played
                  ? '<div style="display:flex;gap:4px;flex-shrink:0;">'
                    + (involves ? '<button class="btn btn-gold btn-sm acl-play-live" data-idx="' + idx + '" type="button">Play Live</button>' : '')
                    + '<button class="btn btn-sm acl-sim-one" data-idx="' + idx + '" type="button">Sim</button>'
                    + '</div>'
                  : '<span class="green" style="font-size:0.68rem;font-weight:800;">Done</span>')
              + '</div>';
          }).join("")
        + '</div>';

      container.querySelectorAll(".acl-ven-sel").forEach((sel) => {
        sel.onchange = (e) => { acl.schedule[Number(sel.dataset.idx)].venueId = e.target.value; saveState(true); };
      });
      container.querySelectorAll(".acl-po-ven").forEach((sel) => {
        sel.onchange = (e) => { acl.playoffs[sel.dataset.rk].venueId = e.target.value; saveState(true); };
      });
      container.querySelectorAll(".acl-play-live").forEach((btn) => {
        btn.onclick = () => launchACLLiveMatch({ isPlayoff: false, matchIdx: Number(btn.dataset.idx) });
      });
      container.querySelectorAll(".acl-po-live").forEach((btn) => {
        btn.onclick = () => launchACLLiveMatch({ isPlayoff: true, roundKey: btn.dataset.rk });
      });
      const simOne = (m, isPO, rk) => {
        const tA = acl.teams.find((x) => x.id === m.a);
        const tB = acl.teams.find((x) => x.id === m.b);
        const st = state.stadiums.find((s) => s.id === m.venueId) || abrVenues[0] || state.stadiums[0];
        const res = HQ.MatchEngine.simulateMatch({
          format: "T10",
          teamA: { code: tA.id, name: tA.name }, teamB: { code: tB.id, name: tB.name },
          squadA: buildACLMatchSquad(tA, state), squadB: buildACLMatchSquad(tB, state), stadium: st,
          difficulty: state.matchDifficulty || "MEDIUM"
        });
        recordACLMatchResult(acl, m, res, isPO, rk, state);
        saveState(true); rerender();
        showToast(res.summary);
      };
      container.querySelectorAll(".acl-sim-one").forEach((btn) => {
        btn.onclick = () => simOne(acl.schedule[Number(btn.dataset.idx)], false, "");
      });
      container.querySelectorAll(".acl-po-sim").forEach((btn) => {
        btn.onclick = () => simOne(acl.playoffs[btn.dataset.rk], true, btn.dataset.rk);
      });
      document.getElementById("btnAclNextMatch").onclick = () => {
        const nx = acl.schedule.find((m) => !m.played);
        if (nx) simOne(nx, false, "");
        else showToast("Saare 30 league matches ho chuke! Playoffs khelein.");
      };
      document.getElementById("btnAclSimAll").onclick = () => {
        let cnt = 0;
        acl.schedule.forEach((m) => {
          if (m.played) return;
          const tA = acl.teams.find((x) => x.id === m.a);
          const tB = acl.teams.find((x) => x.id === m.b);
          const st = state.stadiums.find((s) => s.id === m.venueId) || abrVenues[0];
          const res = HQ.MatchEngine.simulateMatch({
            format: "T10",
            teamA: { code: tA.id, name: tA.name }, teamB: { code: tB.id, name: tB.name },
            squadA: buildACLMatchSquad(tA, state), squadB: buildACLMatchSquad(tB, state), stadium: st,
            difficulty: state.matchDifficulty || "MEDIUM"
          });
          recordACLMatchResult(acl, m, res, false, "", state);
          cnt++;
        });
        saveState(true); rerender();
        showToast(cnt + " ACL league matches simulated! Playoffs unlocked.");
      };
      return;
    }

    // 3. POINTS TABLE, SQUADS & TEAM RENAME
    if (state.activeACLSubTab === "TABLE") {
      const sorted = [...acl.table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
      container.innerHTML = '<div class="table-wrap"><table><thead><tr><th>#</th><th>Team</th><th>Region</th><th>P</th><th>W</th><th>L</th><th>Pts</th><th>NRR</th><th>Rename</th></tr></thead><tbody>'
        + sorted.map((t, i) => '<tr class="' + (i < 4 ? "qual-row" : "") + (t.id === acl.userTeamId ? " host-row" : "") + '"><td><b>#' + (i + 1) + '</b></td><td><b>' + t.name + '</b></td><td class="muted">' + t.region + '</td><td>' + t.p + '</td><td>' + t.w + '</td><td>' + t.l + '</td><td><b class="gold">' + t.pts + '</b></td><td>' + (t.nrr >= 0 ? "+" : "") + t.nrr.toFixed(2) + '</td><td><button class="btn btn-sm acl-ren-btn" data-tid="' + t.id + '" type="button">Edit</button></td></tr>').join("")
        + '</tbody></table></div>'
        + '<div class="section-title" style="margin-top:12px;"><span>6 Franchise Squads (ABR + Overseas Max 10)</span></div>'
        + '<div class="row-2">'
        + acl.teams.map((t) => '<div class="card" style="padding:9px;margin:0;"><b class="gold">' + t.name + '</b> <span class="muted" style="font-size:0.7rem;">(' + t.region + ' · Purse ' + t.budget + 'M · OS ' + countOverseas(t) + '/10)</span><div class="muted" style="font-size:0.7rem;margin-top:4px;line-height:1.45;">' + (t.squad.length ? t.squad.map((p) => p.name + " [" + p.countryCode + "] (" + p.price + "M)").join(" · ") : "No players bought yet") + '</div></div>').join("")
        + '</div>';
      bindRenameButtons(container, acl, saveState, showToast, rerender);
      return;
    }

    // 4. ACL RECORDS
    const topR = Object.entries(acl.records.topScorers || {}).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const topW = Object.entries(acl.records.topWicketTakers || {}).sort((a, b) => b[1] - a[1]).slice(0, 8);
    container.innerHTML = '<div class="kpi-grid">'
      + '<div class="kpi-box"><div class="k-label">Champions</div><div class="k-val gold" style="font-size:0.9rem;">' + (acl.records.champions.length ? acl.records.champions[0] : "None Yet") + '</div></div>'
      + '<div class="kpi-box"><div class="k-label">Highest T10 Score</div><div class="k-val">' + acl.records.highestTeamScore + '</div></div>'
      + '<div class="kpi-box"><div class="k-label">Teams</div><div class="k-val blue">6 Regional</div></div>'
      + '<div class="kpi-box"><div class="k-label">League Matches</div><div class="k-val green">30 (H&amp;A)</div></div>'
      + '</div>'
      + '<div class="row-2">'
      + '<div class="table-wrap"><div class="gold" style="font-size:0.78rem;font-weight:700;margin-bottom:4px;">Most ACL Runs</div><table><thead><tr><th>Player</th><th>Runs</th></tr></thead><tbody>' + (topR.length ? topR.map(([n, r]) => '<tr><td>' + n + '</td><td><b>' + r + '</b></td></tr>').join("") : '<tr><td colspan="2" class="muted">Play ACL matches</td></tr>') + '</tbody></table></div>'
      + '<div class="table-wrap"><div class="gold" style="font-size:0.78rem;font-weight:700;margin-bottom:4px;">Most ACL Wickets</div><table><thead><tr><th>Player</th><th>Wkts</th></tr></thead><tbody>' + (topW.length ? topW.map(([n, w]) => '<tr><td>' + n + '</td><td><b>' + w + '</b></td></tr>').join("") : '<tr><td colspan="2" class="muted">Play ACL matches</td></tr>') + '</tbody></table></div>'
      + '</div>';
  }

  function bindRenameButtons(container, acl, saveState, showToast, rerender) {
    container.querySelectorAll(".acl-ren-btn").forEach((btn) => {
      btn.onclick = () => {
        const tm = acl.teams.find((x) => x.id === btn.dataset.tid);
        if (!tm) return;
        const modal = document.getElementById("renameVenueModal");
        if (!modal) return;
        document.getElementById("renameVenueModalTitle").textContent = "Rename ACL Team (" + tm.region + ")";
        document.getElementById("renameVenueNameInput").value = tm.name;
        document.getElementById("renameVenueCityInput").value = tm.city || tm.region;
        modal.dataset.mode = "ACL_TEAM";
        modal.dataset.targetId = tm.id;
        modal.classList.add("open");
      };
    });
  }

  window.AbristanHQ.ACLModule = {
    makeSixTeamACL,
    buildPool,
    ensureSixTeamACL,
    syncTeamRename,
    buildACLMatchSquad,
    recordACLMatchResult,
    render
  };
})();
