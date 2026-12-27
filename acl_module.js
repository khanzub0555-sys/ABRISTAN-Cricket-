// File: acl_module.js (v1.01.29 — Full IPL Rules: 1000 Cr ZED Purse, Unlimited Overseas, 25-Player Squad, Retention + 2 RTM, Accelerated Unsold Round, Q1/Elim/Q2/Final Playoffs, Orange/Purple Cap/MVP & Uncapped Academy Pool!)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  const HQ = window.AbristanHQ;
  const ACL_VER = "1.01.29";
  const MAX_SQUAD = 25;
  const MIN_SQUAD = 18;
  const INITIAL_PURSE_CR = 1000; // 1000 Crore ZED (= ₹500 Crore INR)
  const ZED_TO_INR = 0.5;        // 100 ZED = 50 INR
  const MAX_RETENTIONS = 4;
  const RETENTION_SLABS = [40, 30, 20, 15]; // Cr ZED for 1st, 2nd, 3rd, 4th retained player
  const INITIAL_RTM_CARDS = 2;

  let cheersSoundOn = true;
  let cheerAudioCtx = null;
  let cheerBurstTimer = null;

  // Exact 6 teams in requested order (IDs kept synced with flags.js: SM, AB, KH, AN, ZN, PR)
  const CANONICAL_ACL_TEAMS = [
    { id: "ACL1", name: "Samayun",  region: "Samayun",   city: "Samayun City",     homeVenueId: "ST_SAM_01", budget: INITIAL_PURSE_CR, rating: 86 },
    { id: "ACL2", name: "Abriyah",  region: "Samayun",   city: "Abriyah",          homeVenueId: "ST_SAM_03", budget: INITIAL_PURSE_CR, rating: 84 },
    { id: "ACL4", name: "Kohistan", region: "Kohistan",  city: "Koh-E-Qaf",        homeVenueId: "ST_KOH_01", budget: INITIAL_PURSE_CR, rating: 82 },
    { id: "ACL5", name: "Al Noor",  region: "Al Nooriz", city: "Madinat-Ul-Fatah", homeVenueId: "ST_ALN_01", budget: INITIAL_PURSE_CR, rating: 85 },
    { id: "ACL6", name: "Zanooriz", region: "Zanooriz",  city: "Arabian City",     homeVenueId: "ST_ZAN_02", budget: INITIAL_PURSE_CR, rating: 81 },
    { id: "ACL3", name: "Paristan", region: "Paristan",  city: "Mohammaddan",      homeVenueId: "ST_PAR_02", budget: INITIAL_PURSE_CR, rating: 83 }
  ];

  const CANONICAL_ORDER = ["ACL1", "ACL2", "ACL4", "ACL5", "ACL6", "ACL3"];

  const POOL_META = [
    { order: 1, short: "P1 Bat",  label: "Pool 1: Batting" },
    { order: 2, short: "P2 WK",   label: "Pool 2: Wicket-Keeper" },
    { order: 3, short: "P3 AR",   label: "Pool 3: All-Rounder" },
    { order: 4, short: "P4 Spin", label: "Pool 4: Spin Bowlers" },
    { order: 5, short: "P5 Fast", label: "Pool 5: Fast Bowlers" },
    { order: 6, short: "P6 ABR",  label: "Pool 6: Abristan Uncapped & Academy" }
  ];

  function roundZed(val) {
    return Number((Number(val) || 0).toFixed(2));
  }

  function formatZed(cr, compact) {
    const v = roundZed(cr);
    if (v <= 0) return compact ? "0" : "0 ZED";
    if (v < 1) {
      const lakh = Number((v * 100).toFixed(1));
      return compact ? (lakh + "L") : (lakh + " Lakh ZED");
    }
    const str = Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2)));
    return compact ? (str + " Cr") : (str + " Cr ZED");
  }

  function formatInrFromZed(cr) {
    const inrCr = Number(((Number(cr) || 0) * ZED_TO_INR).toFixed(3));
    if (inrCr <= 0) return "₹0 INR";
    if (inrCr < 1) {
      const lakh = Number((inrCr * 100).toFixed(1));
      return "₹" + lakh + " Lakh INR";
    }
    const str = Number.isInteger(inrCr) ? String(inrCr) : String(Number(inrCr.toFixed(2)));
    return "₹" + str + " Cr INR";
  }

  // Base prices in ZED Crores for 1000 Cr ZED Purse: High = 5 Cr, Medium = 1 Cr, Lower = 50 Lakh (0.5 Cr)
  function getPlayerTierAndBase(star, isAcademy) {
    const s = Number(star) || 65;
    if (isAcademy || s < 80) {
      return { tier: "LOWER", tierLabel: "Lower · 50L ZED", basePrice: 0.5 };
    }
    if (s < 88) {
      return { tier: "MEDIUM", tierLabel: "Medium · 1 Cr ZED", basePrice: 1 };
    }
    return { tier: "HIGH", tierLabel: "High · 5 Cr ZED", basePrice: 5 };
  }

  function playSoldCheers(isMegaBuy) {
    if (!cheersSoundOn) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!cheerAudioCtx) cheerAudioCtx = new AC();
      if (cheerAudioCtx.state === "suspended") cheerAudioCtx.resume();
      const ctx = cheerAudioCtx;
      const now = ctx.currentTime;

      [0, 0.13].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(idx === 0 ? 190 : 155, now + offset);
        osc.frequency.exponentialRampToValueAtTime(55, now + offset + 0.09);
        g.gain.setValueAtTime(0.28, now + offset);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.10);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.11);
      });

      const notes = isMegaBuy ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i === notes.length - 1 ? "sine" : "triangle";
        const t0 = now + 0.18 + i * 0.075;
        osc.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.14, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.30);
      });

      const dur = isMegaBuy ? 2.0 : 1.5;
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        const clapPulse = (Math.sin(i / (ctx.sampleRate * 0.018)) > 0.7 ? 1.25 : 0.85);
        data[i] = (b0 + b1 + b2 + white * 0.14) * clapPulse;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(950, now + 0.15);
      filter.frequency.linearRampToValueAtTime(1450, now + 0.65);
      filter.frequency.linearRampToValueAtTime(800, now + dur);
      filter.Q.value = 0.85;

      const cGain = ctx.createGain();
      cGain.gain.setValueAtTime(0.001, now + 0.12);
      cGain.gain.linearRampToValueAtTime(isMegaBuy ? 0.24 : 0.18, now + 0.42);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.12);

      noise.connect(filter);
      filter.connect(cGain);
      cGain.connect(ctx.destination);
      noise.start(now + 0.12);
      noise.stop(now + dur + 0.15);
    } catch {}
  }

  function triggerVisualCheerBurst() {
    try {
      const existing = document.getElementById("aclCheerOverlayBurst");
      if (existing) existing.remove();
      const wrap = document.createElement("div");
      wrap.id = "aclCheerOverlayBurst";
      wrap.className = "acl-cheer-burst";
      const icons = ["🎉", "👏", "🏏", "🔥", "🎊", "🙌", "🏆", "⭐"];
      let html = "";
      for (let i = 0; i < 18; i++) {
        const left = 6 + Math.floor(Math.random() * 88);
        const delay = (Math.random() * 0.35).toFixed(2);
        const dur = (1.1 + Math.random() * 0.65).toFixed(2);
        const icon = icons[i % icons.length];
        html += '<span class="acl-cheer-particle" style="left:' + left + '%;animation-delay:' + delay + 's;animation-duration:' + dur + 's;">' + icon + '</span>';
      }
      wrap.innerHTML = html;
      document.body.appendChild(wrap);
      clearTimeout(cheerBurstTimer);
      cheerBurstTimer = setTimeout(() => {
        if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
      }, 2100);
    } catch {}
  }

  function normalizeTeamName(id, rawName) {
    const clean = String(rawName || "").trim();
    if (id === "ACL5" && (!clean || clean === "Al Nooriz")) return "Al Noor";
    if (id === "ACL5" && clean === "Al Nooriz Stars") return "Al Noor Stars";
    const def = CANONICAL_ACL_TEAMS.find((c) => c.id === id);
    return clean || (def ? def.name : id);
  }

  function orderTeamsCanonical(list) {
    return [...(list || [])].sort((a, b) => {
      const ia = CANONICAL_ORDER.indexOf(a.id);
      const ib = CANONICAL_ORDER.indexOf(b.id);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }

  function makeSixTeamACL(teams, stadiums) {
    const srcMap = new Map();
    (teams || []).forEach((t) => {
      if (t && t.id) srcMap.set(t.id, t);
    });

    const cleanTeams = CANONICAL_ACL_TEAMS.map((base) => {
      const src = srcMap.get(base.id);
      return {
        id: base.id,
        name: normalizeTeamName(base.id, src ? src.name : base.name),
        region: (src && src.region) || base.region,
        city: (src && src.city) || base.city,
        homeVenueId: (src && src.homeVenueId) || base.homeVenueId || (stadiums && stadiums[0] ? stadiums[0].id : "ST_SAM_01"),
        budget: INITIAL_PURSE_CR,
        rating: (src && src.rating) || base.rating,
        rtmLeft: INITIAL_RTM_CARDS,
        prevSquadIds: (src && Array.isArray(src.prevSquadIds)) ? [...src.prevSquadIds] : [],
        squad: []
      };
    });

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

    const fairPlay = {};
    cleanTeams.forEach((t) => { fairPlay[t.id] = { teamId: t.id, name: t.name, matches: 0, totalPts: 0 }; });

    return {
      version: ACL_VER,
      currency: "ZED",
      userTeamId: "ACL1",
      teams: cleanTeams,
      table,
      schedule: mixed,
      playoffs: { q1: null, elim: null, q2: null, final: null },
      stage: "LEAGUE",
      auctionPool: [],
      auctionIdx: 0,
      acceleratedRoundDone: false,
      currentBid: 5,
      highestBidderId: null,
      pendingRtmOffer: null,
      bidLog: [],
      hammerStage: 0,
      userPassedLot: false,
      auctionDone: false,
      lastSoldEvent: null,
      uiSquadViewTeam: "ALL",
      uiPoolFilter: "1",
      uiCountryFilter: "ALL",
      records: {
        champions: [],
        topScorers: {},
        topWicketTakers: {},
        playerStats: {},
        fairPlay,
        highestTeamScore: "0/0"
      }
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

  function getTop20OverseasCodes(playersByCountry, countries) {
    const cList = (Array.isArray(countries) && countries.length)
      ? countries
      : (Array.isArray(HQ.DEFAULT_COUNTRIES) ? HQ.DEFAULT_COUNTRIES : []);

    const ranked = cList
      .filter((c) => c && c.code && c.code !== "ABR" && playersByCountry && Array.isArray(playersByCountry[c.code]))
      .sort((a, b) => {
        const ra = a.ratings || {};
        const rb = b.ratings || {};
        return (rb.T20I || 0) - (ra.T20I || 0) || (rb.ODI || 0) - (ra.ODI || 0) || (rb.TEST || 0) - (ra.TEST || 0);
      })
      .map((c) => c.code);

    const out = ranked.slice(0, 20);
    if (out.length < 20 && playersByCountry) {
      Object.keys(playersByCountry).forEach((cc) => {
        if (cc !== "ABR" && out.length < 20 && !out.includes(cc)) out.push(cc);
      });
    }
    return out;
  }

  function buildPool(playersByCountry, excludeIds, academyPool, countries) {
    const skip = new Set(excludeIds || []);
    const seen = new Set();
    const buckets = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };

    const addCandidate = (p, isAcademy) => {
      if (!p || !p.id || skip.has(p.id) || seen.has(p.id)) return;
      seen.add(p.id);
      const copy = isAcademy ? { ...p, _fromAcademy: true, countryCode: "ABR" } : p;
      const star = Math.max(copy.batSkill || 65, copy.bowlSkill || 40);
      const tierInfo = getPlayerTierAndBase(star, isAcademy);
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
        age: copy.age || 24,
        isUncappedAcademy: !!isAcademy,
        poolOrder: cat.order,
        poolLabel: cat.label,
        perfTier: tierInfo.tier,
        perfLabel: tierInfo.tierLabel,
        basePrice: tierInfo.basePrice,
        soldTo: null,
        soldPrice: 0
      });
    };

    const top20Codes = getTop20OverseasCodes(playersByCountry, countries);
    top20Codes.forEach((cc) => {
      const list = (playersByCountry && playersByCountry[cc]) || [];
      list.slice(0, 15).forEach((p) => addCandidate(p, false));
    });

    const abrList = (playersByCountry && playersByCountry["ABR"]) || [];
    abrList.forEach((p) => addCandidate(p, false));
    (academyPool || []).forEach((p) => addCandidate(p, true));

    const orderedPool = [];
    [1, 2, 3, 4, 5, 6].forEach((k) => {
      const sorted = buckets[k].sort((a, b) => {
        const sa = Math.max(a.batSkill || 0, a.bowlSkill || 0) + (Math.random() * 4);
        const sb = Math.max(b.batSkill || 0, b.bowlSkill || 0) + (Math.random() * 4);
        return sb - sa;
      });
      orderedPool.push(...sorted);
    });
    return orderedPool;
  }

  function ensureSixTeamACL(state) {
    if (!state.acl || !Array.isArray(state.acl.teams) || state.acl.teams.length !== 6) {
      const oldRecords = (state.acl && state.acl.records) ? state.acl.records : null;
      state.acl = makeSixTeamACL(HQ.DEFAULT_ACL_TEAMS, state.stadiums);
      state.acl.auctionPool = buildPool(state.playersByCountry, [], state.academyPool, state.countries);
      resetLot(state.acl);
      if (oldRecords) state.acl.records = { ...state.acl.records, ...oldRecords };
    } else if (state.acl.version !== ACL_VER) {
      const prevVer = state.acl.version || "";
      const wasOldCurrency = state.acl.currency !== "ZED";
      const was500Zed = !wasOldCurrency && prevVer === "1.01.28";
      state.acl.version = ACL_VER;
      state.acl.currency = "ZED";
      state.acl.teams.forEach((t) => {
        t.name = normalizeTeamName(t.id, t.name);
        if (typeof t.rtmLeft !== "number") t.rtmLeft = INITIAL_RTM_CARDS;
        if (!Array.isArray(t.prevSquadIds)) t.prevSquadIds = [];
        const hadPaidBuys = (t.squad || []).some((p) => (p.price || 0) > 0);
        if (!hadPaidBuys) {
          t.budget = INITIAL_PURSE_CR;
        } else if (was500Zed) {
          t.budget = Math.min(INITIAL_PURSE_CR, roundZed((Number(t.budget) || 0) * 2));
          (t.squad || []).forEach((p) => {
            if ((p.price || 0) > 0) p.price = roundZed(p.price * 2);
          });
        } else if (wasOldCurrency) {
          t.budget = Math.min(INITIAL_PURSE_CR, roundZed((Number(t.budget) || 0) * 10));
          (t.squad || []).forEach((p) => {
            if ((p.price || 0) > 0) p.price = roundZed(p.price * 10);
          });
        }
      });
      state.acl.teams = orderTeamsCanonical(state.acl.teams);
      if (Array.isArray(state.acl.table)) {
        state.acl.table.forEach((r) => { r.name = normalizeTeamName(r.id, r.name); });
      }
      const assigned = state.acl.teams.flatMap((t) => (t.squad || []).map((p) => p.id));
      const alreadyDone = (state.acl.auctionPool || []).slice(0, state.acl.auctionIdx || 0);
      const alreadyIds = [...assigned, ...alreadyDone.map((p) => p.id)];
      if (!Array.isArray(state.acl.auctionPool) || state.acl.auctionPool.length < 200) {
        const freshRem = buildPool(state.playersByCountry, alreadyIds, state.academyPool, state.countries);
        state.acl.auctionPool = [...alreadyDone, ...freshRem];
        if (!state.acl.auctionPool[state.acl.auctionIdx]) state.acl.auctionIdx = alreadyDone.length;
        resetLot(state.acl);
      } else if (wasOldCurrency || was500Zed) {
        state.acl.auctionPool.slice(state.acl.auctionIdx || 0).forEach((p) => {
          const star = Math.max(p.batSkill || 65, p.bowlSkill || 40);
          const isAca = (p.poolOrder === 6);
          const ti = getPlayerTierAndBase(star, isAca);
          p.perfTier = ti.tier;
          p.perfLabel = ti.tierLabel;
          p.basePrice = ti.basePrice;
        });
        resetLot(state.acl);
      }
    }
    if (!state.acl.bidLog) state.acl.bidLog = [];
    if (!state.acl.playoffs) state.acl.playoffs = { q1: null, elim: null, q2: null, final: null };
    if (state.acl.playoffs.q1 === undefined) state.acl.playoffs.q1 = null;
    if (state.acl.playoffs.elim === undefined) state.acl.playoffs.elim = null;
    if (state.acl.playoffs.q2 === undefined) state.acl.playoffs.q2 = null;
    if (state.acl.playoffs.final === undefined) state.acl.playoffs.final = null;
    if (!state.acl.records) state.acl.records = { champions: [], topScorers: {}, topWicketTakers: {}, playerStats: {}, fairPlay: {}, highestTeamScore: "0/0" };
    if (!state.acl.records.playerStats) state.acl.records.playerStats = {};
    if (!state.acl.records.fairPlay) {
      state.acl.records.fairPlay = {};
      state.acl.teams.forEach((t) => { state.acl.records.fairPlay[t.id] = { teamId: t.id, name: t.name, matches: 0, totalPts: 0 }; });
    }
    state.acl.teams.forEach((t) => {
      if (typeof t.rtmLeft !== "number") t.rtmLeft = INITIAL_RTM_CARDS;
      if (!Array.isArray(t.prevSquadIds)) t.prevSquadIds = [];
    });
    if (!state.acl.uiSquadViewTeam) state.acl.uiSquadViewTeam = "ALL";
    if (!state.acl.uiPoolFilter) state.acl.uiPoolFilter = "1";
    if (!state.acl.uiCountryFilter) state.acl.uiCountryFilter = "ALL";
  }

  function bidStep(curBid) {
    const b = Number(curBid) || 0;
    if (b < 1) return 0.25;   // +25 Lakh ZED
    if (b < 5) return 0.5;    // +50 Lakh ZED
    if (b < 20) return 1;     // +1 Cr ZED
    if (b < 50) return 2;     // +2 Cr ZED
    return 5;                 // +5 Cr ZED
  }

  function maxSafeBidForTeam(team) {
    const slotsLeft = Math.max(1, MAX_SQUAD - (team.squad ? team.squad.length : 0));
    const reserveNeeded = Math.max(0, (slotsLeft - 1) * 0.5); // 50 Lakh ZED reserved per remaining slot
    return Math.max(0, roundZed((Number(team.budget) || 0) - reserveNeeded));
  }

  // Unlimited Overseas! Smart paced valuation for 1000 Cr ZED x 25-Player Squads (max 85 Cr cap)
  function aiMaxValuation(team, player) {
    if (team.squad.length >= MAX_SQUAD) return 0;
    const slotsLeft = Math.max(1, MAX_SQUAD - team.squad.length);
    const maxSpend = maxSafeBidForTeam(team);
    if (maxSpend < player.basePrice) return 0;

    const star = Math.max(player.batSkill || 65, player.bowlSkill || 35);
    const roleLower = (player.role || "").toLowerCase();
    const sameRoleCount = team.squad.filter((p) => (p.role || "").toLowerCase().includes(roleLower.slice(0, 4))).length;
    const needBonus = sameRoleCount === 0 ? 6 : sameRoleCount <= 3 ? 2.5 : -4;

    let ideal;
    if (star >= 92) ideal = 44 + Math.floor(Math.random() * 27);      // 44–70 Cr ZED
    else if (star >= 88) ideal = 26 + Math.floor(Math.random() * 21); // 26–46 Cr ZED
    else if (star >= 84) ideal = 12 + Math.floor(Math.random() * 15); // 12–26 Cr ZED
    else if (star >= 80) ideal = 5 + Math.floor(Math.random() * 10);  // 5–14 Cr ZED
    else if (star >= 75) ideal = 1.5 + (Math.floor(Math.random() * 9) * 0.5); // 1.5–5.5 Cr ZED
    else ideal = 0.5 + (Math.floor(Math.random() * 6) * 0.5);         // 50L–3.5 Cr ZED

    const paceCap = Math.max(player.basePrice, roundZed((team.budget / slotsLeft) * 2.1));
    const hardCap = 85;
    return Math.min(maxSpend, hardCap, paceCap, Math.max(player.basePrice, roundZed(ideal + needBonus)));
  }

  function completeSaleToTeam(acl, p, winTeam, finalPrice, viaRtm, silentCheer) {
    p.soldTo = winTeam.id;
    p.soldPrice = finalPrice;
    winTeam.budget = Math.max(0, roundZed(winTeam.budget - finalPrice));
    winTeam.squad.push({
      id: p.id, name: p.name, countryCode: p.countryCode, role: p.role,
      battingHand: p.battingHand, bowlingStyle: p.bowlingStyle,
      batSkill: p.batSkill, bowlSkill: p.bowlSkill, age: p.age || 24,
      price: finalPrice, manualAbr: false, viaRtm: !!viaRtm
    });
    const rtmTag = viaRtm ? " [RTM STEAL!]" : "";
    acl.bidLog.unshift("SOLD!" + rtmTag + " 👏 " + p.name + " [" + p.countryCode + "] -> " + winTeam.name + " (" + formatZed(finalPrice) + " / " + formatInrFromZed(finalPrice) + ")");
    acl.lastSoldEvent = {
      player: p.name,
      countryCode: p.countryCode,
      role: p.role,
      teamId: winTeam.id,
      teamName: winTeam.name,
      price: finalPrice,
      viaRtm: !!viaRtm,
      isMega: finalPrice >= 35 || !!viaRtm,
      ts: Date.now()
    };
    if (!silentCheer) {
      playSoldCheers(finalPrice >= 35 || !!viaRtm);
      triggerVisualCheerBurst();
    }
    acl.pendingRtmOffer = null;
    acl.auctionIdx++;
    resetLot(acl);
    return { status: "SOLD", team: winTeam.name, player: p.name, price: finalPrice, viaRtm: !!viaRtm };
  }

  function finalizeCurrentLot(acl, silentCheer, allowRtmPrompt) {
    const p = acl.auctionPool[acl.auctionIdx];
    if (!p) return null;
    if (acl.highestBidderId) {
      const winTeam = acl.teams.find((t) => t.id === acl.highestBidderId);
      if (winTeam && winTeam.squad.length < MAX_SQUAD) {
        const finalPrice = roundZed(acl.currentBid);
        const userTeam = acl.teams.find((t) => t.id === acl.userTeamId);
        if (allowRtmPrompt && !silentCheer && userTeam && winTeam.id !== userTeam.id && (userTeam.rtmLeft || 0) > 0 && userTeam.squad.length < MAX_SQUAD && maxSafeBidForTeam(userTeam) >= finalPrice) {
          acl.pendingRtmOffer = {
            playerId: p.id,
            playerName: p.name,
            countryCode: p.countryCode,
            role: p.role,
            aiTeamId: winTeam.id,
            aiTeamName: winTeam.name,
            price: finalPrice
          };
          acl.bidLog.unshift("RTM OPTION! " + winTeam.name + " winning " + p.name + " at " + formatZed(finalPrice) + " — Use RTM Card?");
          return { status: "RTM_PROMPT", player: p.name, team: winTeam.name, price: finalPrice };
        }
        return completeSaleToTeam(acl, p, winTeam, finalPrice, false, silentCheer);
      }
    }
    p.soldTo = "UNSOLD";
    acl.pendingRtmOffer = null;
    acl.bidLog.unshift("UNSOLD: " + p.name + " [" + p.countryCode + "] (Accelerated Round eligible)");
    acl.auctionIdx++;
    resetLot(acl);
    return { status: "UNSOLD", player: p.name };
  }

  function resolveRtmDecision(acl, useRtm) {
    const offer = acl.pendingRtmOffer;
    const p = acl.auctionPool[acl.auctionIdx];
    if (!offer || !p) {
      acl.pendingRtmOffer = null;
      return null;
    }
    const userTeam = acl.teams.find((t) => t.id === acl.userTeamId);
    const aiTeam = acl.teams.find((t) => t.id === offer.aiTeamId);
    if (useRtm && userTeam && (userTeam.rtmLeft || 0) > 0 && userTeam.squad.length < MAX_SQUAD && maxSafeBidForTeam(userTeam) >= offer.price) {
      userTeam.rtmLeft = Math.max(0, (userTeam.rtmLeft || 0) - 1);
      return completeSaleToTeam(acl, p, userTeam, offer.price, true, false);
    }
    if (aiTeam) {
      return completeSaleToTeam(acl, p, aiTeam, offer.price, false, false);
    }
    acl.pendingRtmOffer = null;
    return null;
  }

  function startAcceleratedUnsoldRound(acl) {
    const unsold = (acl.auctionPool || []).filter((p) => p.soldTo === "UNSOLD");
    if (!unsold.length) return 0;
    const accelLots = unsold.map((p) => ({
      ...p,
      poolOrder: 7,
      poolLabel: "Accelerated Unsold Round",
      basePrice: Math.min(p.basePrice || 0.5, 0.5),
      soldTo: null,
      soldPrice: 0,
      isAccelerated: true
    }));
    acl.auctionIdx = acl.auctionPool.length;
    acl.auctionPool.push(...accelLots);
    acl.acceleratedRoundDone = true;
    acl.auctionDone = false;
    acl.bidLog.unshift("ACCELERATED UNSOLD ROUND STARTED! " + accelLots.length + " Unsold players back at 50L ZED!");
    resetLot(acl);
    return accelLots.length;
  }

  function resetLot(acl) {
    const nextP = acl.auctionPool[acl.auctionIdx];
    acl.currentBid = nextP ? roundZed(nextP.basePrice) : 0.5;
    acl.highestBidderId = null;
    acl.hammerStage = 0;
    acl.userPassedLot = false;
    acl.pendingRtmOffer = null;
    acl.auctionDone = !nextP;
    if (acl.bidLog.length > 24) acl.bidLog.length = 24;
  }

  function runAICounterBids(acl, allowUserTeamAuto) {
    const p = acl.auctionPool[acl.auctionIdx];
    if (!p) return false;
    const nextBid = roundZed(acl.highestBidderId ? (acl.currentBid + bidStep(acl.currentBid)) : p.basePrice);
    const rivals = acl.teams.filter((t) => {
      if (t.id === acl.highestBidderId) return false;
      if (!allowUserTeamAuto && t.id === acl.userTeamId) return false;
      if (t.budget < nextBid || t.squad.length >= MAX_SQUAD) return false;
      return aiMaxValuation(t, p) >= nextBid;
    });
    if (rivals.length > 0) {
      const chosen = rivals[Math.floor(Math.random() * rivals.length)];
      acl.currentBid = nextBid;
      acl.highestBidderId = chosen.id;
      acl.hammerStage = 0;
      acl.bidLog.unshift(chosen.name + " bids " + formatZed(nextBid) + "!");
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
    if (acl.records && acl.records.fairPlay && acl.records.fairPlay[teamId]) {
      acl.records.fairPlay[teamId].name = clean;
    }
    return true;
  }

  function buildACLFullSquad(tm, state) {
    const base = (tm.squad || []).map((p) => ({
      id: p.id, fullName: p.name, countryCode: p.countryCode || "ABR", role: p.role,
      battingHand: p.battingHand || "RHB",
      bowlingStyle: p.bowlingStyle || "None (Non-Bowler)",
      batSkill: p.batSkill || 72, bowlSkill: p.bowlSkill || 45, age: p.age || 24, career: {}
    }));
    let i = base.length + 1;
    while (base.length < 16) {
      const isBowl = i > 7;
      base.push({
        id: tm.id + "_R" + i, fullName: tm.name.split(" ")[0] + " Star " + i,
        countryCode: "ABR",
        role: isBowl ? "Fast Bowler" : (i === 5 ? "Wicketkeeper" : "Batsman"),
        battingHand: "RHB",
        bowlingStyle: isBowl ? "Right Arm Fast Medium" : "None (Non-Bowler)",
        batSkill: isBowl ? 48 : Math.max(66, (tm.rating || 80) - 4),
        bowlSkill: isBowl ? Math.max(68, (tm.rating || 80) - 3) : 25,
        age: 21, career: {}
      });
      i++;
    }
    return HQ.MatchEngine.sortBattingOrder(base);
  }

  function buildACLMatchSquad(tm, state) {
    return buildACLFullSquad(tm, state).slice(0, 11);
  }

  function getSeasonCapHolders(acl) {
    if (!acl || !acl.records) return { orange: null, purple: null, mvp: null };
    const ps = Object.values(acl.records.playerStats || {});
    const orange = [...ps].filter((x) => x.runs > 0).sort((a, b) => b.runs - a.runs || a.balls - b.balls)[0] || null;
    const purple = [...ps].filter((x) => x.wickets > 0).sort((a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded)[0] || null;
    const mvp = [...ps].filter((x) => x.mvpPts > 0).sort((a, b) => b.mvpPts - a.mvpPts)[0] || null;
    return { orange, purple, mvp };
  }

  function recordACLMatchResult(acl, matchObj, res, isPlayoff, roundKey, appState) {
    matchObj.played = true;
    matchObj.result = res.summary;
    matchObj.winnerId = res.winner ? res.winner.code : matchObj.a;

    if (!acl.records.playerStats) acl.records.playerStats = {};
    if (!acl.records.fairPlay) acl.records.fairPlay = {};
    const teamNameOf = (tid) => (acl.teams.find((x) => x.id === tid)?.name || tid);
    const findSquadMeta = (tid, pname) => {
      const tm = acl.teams.find((x) => x.id === tid);
      if (!tm) return null;
      return (tm.squad || []).find((x) => x.name === pname) || null;
    };

    [matchObj.a, matchObj.b].forEach((tid) => {
      if (!acl.records.fairPlay[tid]) acl.records.fairPlay[tid] = { teamId: tid, name: teamNameOf(tid), matches: 0, totalPts: 0 };
      const fp = acl.records.fairPlay[tid];
      fp.name = teamNameOf(tid);
      fp.matches += 1;
      fp.totalPts = Number((fp.totalPts + (8.8 + Math.random() * 1.2)).toFixed(1));
    });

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

    const getPS = (pname, tid) => {
      if (!acl.records.playerStats[pname]) {
        const meta = findSquadMeta(tid, pname);
        acl.records.playerStats[pname] = {
          name: pname,
          teamId: tid,
          teamName: teamNameOf(tid),
          countryCode: (meta && meta.countryCode) || "ABR",
          age: (meta && meta.age) || 23,
          runs: 0, balls: 0, fours: 0, sixes: 0,
          wickets: 0, bowlBalls: 0, runsConceded: 0,
          catches: 0, stumpings: 0, runOuts: 0, mvpPts: 0
        };
      }
      return acl.records.playerStats[pname];
    };

    res.innings.forEach((inn) => {
      const prevH = parseInt((acl.records.highestTeamScore || "0/0").split("/")[0], 10) || 0;
      if (inn.runs > prevH) acl.records.highestTeamScore = inn.runs + "/" + inn.wickets + " (" + inn.team + ")";
      (inn.batters || []).forEach((b) => {
        if (b.balls > 0 || b.runs > 0) {
          if (b.runs > 0) acl.records.topScorers[b.name] = (acl.records.topScorers[b.name] || 0) + b.runs;
          const ps = getPS(b.name, inn.teamCode);
          ps.runs += (b.runs || 0);
          ps.balls += (b.balls || 0);
          ps.fours += (b.fours || 0);
          ps.sixes += (b.sixes || 0);
          ps.mvpPts += (b.runs || 0) + (b.fours || 0) * 2 + (b.sixes || 0) * 4;
        }
      });
      (inn.bowlers || []).forEach((bw) => {
        if (bw.balls > 0 || bw.wickets > 0) {
          if (bw.wickets > 0) acl.records.topWicketTakers[bw.name] = (acl.records.topWicketTakers[bw.name] || 0) + bw.wickets;
          const ps = getPS(bw.name, inn.bowlTeamCode);
          ps.wickets += (bw.wickets || 0);
          ps.bowlBalls += (bw.balls || 0);
          ps.runsConceded += (bw.runs || 0);
          ps.mvpPts += (bw.wickets || 0) * 25;
        }
      });
      (inn.fieldersRoster || []).forEach((fr) => {
        const totF = (fr.catches || 0) + (fr.wkCatches || 0) + (fr.stumpings || 0) + (fr.runOuts || 0);
        if (totF > 0) {
          const ps = getPS(fr.name, inn.bowlTeamCode);
          ps.catches += (fr.catches || 0) + (fr.wkCatches || 0);
          ps.stumpings += (fr.stumpings || 0);
          ps.runOuts += (fr.runOuts || 0);
          ps.mvpPts += ((fr.catches || 0) + (fr.wkCatches || 0) + (fr.runOuts || 0)) * 8 + (fr.stumpings || 0) * 10;
        }
      });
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
      acl.playoffs.q1 = { id: "Q1", a: top4[0].id, b: top4[1].id, venueId: acl.teams[0].homeVenueId, played: false, result: "", winnerId: null };
      acl.playoffs.elim = { id: "ELIM", a: top4[2].id, b: top4[3].id, venueId: acl.teams[1].homeVenueId, played: false, result: "", winnerId: null };
      acl.stage = "PLAYOFFS";
    } else if (isPlayoff && (roundKey === "q1" || roundKey === "elim") && acl.playoffs.q1 && acl.playoffs.q1.played && acl.playoffs.elim && acl.playoffs.elim.played && !acl.playoffs.q2) {
      const q1Loser = acl.playoffs.q1.winnerId === acl.playoffs.q1.a ? acl.playoffs.q1.b : acl.playoffs.q1.a;
      const elimWinner = acl.playoffs.elim.winnerId;
      acl.playoffs.q2 = { id: "Q2", a: q1Loser, b: elimWinner, venueId: acl.teams[2].homeVenueId, played: false, result: "", winnerId: null };
      acl.stage = "PLAYOFFS";
    } else if (isPlayoff && roundKey === "q2" && acl.playoffs.q1 && acl.playoffs.q1.played && acl.playoffs.q2 && acl.playoffs.q2.played && !acl.playoffs.final) {
      acl.playoffs.final = { id: "FINAL", a: acl.playoffs.q1.winnerId, b: acl.playoffs.q2.winnerId, venueId: acl.teams[0].homeVenueId, played: false, result: "", winnerId: null };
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
    const getCountryName = (cc) => {
      const c = (state.countries || HQ.DEFAULT_COUNTRIES || []).find((x) => x.code === cc);
      return c ? c.name : cc;
    };
    const caps = getSeasonCapHolders(acl);

    if (state.activeACLSubTab === "AUCTION") {
      const curP = acl.auctionPool[acl.auctionIdx];
      const nextStep = curP ? roundZed(acl.highestBidderId ? (acl.currentBid + bidStep(acl.currentBid)) : curP.basePrice) : 0;
      const highTeam = acl.highestBidderId ? acl.teams.find((x) => x.id === acl.highestBidderId) : null;
      const hammerTxt = acl.hammerStage === 1 ? "GOING ONCE..." : acl.hammerStage === 2 ? "GOING TWICE..." : "LIVE BIDDING OPEN";
      const flagUrl = curP && HQ.Flags ? HQ.Flags.getFlagUrl(curP.countryCode) : "";

      const isCurOS = !!(curP && curP.countryCode && curP.countryCode !== "ABR");
      const sqFull = userTeam.squad.length >= MAX_SQUAD;
      const userMaxSafe = maxSafeBidForTeam(userTeam);
      const reserveBlocked = !!(curP && userTeam.budget >= nextStep && userMaxSafe < nextStep);
      const rtmPending = !!acl.pendingRtmOffer;
      const bidDisabled = rtmPending || !curP || userMaxSafe < nextStep || acl.highestBidderId === userTeam.id || sqFull;
      const bidBtnLabel = sqFull
        ? ("Squad Full (" + MAX_SQUAD + "/" + MAX_SQUAD + ")")
        : reserveBlocked
        ? ("Max Safe Bid: " + formatZed(userMaxSafe) + " (25-Slot Reserve)")
        : ("Bid " + formatZed(nextStep) + " (" + userTeam.name + ")");

      const zedBannerHtml = '<div class="acl-zed-bar">'
        + '<div><b class="gold">ACL T10 — IPL RULES · ZED CURRENCY</b> <span class="muted">· <b>100 ZED = ₹50 INR</b> · Purse: <b class="green">1000 Cr ZED</b> (₹500 Cr)</span>'
        + '<div class="muted" style="font-size:0.65rem;margin-top:2px;">Squad: <b>18–25 Players</b> · Overseas: <b class="green">UNLIMITED</b> · Base: <b class="gold">High 5 Cr</b> / <b class="blue">Med 1 Cr</b> / <b>Low 50L ZED</b> · Retain: <b>4</b> · RTM: <b>2</b></div></div>'
        + '<button class="btn btn-sm ' + (cheersSoundOn ? "btn-green" : "") + '" id="btnAclToggleCheers" type="button">' + (cheersSoundOn ? "🔊 Cheers: ON" : "🔇 Cheers: OFF") + '</button>'
        + '</div>';

      const ev = acl.lastSoldEvent;
      const soldCheerHtml = ev
        ? '<div class="acl-sold-cheer-card">'
          + '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">'
          + '<div style="display:flex;align-items:center;gap:8px;">'
          + '<span class="acl-sold-stamp">' + (ev.viaRtm ? "RTM SOLD! 🔥" : "SOLD! 🎉") + '</span>'
          + (HQ.Flags ? '<img class="flag-circle" src="' + HQ.Flags.getFlagUrl(ev.countryCode) + '" style="width:26px;height:26px;" alt="" />' : '')
          + '<div style="text-align:left;"><b style="color:#fff;font-size:0.86rem;">' + ev.player + '</b> <span class="muted" style="font-size:0.7rem;">(' + ev.countryCode + ' · ' + ev.role + ')</span>'
          + '<div style="font-size:0.74rem;color:#6ee7b7;font-weight:800;">→ ' + ev.teamName + ' · <span class="gold">' + formatZed(ev.price) + '</span> <span class="muted">(' + formatInrFromZed(ev.price) + ')</span></div></div>'
          + '</div>'
          + '<button class="btn-cheer" id="btnAclCheerAgain" type="button">👏 Cheer Crowd!</button>'
          + '</div>'
          + '<div class="acl-crowd-chant">👏🎉 STADIUM CHEERS! Welcome to ' + ev.teamName + ', ' + ev.player + '! 🔥🏏</div>'
          + '</div>'
        : '';

      const rtmOffer = acl.pendingRtmOffer;
      const rtmPromptHtml = rtmOffer
        ? '<div class="acl-rtm-card">'
          + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">'
          + '<div style="text-align:left;"><b class="gold" style="font-size:0.85rem;">⚡ RIGHT TO MATCH (RTM) CARD OPPORTUNITY!</b>'
          + '<div style="font-size:0.74rem;color:#fff;margin-top:2px;"><b>' + rtmOffer.aiTeamName + '</b> is winning <b>' + rtmOffer.playerName + '</b> (' + rtmOffer.countryCode + ') at <b class="gold">' + formatZed(rtmOffer.price) + '</b>!</div>'
          + '<div class="muted" style="font-size:0.68rem;">Aapke paas <b>' + (userTeam.rtmLeft || 0) + ' RTM Card(s)</b> bache hain. Match karke steal karein?</div></div>'
          + '<div style="display:flex;gap:6px;">'
          + '<button class="btn btn-gold btn-sm" id="btnAclUseRtm" type="button">⚡ Use RTM (' + formatZed(rtmOffer.price) + ')</button>'
          + '<button class="btn btn-danger btn-sm" id="btnAclSkipRtm" type="button">Skip RTM</button>'
          + '</div></div></div>'
        : '';

      const curPoolOrd = curP ? (curP.poolOrder || 1) : 7;
      const poolStripHtml = '<div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:center;margin-bottom:8px;">'
        + POOL_META.map((pm) => {
            const totalInPool = acl.auctionPool.filter((x) => (x.poolOrder || 1) === pm.order).length;
            const remInPool = acl.auctionPool.slice(acl.auctionIdx).filter((x) => (x.poolOrder || 1) === pm.order).length;
            const cls = pm.order === curPoolOrd ? "active" : (pm.order < curPoolOrd ? "done" : "");
            return '<span class="ser-tba-pill" style="'
              + (cls === "active" ? "background:var(--gold);color:#09111d;border-color:var(--gold);" : cls === "done" ? "background:rgba(16,185,129,0.22);color:#6ee7b7;border-color:#10b981;" : "opacity:0.7;")
              + '">' + pm.short + ' (' + (totalInPool - remInPool) + '/' + totalInPool + ')</span>';
          }).join("")
        + '</div>';

      const userRetained = (userTeam.squad || []).filter((p) => p.retained);
      const nextRetSlab = RETENTION_SLABS[userRetained.length] || 15;
      const retainablePool = acl.auctionPool.slice(acl.auctionIdx).filter((p) => !p.soldTo).slice(0, 60);

      const abrNational = (state.playersByCountry && state.playersByCountry["ABR"]) || [];
      const abrAcademy = (state.academyPool || []).filter((ap) => !abrNational.some((np) => np.id === ap.id));
      const abrAll = [...abrNational, ...abrAcademy];
      const assignedIds = new Set(acl.teams.flatMap((t) => (t.squad || []).map((p) => p.id)));
      const unassignedAbr = abrAll.filter((p) => !assignedIds.has(p.id));

      const retentionCardHtml = '<div class="card" style="padding:10px;margin-bottom:10px;border-color:rgba(56,189,248,0.45);">'
        + '<div class="section-title" style="margin-bottom:6px;">'
        + '<span>IPL Retention (Max 4 Players) &amp; 2 RTM Cards — ' + userTeam.name + '</span>'
        + '<div style="display:flex;gap:5px;flex-wrap:wrap;">'
        + '<span class="ser-tba-pill" style="background:rgba(16,185,129,0.2);color:#6ee7b7;border-color:#10b981;">Retained: ' + userRetained.length + '/' + MAX_RETENTIONS + '</span>'
        + '<span class="ser-tba-pill">RTM Cards: ' + (userTeam.rtmLeft || 0) + '/' + INITIAL_RTM_CARDS + '</span>'
        + '<button class="btn btn-danger btn-sm" id="btnAclRestartAuction" type="button" title="Reset squads & start 1000 Cr ZED auction fresh">Fresh Auction (1000 Cr)</button>'
        + '</div></div>'
        + '<div class="muted" style="font-size:0.69rem;margin-bottom:6px;">Slabs: <b>#1: 40 Cr</b> · <b>#2: 30 Cr</b> · <b>#3: 20 Cr</b> · <b>#4: 15 Cr ZED</b>. Overseas unlimited hain — kisi bhi country ya Uncapped Academy player ko retain/assign kar sakte hain!</div>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">'
        + '<select id="aclRetainPlayerSel" style="flex:1;min-width:170px;background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:7px;padding:6px;font-size:0.72rem;">'
        + (retainablePool.length
            ? retainablePool.map((p) => '<option value="' + p.id + '">' + p.name + ' [' + p.countryCode + '] (' + p.role + ' · ' + p.batSkill + '/' + p.bowlSkill + ')</option>').join("")
            : '<option value="">No players available to retain</option>')
        + '</select>'
        + '<button class="btn btn-gold btn-sm" id="btnAclRetainPlayer" type="button"' + (userRetained.length >= MAX_RETENTIONS || !retainablePool.length || userTeam.budget < nextRetSlab ? " disabled" : "") + '>Retain #' + (userRetained.length + 1) + ' (' + nextRetSlab + ' Cr ZED)</button>'
        + '</div>'
        + (userRetained.length
            ? '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px;">'
              + userRetained.map((p) => '<span class="team-chip abr" style="font-size:0.65rem;">★ ' + p.name + ' [' + p.countryCode + '] (' + formatZed(p.price, true) + ') <button class="chip-x acl-unassign-abr" data-tid="' + userTeam.id + '" data-pid="' + p.id + '" type="button" title="Release & refund">×</button></span>').join("")
              + '</div>'
            : '')
        + '<div style="border-top:1px solid rgba(255,255,255,0.08);margin-top:8px;padding-top:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;">'
        + '<span class="muted" style="font-size:0.69rem;"><b>Manual ABR / Uncapped Assign (' + unassignedAbr.length + '):</b></span>'
        + '<select id="aclDistPlayerSel" style="flex:1;min-width:130px;background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:7px;padding:5px;font-size:0.7rem;">'
        + (unassignedAbr.length
            ? unassignedAbr.map((p) => '<option value="' + p.id + '">' + p.fullName + (p.stage === "ACADEMY" || !p.promotedToNational && p.id.startsWith("ACA_") ? " [UNCAPPED]" : "") + ' (' + p.role + ')</option>').join("")
            : '<option value="">All ABR Assigned</option>')
        + '</select>'
        + '<select id="aclDistTeamSel" style="min-width:110px;background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:7px;padding:5px;font-size:0.7rem;">'
        + acl.teams.map((t) => '<option value="' + t.id + '">' + t.name + ' (' + t.squad.length + '/' + MAX_SQUAD + ')</option>').join("")
        + '</select>'
        + '<button class="btn btn-primary btn-sm" id="btnAclAssignOneAbr" type="button"' + (unassignedAbr.length ? "" : " disabled") + '>Assign</button>'
        + '<button class="btn btn-sm" id="btnAclAutoDistAbr" type="button"' + (unassignedAbr.length ? "" : " disabled") + '>Split 3/Team</button>'
        + '</div></div>';

      const logHtml = (acl.bidLog || []).slice(0, 8).map((l) => '<div class="comm-line ' + (l.startsWith("SOLD") ? "milestone-hit" : l.startsWith("UNSOLD") ? "wicket" : l.startsWith("RTM") ? "milestone-near" : "") + '">' + l + '</div>').join("");

      const tierPillCls = curP && curP.perfTier === "HIGH" ? "TEST" : (curP && curP.perfTier === "MEDIUM" ? "ODI" : "T20I");
      const tierTagTxt = curP ? (curP.isAccelerated ? "ACCELERATED" : curP.isUncappedAcademy ? "UNCAPPED · 50L" : curP.perfTier === "HIGH" ? "HIGH · 5 Cr" : curP.perfTier === "MEDIUM" ? "MED · 1 Cr" : "LOW · 50L") : "";

      const unsoldCount = (acl.auctionPool || []).filter((p) => p.soldTo === "UNSOLD").length;
      const anyOpenSlot = acl.teams.some((t) => t.squad.length < MAX_SQUAD);

      const stageHtml = curP
        ? '<div class="auction-stage">'
          + poolStripHtml
          + rtmPromptHtml
          + soldCheerHtml
          + '<div class="auc-top-bar"><span class="blue"><b>' + (curP.poolLabel || "ACL POOL") + '</b> · LOT #' + (acl.auctionIdx + 1) + '/' + acl.auctionPool.length + '</span><span class="gold"><b>' + hammerTxt + '</b></span></div>'
          + '<div style="display:flex;align-items:center;justify-content:center;gap:10px;margin:8px 0;">'
          + '<img class="flag-circle" src="' + flagUrl + '" alt="" style="width:38px;height:38px;" />'
          + '<div style="text-align:left;"><h2 style="margin:0;color:#fff;font-size:1.12rem;">' + curP.name
          + (isCurOS ? ' <span class="fmt-pill-tag ODI" style="font-size:0.58rem;vertical-align:middle;">OVERSEAS</span>' : ' <span class="fmt-pill-tag T20I" style="font-size:0.58rem;vertical-align:middle;">' + (curP.isUncappedAcademy ? "ACADEMY UNCAPPED" : "ABRISTAN") + '</span>')
          + ' <span class="fmt-pill-tag ' + tierPillCls + '" style="font-size:0.58rem;vertical-align:middle;">' + tierTagTxt + '</span></h2>'
          + '<div class="muted" style="font-size:0.73rem;">' + getCountryName(curP.countryCode) + ' (' + curP.countryCode + ') · ' + curP.role + ' · BAT ' + curP.batSkill + ' / BWL ' + curP.bowlSkill + ' · Base <b class="gold">' + formatZed(curP.basePrice) + '</b> (' + formatInrFromZed(curP.basePrice) + ')</div></div></div>'
          + '<div class="auc-price-box">'
          + '<span class="muted" style="font-size:0.68rem;">CURRENT HIGHEST BID</span>'
          + '<div class="gold" style="font-size:1.35rem;font-weight:900;">' + formatZed(acl.currentBid) + '</div>'
          + '<div class="muted" style="font-size:0.69rem;margin-bottom:2px;">≈ ' + formatInrFromZed(acl.currentBid) + '</div>'
          + '<div style="font-size:0.76rem;color:#6ee7b7;font-weight:800;">' + (highTeam ? (highTeam.name + (highTeam.id === acl.userTeamId ? " (YOU)" : " (AI)")) : "No Bids Yet — Opening") + '</div>'
          + '</div>'
          + '<div class="muted" style="margin-bottom:8px;font-size:0.74rem;">Your Team (<b>' + userTeam.name + '</b>) Purse: <b class="green">' + formatZed(userTeam.budget) + '</b> · Squad: <b>' + userTeam.squad.length + '/' + MAX_SQUAD + '</b> · Overseas: <b class="green">Unlimited</b> · RTM: <b class="gold">' + (userTeam.rtmLeft || 0) + '</b></div>'
          + '<div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;">'
          + '<button class="btn btn-gold" id="btnAclBid" type="button"' + (bidDisabled ? " disabled" : "") + '>' + bidBtnLabel + '</button>'
          + '<button class="btn btn-primary btn-sm" id="btnAclAiBattle" type="button"' + (rtmPending ? " disabled" : "") + '>AI Counter / Hammer</button>'
          + '<button class="btn btn-danger btn-sm" id="btnAclPass" type="button"' + (rtmPending ? " disabled" : "") + '>Pass &amp; Settle Lot</button>'
          + '<button class="btn btn-sm" id="btnAclAutoPool" type="button"' + (rtmPending ? " disabled" : "") + '>Auto-Finish Pool ' + curPoolOrd + '</button>'
          + '<button class="btn btn-sm" id="btnAclAutoAuction" type="button"' + (rtmPending ? " disabled" : "") + '>Auto-Finish All</button>'
          + '</div>'
          + '<div class="commentary-box" style="max-height:110px;margin-top:9px;text-align:left;">' + (logHtml || '<div class="muted">IPL-Style 1000 Cr ZED Auction live! Bid lagayein ya AI Counter dekhein.</div>') + '</div>'
          + '</div>'
        : '<div class="card" style="text-align:center;padding:16px;">' + soldCheerHtml
          + '<b class="gold">ACL T10 Mega Auction Complete!</b><br/>'
          + '<span class="muted" style="font-size:0.78rem;">Schedule tab me jakar 30 League Matches + IPL Playoffs (Q1, Eliminator, Q2, Final) khelein.</span><br/><br/>'
          + '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">'
          + (unsoldCount > 0 && anyOpenSlot ? '<button class="btn btn-primary btn-sm" id="btnAclAccelRound" type="button">⚡ Start Accelerated Unsold Round (' + unsoldCount + ' Players @ 50L)</button>' : '')
          + '<button class="btn btn-gold btn-sm" id="btnAclResetSeason" type="button">New ACL Season &amp; Fresh 1000 Cr ZED Auction</button>'
          + '</div></div>';

      const selSquadTeamId = acl.uiSquadViewTeam || "ALL";
      const teamsToShow = selSquadTeamId === "ALL" ? acl.teams : acl.teams.filter((t) => t.id === selSquadTeamId);
      const liveSquadsHtml = '<div class="card" style="padding:10px;margin-top:10px;border-color:rgba(16,185,129,0.4);">'
        + '<div class="section-title" style="margin-bottom:8px;">'
        + '<span>Live 6-Team ACL Squads (18–25 Players · Unlimited Overseas)</span>'
        + '<select id="aclLiveSquadFilter" style="background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:7px;padding:5px 8px;font-size:0.72rem;">'
        + '<option value="ALL"' + (selSquadTeamId === "ALL" ? " selected" : "") + '>All 6 Teams (Grid View)</option>'
        + acl.teams.map((t) => '<option value="' + t.id + '"' + (selSquadTeamId === t.id ? " selected" : "") + '>' + t.name + ' (' + t.squad.length + '/' + MAX_SQUAD + ' · ' + formatZed(t.budget, true) + ')</option>').join("")
        + '</select></div>'
        + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px;">'
        + teamsToShow.map((t) => {
            const os = countOverseas(t);
            const abrC = t.squad.length - os;
            const tFlag = HQ.Flags ? HQ.Flags.getFlagUrl(t.id) : "";
            return '<div style="background:#071325;border:1px solid ' + (t.id === acl.userTeamId ? "var(--gold)" : "var(--border)") + ';border-radius:9px;padding:8px;">'
              + '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;border-bottom:1px solid rgba(255,255,255,0.08);padding-bottom:5px;margin-bottom:6px;">'
              + '<div style="display:flex;align-items:center;gap:6px;">'
              + (tFlag ? '<img class="flag-circle" src="' + tFlag + '" style="width:22px;height:22px;" alt="" />' : '')
              + '<div><b class="gold" style="font-size:0.8rem;">' + t.name + '</b>' + (t.id === acl.userTeamId ? ' <span class="green" style="font-size:0.62rem;">(YOU)</span>' : '') + '</div></div>'
              + '<div style="text-align:right;font-size:0.65rem;"><b class="green">' + formatZed(t.budget, true) + ' ZED</b> · <b>' + t.squad.length + '/' + MAX_SQUAD + '</b><br/><span class="muted">ABR:' + abrC + ' · OS:' + os + ' · RTM:' + (t.rtmLeft || 0) + '</span></div>'
              + '</div>'
              + '<div style="max-height:190px;overflow-y:auto;display:flex;flex-direction:column;gap:3px;">'
              + (t.squad.length
                  ? t.squad.map((p, idx) => {
                      const pFlag = HQ.Flags ? HQ.Flags.getFlagUrl(p.countryCode) : "";
                      const badge = p.retained ? "★" : p.viaRtm ? "⚡" : "";
                      return '<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;font-size:0.68rem;background:rgba(255,255,255,0.03);padding:3px 6px;border-radius:5px;">'
                        + '<span style="display:flex;align-items:center;gap:4px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">'
                        + '<span class="muted">' + (idx + 1) + '.</span>'
                        + (pFlag ? '<img class="flag-circle" src="' + pFlag + '" style="width:14px;height:14px;" alt="" />' : '')
                        + '<b>' + badge + p.name + '</b> <span class="muted">(' + p.countryCode + ' · ' + p.role.split(" ")[0] + ')</span></span>'
                        + '<span class="gold" style="flex-shrink:0;font-weight:700;">' + (p.price ? formatZed(p.price, true) : 'ABR') + '</span>'
                        + '</div>';
                    }).join("")
                  : '<div class="muted" style="font-size:0.68rem;padding:4px 0;">Abhi koi player buy/retain nahi hua.</div>')
              + '</div></div>';
          }).join("")
        + '</div></div>';

      const poolFilter = acl.uiPoolFilter || "ALL";
      const countryFilter = acl.uiCountryFilter || "ALL";
      const poolCountries = Array.from(new Set(acl.auctionPool.map((p) => p.countryCode)));
      const filteredPool = acl.auctionPool.filter((p) => {
        if (poolFilter !== "ALL" && String(p.poolOrder || 1) !== String(poolFilter)) return false;
        if (countryFilter !== "ALL" && p.countryCode !== countryFilter) return false;
        return true;
      });
      const teamNameById = (tid) => {
        if (!tid) return "";
        if (tid === "UNSOLD") return "UNSOLD";
        const f = acl.teams.find((x) => x.id === tid);
        return f ? f.name : tid;
      };

      const poolExplorerHtml = '<div class="card" style="padding:10px;margin-top:10px;">'
        + '<div class="section-title" style="margin-bottom:6px;">'
        + '<span>Auction Pool List — Top 20 Teams × 15 Players (' + filteredPool.length + ' / ' + acl.auctionPool.length + ')</span>'
        + '<div style="display:flex;gap:5px;flex-wrap:wrap;">'
        + '<select id="aclPoolListFilter" style="background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:7px;padding:4px 7px;font-size:0.7rem;">'
        + '<option value="ALL"' + (poolFilter === "ALL" ? " selected" : "") + '>All Pools</option>'
        + POOL_META.map((pm) => '<option value="' + pm.order + '"' + (String(poolFilter) === String(pm.order) ? " selected" : "") + '>' + pm.label + '</option>').join("")
        + '<option value="7"' + (String(poolFilter) === "7" ? " selected" : "") + '>Accelerated Unsold Round</option>'
        + '</select>'
        + '<select id="aclCountryListFilter" style="background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:7px;padding:4px 7px;font-size:0.7rem;">'
        + '<option value="ALL"' + (countryFilter === "ALL" ? " selected" : "") + '>All Top 20 Countries + ABR</option>'
        + poolCountries.map((cc) => {
            const cnt = acl.auctionPool.filter((x) => x.countryCode === cc).length;
            return '<option value="' + cc + '"' + (countryFilter === cc ? " selected" : "") + '>' + getCountryName(cc) + ' (' + cc + ' · ' + cnt + ')</option>';
          }).join("")
        + '</select></div></div>'
        + '<div style="max-height:240px;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(225px,1fr));gap:5px;">'
        + filteredPool.map((p) => {
            const pFlag = HQ.Flags ? HQ.Flags.getFlagUrl(p.countryCode) : "";
            const isCurrent = curP && curP.id === p.id;
            const statusBadge = p.soldTo === "UNSOLD"
              ? '<span class="red" style="font-size:0.64rem;font-weight:700;">UNSOLD</span>'
              : p.soldTo
              ? '<span class="green" style="font-size:0.64rem;font-weight:700;">' + teamNameById(p.soldTo) + ' (' + formatZed(p.soldPrice, true) + ')</span>'
              : (isCurrent ? '<span class="gold" style="font-size:0.64rem;font-weight:800;">LIVE NOW</span>' : '<span class="muted" style="font-size:0.64rem;">Base ' + formatZed(p.basePrice, true) + '</span>');
            return '<div style="display:flex;justify-content:space-between;align-items:center;gap:5px;background:' + (isCurrent ? "rgba(234,179,8,0.14)" : "#071325") + ';border:1px solid ' + (isCurrent ? "var(--gold)" : "var(--border)") + ';border-radius:7px;padding:5px 7px;font-size:0.68rem;">'
              + '<span style="display:flex;align-items:center;gap:5px;min-width:0;">'
              + (pFlag ? '<img class="flag-circle" src="' + pFlag + '" style="width:16px;height:16px;" alt="" />' : '')
              + '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><b>' + p.name + '</b><br/><span class="muted" style="font-size:0.62rem;">' + p.countryCode + ' · ' + p.role + ' · ' + p.batSkill + '/' + p.bowlSkill + '</span></span></span>'
              + '<span style="flex-shrink:0;text-align:right;">' + statusBadge + '</span>'
              + '</div>';
          }).join("")
        + '</div></div>';

      const teamsTableHtml = '<div class="table-wrap" style="margin-top:10px;"><table><thead><tr><th>Team</th><th>Purse (ZED)</th><th>INR Value</th><th>Squad</th><th>ABR</th><th>OS (∞)</th><th>RTM</th><th>Rename</th></tr></thead><tbody>'
        + acl.teams.map((t) => {
            const os = countOverseas(t);
            const abrC = t.squad.length - os;
            return '<tr class="' + (t.id === acl.userTeamId ? "host-row" : "") + '"><td><b>' + t.name + '</b></td><td class="green"><b>' + formatZed(t.budget) + '</b></td><td class="muted">' + formatInrFromZed(t.budget) + '</td><td>' + t.squad.length + '/' + MAX_SQUAD + '</td><td class="blue"><b>' + abrC + '</b></td><td class="gold"><b>' + os + '</b></td><td>' + (t.rtmLeft || 0) + '</td><td><button class="btn btn-sm acl-ren-btn" data-tid="' + t.id + '" type="button">Rename</button></td></tr>';
          }).join("")
        + '</tbody></table></div>';

      container.innerHTML = zedBannerHtml + retentionCardHtml + stageHtml + liveSquadsHtml + poolExplorerHtml + teamsTableHtml;

      const btnToggleCheers = document.getElementById("btnAclToggleCheers");
      if (btnToggleCheers) {
        btnToggleCheers.onclick = () => {
          cheersSoundOn = !cheersSoundOn;
          if (cheersSoundOn) playSoldCheers(false);
          rerender();
        };
      }
      const btnCheerAgain = document.getElementById("btnAclCheerAgain");
      if (btnCheerAgain) {
        btnCheerAgain.onclick = () => {
          playSoldCheers(true);
          triggerVisualCheerBurst();
          showToast("👏🎉 Stadium Crowd Roars for " + (ev ? ev.player : "ACL") + "!");
        };
      }
      const btnUseRtm = document.getElementById("btnAclUseRtm");
      if (btnUseRtm) {
        btnUseRtm.onclick = () => {
          const out = resolveRtmDecision(acl, true);
          saveState(true); rerender();
          if (out) showToast("⚡ RTM STEAL! " + out.player + " joins " + out.team + " for " + formatZed(out.price) + "! 👏");
        };
      }
      const btnSkipRtm = document.getElementById("btnAclSkipRtm");
      if (btnSkipRtm) {
        btnSkipRtm.onclick = () => {
          const out = resolveRtmDecision(acl, false);
          saveState(true); rerender();
          if (out) showToast("🎉 SOLD! " + out.player + " -> " + out.team + " (" + formatZed(out.price) + ")");
        };
      }
      const btnRetain = document.getElementById("btnAclRetainPlayer");
      if (btnRetain) {
        btnRetain.onclick = () => {
          const pid = document.getElementById("aclRetainPlayerSel").value;
          const idx = acl.auctionPool.findIndex((x) => x.id === pid);
          if (idx === -1) return;
          const curRet = userTeam.squad.filter((x) => x.retained).length;
          if (curRet >= MAX_RETENTIONS) return showToast("Max 4 Retentions poore ho chuke hain!");
          const slab = RETENTION_SLABS[curRet] || 15;
          if (userTeam.budget < slab) return showToast("Retention ke liye " + slab + " Cr ZED purse chahiye!");
          if (userTeam.squad.length >= MAX_SQUAD) return showToast("Squad full (" + MAX_SQUAD + "/" + MAX_SQUAD + ")!");
          const p = acl.auctionPool.splice(idx, 1)[0];
          if (idx < acl.auctionIdx) acl.auctionIdx = Math.max(0, acl.auctionIdx - 1);
          else if (idx === acl.auctionIdx) resetLot(acl);
          userTeam.budget = roundZed(userTeam.budget - slab);
          userTeam.squad.push({
            id: p.id, name: p.name, countryCode: p.countryCode, role: p.role,
            battingHand: p.battingHand, bowlingStyle: p.bowlingStyle,
            batSkill: p.batSkill, bowlSkill: p.bowlSkill, age: p.age || 24,
            price: slab, retained: true
          });
          acl.bidLog.unshift("RETAINED ★ " + p.name + " [" + p.countryCode + "] by " + userTeam.name + " (" + slab + " Cr ZED)");
          playSoldCheers(false);
          saveState(true); rerender();
          showToast("★ Retained " + p.name + " for " + slab + " Cr ZED!");
        };
      }
      const btnAccel = document.getElementById("btnAclAccelRound");
      if (btnAccel) {
        btnAccel.onclick = () => {
          const added = startAcceleratedUnsoldRound(acl);
          saveState(true); rerender();
          showToast("⚡ Accelerated Unsold Round shuru! " + added + " players wapas @ 50 Lakh ZED!");
        };
      }

      const squadFilterEl = document.getElementById("aclLiveSquadFilter");
      if (squadFilterEl) squadFilterEl.onchange = (e) => { acl.uiSquadViewTeam = e.target.value; rerender(); };
      const poolFilterEl = document.getElementById("aclPoolListFilter");
      if (poolFilterEl) poolFilterEl.onchange = (e) => { acl.uiPoolFilter = e.target.value; rerender(); };
      const countryFilterEl = document.getElementById("aclCountryListFilter");
      if (countryFilterEl) countryFilterEl.onchange = (e) => { acl.uiCountryFilter = e.target.value; rerender(); };

      const btnRestart = document.getElementById("btnAclRestartAuction");
      if (btnRestart) {
        btnRestart.onclick = () => {
          const keepNames = acl.teams.map((t) => ({ ...t, prevSquadIds: (t.squad || []).map((p) => p.id) }));
          const keepRec = acl.records;
          const keepUser = acl.userTeamId;
          state.acl = makeSixTeamACL(keepNames, state.stadiums);
          state.acl.userTeamId = keepUser;
          state.acl.auctionPool = buildPool(state.playersByCountry, [], state.academyPool, state.countries);
          state.acl.records = { ...state.acl.records, champions: keepRec.champions || [] };
          resetLot(state.acl);
          saveState(true); rerender();
          showToast("Fresh 1000 Cr ZED Auction reset! Unlimited Overseas · 4 Retentions · 2 RTM ready.");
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
                batSkill: p.batSkill || 75, bowlSkill: p.bowlSkill || 40, age: p.age || 22, price: 0, manualAbr: true
              });
            }
          });
          const allAss = acl.teams.flatMap((t) => t.squad.map((p) => p.id));
          acl.auctionPool = buildPool(state.playersByCountry, allAss, state.academyPool, state.countries);
          acl.auctionIdx = 0;
          resetLot(acl);
          saveState(true); rerender();
          showToast(toSplit.length + " ABRISTAN players distributed across 6 teams!");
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
            batSkill: p.batSkill || 75, bowlSkill: p.bowlSkill || 40, age: p.age || 22, price: 0, manualAbr: true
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
          if (removed.price > 0) tm.budget = Math.min(INITIAL_PURSE_CR, roundZed(tm.budget + removed.price));
          saveState(true); rerender();
          showToast(removed.name + " released from " + tm.name + " (purse refunded)!");
        };
      });

      if (curP) {
        document.getElementById("btnAclBid").onclick = () => {
          if (userTeam.squad.length >= MAX_SQUAD) return showToast("Squad full (" + MAX_SQUAD + "/" + MAX_SQUAD + ")!");
          if (maxSafeBidForTeam(userTeam) < nextStep) return showToast("Purse/Reserve kam hai! Baaki slots ke liye 50L/slot reserve hai.");
          acl.currentBid = nextStep;
          acl.highestBidderId = userTeam.id;
          acl.hammerStage = 0;
          acl.bidLog.unshift("YOU (" + userTeam.name + ") bid " + formatZed(nextStep) + "!");
          const aiCountered = runAICounterBids(acl, false);
          if (aiCountered) showToast("Rival AI countered! Competition on!");
          saveState(true); rerender();
        };
        document.getElementById("btnAclAiBattle").onclick = () => {
          const countered = runAICounterBids(acl, false);
          if (!countered) {
            acl.hammerStage++;
            if (acl.hammerStage >= 3) {
              const out = finalizeCurrentLot(acl, false, true);
              if (out && out.status === "RTM_PROMPT") showToast("⚡ RTM Card Option! Match " + formatZed(out.price) + " to steal " + out.player + "!");
              else if (out) showToast(out.status === "SOLD" ? ("🎉 SOLD! " + out.player + " -> " + out.team + " (" + formatZed(out.price) + ") 👏") : (out.player + " UNSOLD"));
            } else {
              acl.bidLog.unshift(acl.hammerStage === 1 ? "Auctioneer: Going ONCE..." : "Auctioneer: Going TWICE...");
            }
          }
          saveState(true); rerender();
        };
        document.getElementById("btnAclPass").onclick = () => {
          acl.userPassedLot = true;
          let loops = 0;
          while (loops < 16 && runAICounterBids(acl, false)) { loops++; }
          const out = finalizeCurrentLot(acl, false, true);
          if (out && out.status === "RTM_PROMPT") showToast("⚡ RTM Card Option! Match " + formatZed(out.price) + " to steal " + out.player + "!");
          else if (out) showToast(out.status === "SOLD" ? ("🎉 SOLD! " + out.player + " -> " + out.team + " (" + formatZed(out.price) + ") 👏") : (out.player + " UNSOLD"));
          saveState(true); rerender();
        };
        document.getElementById("btnAclAutoPool").onclick = () => {
          const targetPool = curP.poolOrder || 1;
          let cnt = 0, soldCnt = 0;
          while (acl.auctionIdx < acl.auctionPool.length && (acl.auctionPool[acl.auctionIdx].poolOrder || 1) === targetPool) {
            let loops = 0;
            while (loops < 16 && runAICounterBids(acl, true)) { loops++; }
            const res = finalizeCurrentLot(acl, true, false);
            if (res && res.status === "SOLD") soldCnt++;
            cnt++;
          }
          if (soldCnt > 0) {
            playSoldCheers(true);
            triggerVisualCheerBurst();
          }
          saveState(true); rerender();
          showToast("🎉 Pool " + targetPool + " finished (" + soldCnt + " SOLD / " + cnt + " settled)! 👏");
        };
        document.getElementById("btnAclAutoAuction").onclick = () => {
          let soldCnt = 0;
          while (acl.auctionIdx < acl.auctionPool.length) {
            let loops = 0;
            while (loops < 16 && runAICounterBids(acl, true)) { loops++; }
            const res = finalizeCurrentLot(acl, true, false);
            if (res && res.status === "SOLD") soldCnt++;
          }
          if (soldCnt > 0) {
            playSoldCheers(true);
            triggerVisualCheerBurst();
          }
          saveState(true); rerender();
          showToast("🎉 All Pools Complete! " + soldCnt + " Players SOLD across 6 teams! 👏");
        };
      } else {
        document.getElementById("btnAclResetSeason").onclick = () => {
          const keepNames = acl.teams.map((t) => ({ ...t, prevSquadIds: (t.squad || []).map((p) => p.id) }));
          const keepRec = acl.records;
          const keepUser = acl.userTeamId;
          state.acl = makeSixTeamACL(keepNames, state.stadiums);
          state.acl.userTeamId = keepUser;
          state.acl.auctionPool = buildPool(state.playersByCountry, [], state.academyPool, state.countries);
          state.acl.records = { ...state.acl.records, champions: keepRec.champions || [] };
          resetLot(state.acl);
          saveState(true); rerender();
          showToast("New 6-Team ACL T10 Season & Fresh 1000 Cr ZED Auction started!");
        };
      }
      bindRenameButtons(container, acl, saveState, showToast, rerender);
      return;
    }

    if (state.activeACLSubTab === "SCHEDULE") {
      const rem = acl.schedule.filter((m) => !m.played);
      const teamName = (id) => acl.teams.find((x) => x.id === id)?.name || id;
      const venueOptionsHTML = (selId) => abrVenues.map((v) => '<option value="' + v.id + '"' + (v.id === selId ? " selected" : "") + '>' + v.name + ' (' + v.city + ')</option>').join("");

      const playoffRows = [];
      const addPO = (label, subNote, rk, m) => {
        if (!m) return;
        const involves = (m.a === acl.userTeamId || m.b === acl.userTeamId);
        playoffRows.push(
          '<div class="ser-fix-row ' + (m.played ? "done" : "next") + ' ko-fix">'
          + '<div style="min-width:0;flex:1;"><span class="gold" style="font-size:0.72rem;font-weight:800;">' + label + '</span> <span class="muted" style="font-size:0.65rem;">(' + subNote + ')</span> · <b>' + teamName(m.a) + ' vs ' + teamName(m.b) + '</b>'
          + (m.played ? ('<div class="green" style="font-size:0.7rem;">' + m.result + '</div>') : ('<div style="margin-top:4px;"><select class="acl-po-ven" data-rk="' + rk + '" style="width:100%;max-width:290px;background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:6px;padding:3px;font-size:0.68rem;">' + venueOptionsHTML(m.venueId) + '</select></div>'))
          + '</div>'
          + (!m.played ? '<div style="display:flex;gap:4px;">' + (involves ? '<button class="btn btn-gold btn-sm acl-po-live" data-rk="' + rk + '" type="button">Play Live</button>' : '') + '<button class="btn btn-sm acl-po-sim" data-rk="' + rk + '" type="button">Sim</button></div>' : '<span class="green" style="font-size:0.7rem;font-weight:800;">Done</span>')
          + '</div>'
        );
      };
      addPO("QUALIFIER 1", "#1 vs #2 · Winner -> Final", "q1", acl.playoffs.q1);
      addPO("ELIMINATOR", "#3 vs #4 · Loser Out", "elim", acl.playoffs.elim);
      addPO("QUALIFIER 2", "Q1 Loser vs Elim Winner", "q2", acl.playoffs.q2);
      addPO("GRAND FINAL", "ACL T10 Championship", "final", acl.playoffs.final);

      const capStrip = (caps.orange || caps.purple)
        ? '<div class="acl-cap-strip">'
          + (caps.orange ? '<span class="acl-cap-pill orange">🧢 Orange Cap: <b>' + caps.orange.name + '</b> (' + caps.orange.runs + ' R)</span>' : '')
          + (caps.purple ? '<span class="acl-cap-pill purple">🟣 Purple Cap: <b>' + caps.purple.name + '</b> (' + caps.purple.wickets + ' W)</span>' : '')
          + '</div>'
        : '';

      container.innerHTML = capStrip
        + '<div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:10px;">'
        + '<button class="btn btn-gold btn-sm" id="btnAclNextMatch" type="button">Sim Next Match (' + rem.length + ' left)</button>'
        + '<button class="btn btn-primary btn-sm" id="btnAclSimAll" type="button">Sim All League Matches</button>'
        + '</div>'
        + (playoffRows.length ? ('<div class="card" style="padding:10px;margin-bottom:10px;border-color:var(--gold);"><div class="gold" style="font-weight:800;font-size:0.8rem;margin-bottom:6px;">IPL-STYLE ACL T10 PLAYOFFS (Q1 · Eliminator · Q2 · Final)</div><div class="ser-fix-list">' + playoffRows.join("") + '</div></div>') : "")
        + '<div class="muted" style="font-size:0.72rem;margin-bottom:6px;">Home &amp; Away Double Round-Robin: 6 Teams × 10 Matches = <b>30 League Matches</b> · IPL Live Rules Active (Impact Player · 2 DRS · Free Hit · 2 Bouncers/Ov · Super Over)</div>'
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
        else showToast("Saare 30 league matches ho chuke! IPL Playoffs khelein.");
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
        showToast(cnt + " ACL league matches simulated! Qualifier 1 & Eliminator unlocked.");
      };
      return;
    }

    if (state.activeACLSubTab === "TABLE") {
      const sorted = [...acl.table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
      container.innerHTML = '<div class="table-wrap"><table><thead><tr><th>#</th><th>Team</th><th>Zone</th><th>P</th><th>W</th><th>L</th><th>Pts</th><th>NRR</th><th>Rename</th></tr></thead><tbody>'
        + sorted.map((t, i) => {
            const zTag = i < 2 ? '<span class="gold" style="font-size:0.65rem;font-weight:800;">Q1</span>' : (i < 4 ? '<span class="green" style="font-size:0.65rem;font-weight:800;">ELIM</span>' : '<span class="muted">-</span>');
            return '<tr class="' + (i < 4 ? "qual-row" : "") + (t.id === acl.userTeamId ? " host-row" : "") + '"><td><b>#' + (i + 1) + '</b></td><td><b>' + t.name + '</b></td><td>' + zTag + '</td><td>' + t.p + '</td><td>' + t.w + '</td><td>' + t.l + '</td><td><b class="gold">' + t.pts + '</b></td><td>' + (t.nrr >= 0 ? "+" : "") + t.nrr.toFixed(2) + '</td><td><button class="btn btn-sm acl-ren-btn" data-tid="' + t.id + '" type="button">Edit</button></td></tr>';
          }).join("")
        + '</tbody></table></div>'
        + '<div class="section-title" style="margin-top:12px;"><span>6 Franchise Squads (25 Max · Overseas Unlimited · 1000 Cr ZED)</span></div>'
        + '<div class="row-2">'
        + acl.teams.map((t) => '<div class="card" style="padding:9px;margin:0;"><b class="gold">' + t.name + '</b> <span class="muted" style="font-size:0.7rem;">(' + t.region + ' · Purse ' + formatZed(t.budget, true) + ' ZED · Sq ' + t.squad.length + '/' + MAX_SQUAD + ' · OS ' + countOverseas(t) + ')</span><div class="muted" style="font-size:0.7rem;margin-top:4px;line-height:1.45;">' + (t.squad.length ? t.squad.map((p) => p.name + " [" + p.countryCode + "] (" + (p.price ? formatZed(p.price, true) : "ABR") + ")").join(" · ") : "No players bought yet") + '</div></div>').join("")
        + '</div>';
      bindRenameButtons(container, acl, saveState, showToast, rerender);
      return;
    }

    const psList = Object.values(acl.records.playerStats || {});
    const orangeList = [...psList].filter((x) => x.runs > 0).sort((a, b) => b.runs - a.runs || a.balls - b.balls).slice(0, 8);
    const purpleList = [...psList].filter((x) => x.wickets > 0).sort((a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded).slice(0, 8);
    const mvpList = [...psList].filter((x) => x.mvpPts > 0).sort((a, b) => b.mvpPts - a.mvpPts).slice(0, 8);
    const strikerList = [...psList].filter((x) => x.balls >= 12).map((x) => ({ ...x, sr: (x.runs / x.balls) * 100 })).sort((a, b) => b.sr - a.sr).slice(0, 6);
    const sixesList = [...psList].filter((x) => x.sixes > 0).sort((a, b) => b.sixes - a.sixes).slice(0, 6);
    const emerging = [...psList].filter((x) => x.countryCode === "ABR" && x.mvpPts > 0).sort((a, b) => b.mvpPts - a.mvpPts)[0] || null;
    const fpList = Object.values(acl.records.fairPlay || {}).map((x) => ({ ...x, avg: x.matches > 0 ? (x.totalPts / x.matches) : 0 })).sort((a, b) => b.avg - a.avg);

    container.innerHTML = '<div class="kpi-grid">'
      + '<div class="kpi-box"><div class="k-label">Champions</div><div class="k-val gold" style="font-size:0.88rem;">' + (acl.records.champions.length ? acl.records.champions[0] : "None Yet") + '</div></div>'
      + '<div class="kpi-box" style="border-color:#f97316;"><div class="k-label">🧢 Orange Cap</div><div class="k-val" style="color:#fb923c;font-size:0.86rem;">' + (caps.orange ? (caps.orange.name + ' (' + caps.orange.runs + ')') : "Play Matches") + '</div></div>'
      + '<div class="kpi-box" style="border-color:#a855f7;"><div class="k-label">🟣 Purple Cap</div><div class="k-val" style="color:#c084fc;font-size:0.86rem;">' + (caps.purple ? (caps.purple.name + ' (' + caps.purple.wickets + 'W)') : "Play Matches") + '</div></div>'
      + '<div class="kpi-box" style="border-color:var(--gold);"><div class="k-label">🏆 MVP Leader</div><div class="k-val gold" style="font-size:0.86rem;">' + (caps.mvp ? (caps.mvp.name + ' (' + caps.mvp.mvpPts + ' pts)') : "Play Matches") + '</div></div>'
      + '<div class="kpi-box"><div class="k-label">🌟 Emerging Player</div><div class="k-val green" style="font-size:0.84rem;">' + (emerging ? (emerging.name + ' (' + emerging.mvpPts + 'p)') : "ABR Youth") + '</div></div>'
      + '<div class="kpi-box"><div class="k-label">Highest T10 Score</div><div class="k-val" style="font-size:0.86rem;">' + acl.records.highestTeamScore + '</div></div>'
      + '</div>'
      + '<div class="row-2" style="margin-bottom:10px;">'
      + '<div class="table-wrap"><div style="color:#fb923c;font-size:0.78rem;font-weight:800;margin-bottom:4px;">🧢 Orange Cap Race (Most Runs)</div><table><thead><tr><th>Player</th><th>Team</th><th>Runs</th><th>SR</th></tr></thead><tbody>' + (orangeList.length ? orangeList.map((x) => '<tr><td><b>' + x.name + '</b></td><td class="muted">' + x.teamName + '</td><td class="gold"><b>' + x.runs + '</b></td><td>' + (x.balls > 0 ? ((x.runs / x.balls) * 100).toFixed(1) : "0.0") + '</td></tr>').join("") : '<tr><td colspan="4" class="muted">Play ACL matches</td></tr>') + '</tbody></table></div>'
      + '<div class="table-wrap"><div style="color:#c084fc;font-size:0.78rem;font-weight:800;margin-bottom:4px;">🟣 Purple Cap Race (Most Wickets)</div><table><thead><tr><th>Player</th><th>Team</th><th>Wkts</th><th>Econ</th></tr></thead><tbody>' + (purpleList.length ? purpleList.map((x) => '<tr><td><b>' + x.name + '</b></td><td class="muted">' + x.teamName + '</td><td class="gold"><b>' + x.wickets + '</b></td><td>' + (x.bowlBalls > 0 ? (x.runsConceded / (x.bowlBalls / 6)).toFixed(2) : "0.00") + '</td></tr>').join("") : '<tr><td colspan="4" class="muted">Play ACL matches</td></tr>') + '</tbody></table></div>'
      + '</div>'
      + '<div class="row-2" style="margin-bottom:10px;">'
      + '<div class="table-wrap"><div class="gold" style="font-size:0.78rem;font-weight:800;margin-bottom:4px;">🏆 Most Valuable Player (MVP)</div><table><thead><tr><th>Player</th><th>R / W</th><th>4s/6s</th><th>Pts</th></tr></thead><tbody>' + (mvpList.length ? mvpList.map((x) => '<tr><td><b>' + x.name + '</b></td><td>' + x.runs + '/' + x.wickets + '</td><td>' + x.fours + '/' + x.sixes + '</td><td class="gold"><b>' + x.mvpPts + '</b></td></tr>').join("") : '<tr><td colspan="4" class="muted">Play ACL matches</td></tr>') + '</tbody></table></div>'
      + '<div class="table-wrap"><div class="green" style="font-size:0.78rem;font-weight:800;margin-bottom:4px;">⚡ Super Striker &amp; 💥 Most Sixes</div><table><thead><tr><th>Player</th><th>6s</th><th>Runs (B)</th><th>SR</th></tr></thead><tbody>' + ((strikerList.length ? strikerList : sixesList).length ? (strikerList.length ? strikerList : sixesList).map((x) => '<tr><td><b>' + x.name + '</b></td><td class="gold"><b>' + x.sixes + '</b></td><td>' + x.runs + ' (' + x.balls + ')</td><td class="green"><b>' + (x.balls > 0 ? ((x.runs / x.balls) * 100).toFixed(1) : "0.0") + '</b></td></tr>').join("") : '<tr><td colspan="4" class="muted">Play ACL matches (min 12 balls for SR)</td></tr>') + '</tbody></table></div>'
      + '</div>'
      + '<div class="table-wrap"><div class="blue" style="font-size:0.78rem;font-weight:800;margin-bottom:4px;">🤝 Fair Play Award Standings</div><table><thead><tr><th>#</th><th>Team</th><th>Matches</th><th>Avg Fair Play Score</th></tr></thead><tbody>'
      + (fpList.length ? fpList.map((x, i) => '<tr><td>#' + (i + 1) + '</td><td><b>' + x.name + '</b></td><td>' + x.matches + '</td><td class="green"><b>' + x.avg.toFixed(2) + ' / 10</b></td></tr>').join("") : '<tr><td colspan="4" class="muted">Play ACL matches</td></tr>') + '</tbody></table></div>';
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
    ZED_TO_INR,
    INITIAL_PURSE_CR,
    MAX_SQUAD,
    MIN_SQUAD,
    formatZed,
    formatInrFromZed,
    playSoldCheers,
    getSeasonCapHolders,
    makeSixTeamACL,
    buildPool,
    ensureSixTeamACL,
    syncTeamRename,
    buildACLFullSquad,
    buildACLMatchSquad,
    recordACLMatchResult,
    render
  };
})();
