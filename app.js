// File: app.js (Flat root file)
(function () {
  const HQ = window.AbristanHQ;
  const DB = HQ.AssetDB;
  const Engine = HQ.MatchEngine;
  const STATE_KEY = "abristan_hq_state_master";
  try {
    ["abristan_squad_v2", "abristan_hq_full_state_v2", "abristan_hq_v3_state", "abristan_hq_v4_state"].forEach((k) => {
      localStorage.removeItem(k);
    });
  } catch {}

  function makeACLState(teams) {
    const table = teams.map((t) => ({ id: t.id, name: t.name, city: t.city, p: 0, w: 0, l: 0, pts: 0, nrr: 0, rf: 0, ra: 0 }));
    const schedule = [];
    for (let i = 0; i < teams.length; i++) {
      for (let j = i + 1; j < teams.length; j++) {
        schedule.push({ id: `M${schedule.length + 1}`, a: teams[i].id, b: teams[j].id, played: false, result: "" });
      }
    }
    return {
      userTeamId: "ACL6",
      teams: JSON.parse(JSON.stringify(teams)),
      table,
      schedule,
      auctionPool: [],
      auctionIdx: 0,
      currentBid: 2,
      highestBidderId: null,
      records: { champions: [], topScorers: {}, topWicketTakers: {}, highestTeamScore: "0/0" }
    };
  }

  function buildAuctionPool(playersByCountry) {
    const pool = [];
    Object.values(playersByCountry).forEach((list) => {
      list.slice(0, 6).forEach((p) => {
        pool.push({
          id: p.id, name: p.fullName, countryCode: p.countryCode, role: p.role,
          batSkill: p.batSkill, bowlSkill: p.bowlSkill,
          basePrice: p.batSkill > 85 || p.bowlSkill > 85 ? 5 : 2,
          soldTo: null, soldPrice: 0
        });
      });
    });
    return pool.sort(() => Math.random() - 0.5).slice(0, 45);
  }

  function getDefaultState() {
    const countries = JSON.parse(JSON.stringify(HQ.DEFAULT_COUNTRIES));
    const stadiums = JSON.parse(JSON.stringify(HQ.DEFAULT_STADIUMS));
    const playersByCountry = JSON.parse(JSON.stringify(HQ.DEFAULT_PLAYERS_BY_COUNTRY));
    const acl = makeACLState(HQ.DEFAULT_ACL_TEAMS);
    acl.auctionPool = buildAuctionPool(playersByCountry);
    return {
      fundMillions: 555,
      activeKitFormat: "ODI",
      activeMatchFormat: "ODI",
      activeRankFormat: "ODI",
      activeSquadCountry: "ABR",
      activeSquadFormat: "ALL",
      activeSquadXIView: "XI",
      rosterSyncVersion: 150,
      activeVenueCountry: "ABR",
      activeRecSubTab: "CAREER",
      activeRecFormat: "ODI",
      activeRecCountry: "ALL",
      activeACLSubTab: "AUCTION",
      wcHostCode: "ABR",
      wcExcludedCode: "HKG",
      countries,
      stadiums,
      playersByCountry,
      worldCup: Engine.createWorldCupState(countries, "ABR", "HKG", "ODI"),
      acl,
      h2h: {}, // key: "ABR_IND_ODI" -> { p, wA, wB, d }
      history: [],
      lastMatch: null,
      activeLiveMatch: null
    };
  }

  function makeDefaultShots(batSkill) {
    const out = {};
    for (let i = 1; i <= 12; i++) out[String(i)] = Math.min(97, Math.max(40, (Number(batSkill) || 75) + ((i % 3) - 1) * 4));
    return out;
  }

  function makeDefaultBowlVars(style, bowlSkill) {
    const grp = HQ.getBowlingGroup(style);
    if (grp === "NONE" || !HQ.BOWLING_VARIATION_CATALOG[grp]) return {};
    const out = {};
    HQ.BOWLING_VARIATION_CATALOG[grp].variations.forEach((v) => {
      out[String(v.num)] = Math.min(97, Math.max(40, (Number(bowlSkill) || 70) + (v.num === 1 ? 5 : ((v.num % 3) - 1) * 4)));
    });
    return out;
  }

  function normalizePlayer(p) {
    if (!p.formats) p.formats = { TEST: true, ODI: true, T20I: true };
    if (!p.xiByFormat) p.xiByFormat = { TEST: !!p.inXI, ODI: !!p.inXI, T20I: !!p.inXI };
    if (!p.captainByFormat) p.captainByFormat = { TEST: !!p.isCaptain, ODI: !!p.isCaptain, T20I: !!p.isCaptain };
    if (!p.vcByFormat) p.vcByFormat = { TEST: !!p.isVC, ODI: !!p.isVC, T20I: !!p.isVC };
    if (!p.battingHand || (p.battingHand !== "RHB" && p.battingHand !== "LHB")) p.battingHand = "RHB";
    if (p.bowlingStyle === "RA Off Spinner") p.bowlingStyle = "Right Arm Off Break";
    if (p.bowlingStyle === "RA Leg Spinner") p.bowlingStyle = "Right Arm Leg Break";
    const validStyles = HQ.BOWLING_SUBCATEGORIES.map((x) => x.id);
    if (!p.bowlingStyle || !validStyles.includes(p.bowlingStyle)) {
      const r = (p.role || "").toLowerCase();
      if (r.includes("leg")) p.bowlingStyle = "Right Arm Leg Break";
      else if (r.includes("off")) p.bowlingStyle = "Right Arm Off Break";
      else if (r.includes("orthodox")) p.bowlingStyle = "Left Arm Orthodox";
      else if (r.includes("wrist")) p.bowlingStyle = "Left Arm Wrist Spinner";
      else if (r.includes("fast") || r.includes("swing") || r.includes("seam")) p.bowlingStyle = "Right Arm Fast";
      else if (r.includes("all-rounder")) p.bowlingStyle = "Right Arm Fast Medium";
      else p.bowlingStyle = "None (Non-Bowler)";
    }
    if (!p.shotSkills || Object.keys(p.shotSkills).length < 12) {
      p.shotSkills = makeDefaultShots(p.batSkill);
    }
    const grp = HQ.getBowlingGroup(p.bowlingStyle);
    if (grp !== "NONE") {
      const expected = HQ.BOWLING_VARIATION_CATALOG[grp].variations.length;
      if (!p.bowlVariations || Object.keys(p.bowlVariations).length !== expected) {
        p.bowlVariations = makeDefaultBowlVars(p.bowlingStyle, p.bowlSkill);
      }
    } else if (!p.bowlVariations) {
      p.bowlVariations = {};
    }
    if (!p.career) {
      p.career = {
        TEST: { matches: 0, runs: 0, hs: 0, fifties: 0, hundreds: 0, wickets: 0, bestW: 0, bestR: 0 },
        ODI:  { matches: 0, runs: 0, hs: 0, fifties: 0, hundreds: 0, wickets: 0, bestW: 0, bestR: 0 },
        T20I: { matches: 0, runs: 0, hs: 0, fifties: 0, hundreds: 0, wickets: 0, bestW: 0, bestR: 0 }
      };
    }
    if (p.age === undefined) p.age = null;
    if (p.city === undefined) p.city = "";
    if (p.region === undefined) p.region = "";
    if (typeof p.confidence !== "number") p.confidence = 70;
    if (typeof p.formScore !== "number") p.formScore = p.form === "HOT" ? 76 : p.form === "COLD" ? 28 : 60;
    if (!p.form) p.form = p.formScore >= 85 ? "ON FIRE" : p.formScore >= 70 ? "HOT" : p.formScore < 35 ? "COLD" : "NORMAL";
    if (typeof p.fatigue !== "number") p.fatigue = 0;
    if (typeof p.trainingSessions !== "number") p.trainingSessions = 0;
    return p;
  }

  function normalizeStatePlayers(st) {
    if (st && st.playersByCountry) {
      Object.values(st.playersByCountry).forEach((arr) => {
        if (Array.isArray(arr)) arr.forEach(normalizePlayer);
      });
    }
    return st;
  }

  let state = loadState();
  let editingPlayerRef = null;
  let modalMode = "EDIT"; // "CREATE" or "EDIT"
  let modalActiveFormat = "ODI";
  let modalPromptSide = "front";
  let modalDraftFlags = null; // { xiByFormat, captainByFormat, vcByFormat }
  let modalDraftShotSkills = {};
  let modalDraftBowlVars = {};
  let pendingCreatePhotos = null; // { TEST:{front,back}, ODI:{front,back}, T20I:{front,back} }
  const cardSideView = {}; // key: `${fmt}_${playerId}` -> "front" | "back"

  function emptyPhotoDraft() {
    return {
      TEST: { front: null, back: null },
      ODI:  { front: null, back: null },
      T20I: { front: null, back: null }
    };
  }

  const ROSTER_SYNC_VER = 150;

  function applyRosterSync(st, forceSync) {
    if (!st) return st;
    if (!forceSync && st.rosterSyncVersion === ROSTER_SYNC_VER) return st;
    const prevAbr = Array.isArray(st.playersByCountry && st.playersByCountry["ABR"])
      ? st.playersByCountry["ABR"]
      : [];
    const byId = {};
    const byName = {};
    prevAbr.forEach((p) => {
      if (p && p.id) byId[p.id] = p;
      if (p && p.fullName) byName[p.fullName.trim().toLowerCase()] = p;
    });

    const freshDefaults = clone(HQ.DEFAULT_PLAYERS_BY_COUNTRY["ABR"] || []);
    const matchedIds = new Set();

    const merged = freshDefaults.map((defP) => {
      const oldP = byId[defP.id] || byName[defP.fullName.trim().toLowerCase()];
      if (oldP) {
        if (oldP.id) matchedIds.add(oldP.id);
        return normalizePlayer({
          ...defP,
          career: oldP.career || defP.career,
          confidence: typeof oldP.confidence === "number" ? oldP.confidence : (defP.confidence || 70),
          formScore: typeof oldP.formScore === "number" ? oldP.formScore : (defP.formScore || 60),
          form: oldP.form || defP.form || "NORMAL",
          fatigue: typeof oldP.fatigue === "number" ? oldP.fatigue : 0,
          trainingSessions: typeof oldP.trainingSessions === "number" ? oldP.trainingSessions : 0
        });
      }
      return normalizePlayer(defP);
    });

    // Preserve any extra custom players the user manually created (placed on Bench)
    prevAbr.forEach((p) => {
      if (!p || !p.fullName) return;
      const inNew = freshDefaults.some((d) => d.id === p.id || d.fullName.trim().toLowerCase() === p.fullName.trim().toLowerCase());
      if (!inNew && !matchedIds.has(p.id)) {
        const copy = normalizePlayer({ ...p });
        copy.inXI = false;
        copy.xiByFormat = { TEST: false, ODI: false, T20I: false };
        merged.push(copy);
      }
    });

    if (!st.playersByCountry) st.playersByCountry = {};
    st.playersByCountry["ABR"] = merged;
    st.rosterSyncVersion = ROSTER_SYNC_VER;
    return st;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Check version BEFORE spreading getDefaultState() so old states ALWAYS sync!
        const needsSync = (parsed.rosterSyncVersion !== ROSTER_SYNC_VER);
        const combined = normalizeStatePlayers({ ...getDefaultState(), ...parsed });
        const st = applyRosterSync(combined, needsSync);
        if (needsSync) {
          st._savedAt = Date.now();
          try { localStorage.setItem(STATE_KEY, JSON.stringify(st)); } catch {}
        }
        return st;
      }
      for (const prevKey of ["abristan_hq_v11_state", "abristan_hq_v10_state", "abristan_hq_v9_state", "abristan_hq_v8_state"]) {
        const prevRaw = localStorage.getItem(prevKey);
        if (prevRaw) {
          const parsedPrev = JSON.parse(prevRaw);
          const migrated = applyRosterSync(normalizeStatePlayers({ ...getDefaultState(), ...parsedPrev }), true);
          migrated._savedAt = Date.now();
          try { localStorage.setItem(STATE_KEY, JSON.stringify(migrated)); } catch {}
          try { localStorage.removeItem(prevKey); } catch {}
          return migrated;
        }
      }
      ["abristan_hq_v7_state", "abristan_hq_v6_state", "abristan_hq_v5_state"].forEach((k) => {
        try { localStorage.removeItem(k); } catch {}
      });
      return normalizeStatePlayers(getDefaultState());
    } catch {
      return normalizeStatePlayers(getDefaultState());
    }
  }

  function saveState() {
    state._savedAt = Date.now();
    // 1. Synchronous localStorage save (with compact fallback if quota ever fills up)
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch (err) {
      try {
        const compact = { ...state, lastMatch: null };
        localStorage.setItem(STATE_KEY, JSON.stringify(compact));
      } catch (err2) {
        console.warn("LocalStorage quota warning:", err2);
      }
    }
    // 2. Full IndexedDB mirror save (survives localStorage clears & huge states)
    if (DB && typeof DB.saveAppState === "function") {
      DB.saveAppState(state).catch(() => {});
    }
    updateHeader();
  }

  async function hydrateFromIndexedDB() {
    if (!DB || typeof DB.getAppState !== "function") return;
    try {
      const idbState = await DB.getAppState();
      if (idbState && typeof idbState === "object") {
        const localTs = Number(state._savedAt) || 0;
        const idbTs = Number(idbState._savedAt) || 0;
        const hadLocal = !!localStorage.getItem(STATE_KEY);
        const idbNeedsSync = (idbState.rosterSyncVersion !== ROSTER_SYNC_VER);
        if (!hadLocal || idbTs > localTs) {
          state = applyRosterSync(normalizeStatePlayers({ ...getDefaultState(), ...idbState }), idbNeedsSync);
          if (idbNeedsSync) saveState();
          else { try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch {} }
          renderAll();
        } else if (idbNeedsSync && state.rosterSyncVersion === ROSTER_SYNC_VER) {
          DB.saveAppState(state).catch(() => {});
        }
      } else {
        DB.saveAppState(state).catch(() => {});
      }
    } catch {}
  }

  function showToast(msg) {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.style.display = "block";
    clearTimeout(window._tt);
    window._tt = setTimeout(() => { t.style.display = "none"; }, 2600);
  }

  function switchTab(tabId) {
    const target = document.getElementById(tabId);
    if (!target) return;
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabId));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === tabId));
  }

  let confirmCallback = null;
  function openConfirmDialog(title, message, okLabel, okClass, onConfirm) {
    document.getElementById("confirmTitle").textContent = title;
    document.getElementById("confirmMessage").textContent = message;
    const okBtn = document.getElementById("btnConfirmOk");
    okBtn.textContent = okLabel || "Confirm";
    okBtn.className = "btn " + (okClass || "btn-danger");
    confirmCallback = onConfirm;
    document.getElementById("confirmModal").classList.add("open");
  }

  let renamingStadiumId = null;
  function openRenameVenueDialog(stadium) {
    renamingStadiumId = stadium.id;
    document.getElementById("renameStadiumInput").value = stadium.name;
    document.getElementById("renameCityInput").value = stadium.city;
    document.getElementById("renameVenueModal").classList.add("open");
  }

  async function updateHeader() {
    document.getElementById("headerFund").textContent = `${state.fundMillions}M Dinar`;
    const logo = await DB.get(DB.globalKey("boardLogo"));
    const box = document.getElementById("headerBoardLogo");
    box.innerHTML = logo ? `<img src="${logo}" alt="ACB" />` : "ACB";
  }

  function getPlayingXI(countryCode, format) {
    const fmt = (format === "TEST" || format === "ODI" || format === "T20I") ? format : "ODI";
    const allSq = (state.playersByCountry[countryCode] || []).map(normalizePlayer);
    const fmtSq = allSq.filter((p) => p.formats && p.formats[fmt]);
    const pool = fmtSq.length ? fmtSq : allSq;
    const xi = pool.filter((p) => p.xiByFormat ? p.xiByFormat[fmt] : p.inXI);
    const rest = pool.filter((p) => !(p.xiByFormat ? p.xiByFormat[fmt] : p.inXI));
    const chosen = [...xi, ...rest].slice(0, 11);
    // Safely pad temporary reserves ONLY for match simulation if squad has <11 players
    let idx = chosen.length + 1;
    while (chosen.length < 11) {
      chosen.push({
        id: `RES_${countryCode}_${idx}`,
        countryCode,
        fullName: `${countryCode} Reserve ${idx}`,
        jerseyName: `RES${idx}`,
        jerseyNumber: 80 + idx,
        role: idx > 6 ? "Bowler" : "Batter",
        region: countryCode,
        batSkill: idx > 6 ? 50 : 68,
        bowlSkill: idx > 6 ? 68 : 42,
        isReserve: true,
        career: {
          TEST: { matches: 0, runs: 0, hs: 0, fifties: 0, hundreds: 0, wickets: 0, bestW: 0, bestR: 0 },
          ODI:  { matches: 0, runs: 0, hs: 0, fifties: 0, hundreds: 0, wickets: 0, bestW: 0, bestR: 0 },
          T20I: { matches: 0, runs: 0, hs: 0, fifties: 0, hundreds: 0, wickets: 0, bestW: 0, bestR: 0 }
        }
      });
      idx++;
    }
    return chosen;
  }

  // Record match stats into Career, H2H, Stadium Records, Rankings
  function recordInternationalResult(res) {
    const fmt = res.format;
    const cA = res.teamA.code, cB = res.teamB.code;

    // 1. Update Career Stats for BOTH teams (all players who played)
    res.innings.forEach((inn) => {
      const batCode = inn.team === res.teamA.name ? cA : cB;
      const bowlCode = batCode === cA ? cB : cA;
      const batList = state.playersByCountry[batCode] || [];
      const bowlList = state.playersByCountry[bowlCode] || [];

      inn.batters.forEach((b) => {
        const pl = batList.find((x) => x.id === b.id);
        if (!pl || !pl.career[fmt]) return;
        if (b.balls > 0 || b.out) {
          pl.career[fmt].matches += (fmt === "TEST" ? 0.5 : 1);
          pl.career[fmt].runs += b.runs;
          if (b.runs > pl.career[fmt].hs) pl.career[fmt].hs = b.runs;
          if (b.runs >= 100) pl.career[fmt].hundreds += 1;
          else if (b.runs >= 50) pl.career[fmt].fifties += 1;
        }
      });

      inn.bowlers.forEach((bw) => {
        const pl = bowlList.find((x) => x.id === bw.id);
        if (!pl || !pl.career[fmt]) return;
        pl.career[fmt].wickets += bw.wickets;
        if (bw.wickets > pl.career[fmt].bestW || (bw.wickets === pl.career[fmt].bestW && bw.runs < pl.career[fmt].bestR)) {
          pl.career[fmt].bestW = bw.wickets;
          pl.career[fmt].bestR = bw.runs;
        }
      });
    });

    // 2. Update Stadium Record
    const st = state.stadiums.find((s) => s.id === res.stadium.id);
    if (st) {
      st.records.matches += 1;
      res.innings.forEach((inn) => {
        const prevMax = parseInt((st.records.highestTotal || "0/0").split("/")[0], 10) || 0;
        if (inn.runs > prevMax) {
          st.records.highestTotal = `${inn.runs}/${inn.wickets}`;
          st.records.highestTeam = inn.team;
        }
        const topB = [...inn.batters].sort((a, b) => b.runs - a.runs)[0];
        if (topB && topB.runs > 0) {
          const prevB = parseInt((st.records.topScorer.match(/\((\d+)\)/) || [0, 0])[1], 10);
          if (topB.runs > prevB) st.records.topScorer = `${topB.name} (${topB.runs})`;
        }
      });
    }

    // 3. Update Head-to-Head
    const [k1, k2] = [cA, cB].sort();
    const hKey = `${k1}_${k2}_${fmt}`;
    if (!state.h2h[hKey]) state.h2h[hKey] = { team1: k1, team2: k2, format: fmt, p: 0, w1: 0, w2: 0, d: 0 };
    state.h2h[hKey].p += 1;
    if (!res.winner) state.h2h[hKey].d += 1;
    else if (res.winner.code === k1) state.h2h[hKey].w1 += 1;
    else state.h2h[hKey].w2 += 1;

    // 3b. Update ABRISTAN Player Form & Fatigue (Bench players recover automatically!)
    if (cA === "ABR" || cB === "ABR") {
      const abrPlayedIds = new Set();
      const abrRunsById = {};
      const abrWktsById = {};
      res.innings.forEach((inn) => {
        if (inn.teamCode === "ABR") {
          inn.batters.forEach((b) => {
            abrPlayedIds.add(b.id);
            abrRunsById[b.id] = (abrRunsById[b.id] || 0) + (b.runs || 0);
          });
        }
        if (inn.bowlTeamCode === "ABR") {
          inn.bowlers.forEach((bw) => {
            abrPlayedIds.add(bw.id);
            abrWktsById[bw.id] = (abrWktsById[bw.id] || 0) + (bw.wickets || 0);
          });
        }
      });
      const fatGain = fmt === "TEST" ? 28 : fmt === "ODI" ? 18 : 12;
      (state.playersByCountry["ABR"] || []).forEach((pl) => {
        if (abrPlayedIds.has(pl.id)) {
          pl.fatigue = Math.min(100, (pl.fatigue || 0) + fatGain);
          const r = abrRunsById[pl.id] || 0;
          const w = abrWktsById[pl.id] || 0;
          const cNow = typeof pl.confidence === "number" ? pl.confidence : 70;
          const fNow = typeof pl.formScore === "number" ? pl.formScore : 60;
          let cd = 0, fd = 0;
          if (r >= 100 || w >= 5) { cd = 12; fd = 15; }
          else if (r >= 50 || w >= 3) { cd = 7; fd = 10; }
          else if (r >= 25 || w >= 1) { cd = 3; fd = 4; }
          else if (r <= 8 && w === 0) { cd = -4; fd = -5; }
          pl.confidence = Math.max(0, Math.min(100, cNow + cd));
          pl.formScore = Math.max(0, Math.min(100, fNow + fd));
          pl.form = pl.formScore >= 85 ? "ON FIRE" : pl.formScore >= 70 ? "HOT" : pl.formScore < 35 ? "COLD" : "NORMAL";
        } else {
          pl.fatigue = Math.max(0, (pl.fatigue || 0) - 35);
          if (pl.formScore < 40) pl.formScore = Math.min(50, (pl.formScore || 35) + 5);
          pl.form = pl.formScore >= 85 ? "ON FIRE" : pl.formScore >= 70 ? "HOT" : pl.formScore < 35 ? "COLD" : "NORMAL";
        }
      });
    }

    // 4. Update Ratings
    const teamAObj = state.countries.find((c) => c.code === cA);
    const teamBObj = state.countries.find((c) => c.code === cB);
    if (res.winner && teamAObj && teamBObj) {
      const winObj = res.winner.code === cA ? teamAObj : teamBObj;
      const loseObj = res.winner.code === cA ? teamBObj : teamAObj;
      winObj.ratings[fmt] = Math.min(310, winObj.ratings[fmt] + 3);
      loseObj.ratings[fmt] = Math.max(15, loseObj.ratings[fmt] - 1);
      if (res.winner.code === "ABR") state.fundMillions += 10;
    }

    state.history.unshift({
      format: fmt,
      match: `${res.teamA.code} vs ${res.teamB.code}`,
      venue: `${res.stadium.name}, ${res.stadium.city}`,
      result: res.summary
    });
    state.history = state.history.slice(0, 60);
  }

  // ==================== TAB 1: HQ (BOARD OFFICE) & TAB 2: MATCH CENTRE ====================
  function getRank(code, fmt) {
    return [...state.countries].sort((a, b) => b.ratings[fmt] - a.ratings[fmt]).findIndex((c) => c.code === code) + 1;
  }

  function renderHQTab() {
    if (HQ.TournamentsSeries) {
      HQ.TournamentsSeries.renderHQOffice({
        state,
        getRank,
        saveState,
        renderAll,
        switchTab,
        showToast
      });
    }
    const goMatch = document.getElementById("btnHqGoMatch");
    if (goMatch) goMatch.onclick = () => switchTab("tab-match");
    renderMatchCentreTab();
  }

  function renderMatchCentreTab() {
    const oppSel = document.getElementById("matchOpponent");
    const hostSel = document.getElementById("matchHostCountry");
    const venSel = document.getElementById("matchVenue");

    if (oppSel && !oppSel.options.length) {
      state.countries.filter((c) => c.code !== "ABR").forEach((c) => {
        const o = document.createElement("option");
        o.value = c.code; o.textContent = `${c.name} (${c.code})`;
        oppSel.appendChild(o);
      });
    }
    if (hostSel && !hostSel.options.length) {
      state.countries.forEach((c) => {
        const o = document.createElement("option");
        o.value = c.code; o.textContent = `${c.name} Venues`;
        hostSel.appendChild(o);
      });
      hostSel.value = "ABR";
    }

    if (hostSel && venSel) {
      const chosenHost = hostSel.value || "ABR";
      const hostVenues = state.stadiums.filter((s) => s.countryCode === chosenHost);
      const prevV = venSel.value;
      venSel.innerHTML = hostVenues.map((s) => `<option value="${s.id}">${s.name} — ${s.city}</option>`).join("");
      if (hostVenues.some((s) => s.id === prevV)) venSel.value = prevV;
    }

    const bannerEl = document.getElementById("matchSeriesQuickBanner");
    if (bannerEl) {
      const nextSer = (state.seriesList || []).find((s) => !s.completed && s.matches.some((m) => !m.played && (m.teamA === "ABR" || m.teamB === "ABR")));
      if (nextSer) {
        const mi = nextSer.matches.findIndex((m) => !m.played && (m.teamA === "ABR" || m.teamB === "ABR"));
        const fm = nextSer.matches[mi];
        bannerEl.innerHTML = `<div class="series-banner-match">
          <div>
            <span class="fmt-pill-tag ${nextSer.format}">${nextSer.format}</span>
            <b>${nextSer.seriesName}</b> — ${fm.isFinal ? "GRAND FINAL" : ("Match " + fm.matchNo)}: <b class="gold">${fm.teamA} vs ${fm.teamB}</b>
            <div class="muted" style="font-size:0.71rem;">${fm.venueName} · Sponsor: ${nextSer.sponsor}</div>
          </div>
          <button class="btn btn-gold btn-sm" id="btnLaunchNextSeriesMatch" type="button">Play Series Match Live</button>
        </div>`;
        document.getElementById("btnLaunchNextSeriesMatch").onclick = () => launchSeriesLiveMatch(nextSer.id, mi);
      } else {
        bannerEl.innerHTML = "";
      }
    }

    renderLiveMatch();
  }

  function buildBattingShotMapSVG(hand, shotSkills) {
    const map = HQ.BATTING_SHOT_MAPS[hand === "LHB" ? "LHB" : "RHB"];
    const bx = 160, by = 108;
    const lines = map.shots.map((s) => {
      const val = Number(shotSkills[String(s.num)]) || 70;
      const color = val >= 85 ? "#eab308" : val >= 70 ? "#38bdf8" : "#64748b";
      const sw = val >= 85 ? 2.6 : val >= 70 ? 2 : 1.4;
      const dash = s.dashed ? 'stroke-dasharray="5,4"' : "";
      return `
        <line x1="${bx}" y1="${by}" x2="${s.x}" y2="${s.y}" stroke="${color}" stroke-width="${sw}" ${dash} opacity="0.92" />
        <g class="shot-node" data-shot="${s.num}" style="cursor:pointer;">
          <circle cx="${s.x}" cy="${s.y}" r="11.5" fill="${color}" stroke="#060e1a" stroke-width="1.8" />
          <text x="${s.x}" y="${s.y + 3.5}" text-anchor="middle" fill="#060e1a" font-size="9.5" font-weight="800">${s.num}</text>
        </g>
      `;
    }).join("");

    return `
      <svg viewBox="0 0 320 260" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="160" cy="134" rx="148" ry="116" fill="#0c2a42" stroke="#38bdf8" stroke-width="2" />
        <ellipse cx="160" cy="134" rx="88" ry="66" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1.3" stroke-dasharray="4,4" />
        <rect x="150" y="96" width="20" height="76" rx="3" fill="#d4b483" stroke="#9a7b4f" stroke-width="1.2" />
        <text x="58" y="20" text-anchor="middle" fill="#93c5fd" font-size="10.5" font-weight="800">${map.leftSideLabel}</text>
        <text x="262" y="20" text-anchor="middle" fill="#93c5fd" font-size="10.5" font-weight="800">${map.rightSideLabel}</text>
        <text x="160" y="90" text-anchor="middle" fill="#facc15" font-size="9.5" font-weight="800">${hand} (Batter)</text>
        ${lines}
        <circle cx="${bx}" cy="${by}" r="5.5" fill="#ffffff" stroke="#060e1a" stroke-width="1.5" />
      </svg>
    `;
  }

  function buildBowlingSkillMapSVG(styleName, bowlVars) {
    const grp = HQ.getBowlingGroup(styleName);
    const meta = HQ.BOWLING_SUBCATEGORIES.find((x) => x.id === styleName) || HQ.BOWLING_SUBCATEGORIES[0];
    if (grp === "NONE" || !HQ.BOWLING_VARIATION_CATALOG[grp]) {
      return `
        <svg viewBox="0 0 240 280" xmlns="http://www.w3.org/2000/svg">
          <rect x="14" y="14" width="212" height="252" rx="12" fill="#0b243b" stroke="#20395c" stroke-width="1.5" />
          <rect x="78" y="34" width="84" height="212" rx="5" fill="#c7a97b" opacity="0.45" />
          <text x="120" y="138" text-anchor="middle" fill="#94a3b8" font-size="11" font-weight="700">Non-Bowler Selected</text>
          <text x="120" y="156" text-anchor="middle" fill="#eab308" font-size="9.5">Upar 8 sub-categories me se chunein</text>
        </svg>
      `;
    }

    const cat = HQ.BOWLING_VARIATION_CATALOG[grp];
    const isLeftArm = meta.arm === "Left";
    const relX = isLeftArm ? 142 : 98;
    const relY = 252;

    const paths = cat.variations.map((v) => {
      const val = Number(bowlVars[String(v.num)]) || 70;
      const color = val >= 85 ? "#eab308" : val >= 70 ? "#10b981" : "#64748b";
      const sw = val >= 85 ? 2.4 : 1.7;
      // Mirror pitch X cleanly for Left-Arm bowlers
      const px = isLeftArm ? (240 - v.pitchX) : v.pitchX;
      const ex = isLeftArm ? (240 - v.endX) : v.endX;
      return `
        <path d="M ${relX} ${relY} Q ${px} ${(relY + v.pitchY) / 2} ${px} ${v.pitchY} L ${ex} ${v.endY}" fill="none" stroke="${color}" stroke-width="${sw}" opacity="0.88" />
        <g class="bowl-node" data-var="${v.num}" style="cursor:pointer;">
          <circle cx="${px}" cy="${v.pitchY}" r="9.5" fill="${color}" stroke="#060e1a" stroke-width="1.6" />
          <text x="${px}" y="${v.pitchY + 3.2}" text-anchor="middle" fill="#060e1a" font-size="8.5" font-weight="800">${v.num}</text>
        </g>
      `;
    }).join("");

    return `
      <svg viewBox="0 0 240 280" xmlns="http://www.w3.org/2000/svg">
        <rect x="8" y="8" width="224" height="264" rx="12" fill="#0b2a22" stroke="#20395c" stroke-width="1.5" />
        <rect x="76" y="34" width="88" height="222" rx="4" fill="#d2b48c" stroke="#8b6f47" stroke-width="1.4" />
        <!-- Length Zones -->
        <rect x="76" y="42"  width="88" height="28" fill="rgba(239,68,68,0.22)" />
        <rect x="76" y="70"  width="88" height="36" fill="rgba(234,179,8,0.18)" />
        <rect x="76" y="106" width="88" height="40" fill="rgba(16,185,129,0.18)" />
        <rect x="76" y="146" width="88" height="44" fill="rgba(59,130,246,0.18)" />
        <text x="38" y="59"  text-anchor="middle" fill="#fca5a5" font-size="8" font-weight="700">YORKER</text>
        <text x="38" y="90"  text-anchor="middle" fill="#fde047" font-size="8" font-weight="700">FULL</text>
        <text x="38" y="128" text-anchor="middle" fill="#6ee7b7" font-size="8" font-weight="700">GOOD</text>
        <text x="38" y="170" text-anchor="middle" fill="#93c5fd" font-size="8" font-weight="700">SHORT</text>
        <!-- Creases & Stumps -->
        <line x1="68" y1="42" x2="172" y2="42" stroke="#fff" stroke-width="1.5" />
        <line x1="68" y1="244" x2="172" y2="244" stroke="#fff" stroke-width="1.5" />
        <rect x="112" y="35" width="16" height="5" fill="#facc15" />
        <text x="120" y="24" text-anchor="middle" fill="#fff" font-size="9.5" font-weight="800">${styleName} (${meta.speed})</text>
        ${paths}
        <circle cx="${relX}" cy="${relY}" r="5" fill="#fff" stroke="#060e1a" stroke-width="1.5" />
        <text x="120" y="268" text-anchor="middle" fill="#94a3b8" font-size="8.5">Release (${meta.arm} Arm)</text>
      </svg>
    `;
  }

  function buildMatchWagonWheelSVG(inn) {
    const events = inn.shotEvents || [];
    const lines = events.map((ev) => {
      const col = ev.runs === 6 ? "#eab308" : "#38bdf8";
      return `<line x1="160" y1="108" x2="${ev.x}" y2="${ev.y}" stroke="${col}" stroke-width="${ev.runs === 6 ? 2.2 : 1.5}" opacity="0.82" />
              <circle cx="${ev.x}" cy="${ev.y}" r="3.5" fill="${col}" />`;
    }).join("");
    return `
      <svg viewBox="0 0 320 260" xmlns="http://www.w3.org/2000/svg" style="max-width:250px;">
        <ellipse cx="160" cy="134" rx="146" ry="114" fill="#0c2a42" stroke="#2563eb" stroke-width="1.8" />
        <ellipse cx="160" cy="134" rx="84" ry="62" fill="none" stroke="rgba(255,255,255,0.22)" stroke-dasharray="4,4" />
        <rect x="152" y="98" width="16" height="72" rx="2" fill="#d4b483" />
        ${lines || '<text x="160" y="138" text-anchor="middle" fill="#94a3b8" font-size="11">No boundaries logged</text>'}
        <circle cx="160" cy="108" r="4" fill="#fff" />
      </svg>
    `;
  }

  async function renderLiveMatch() {
    const box = document.getElementById("liveMatchContainer");
    const sess = state.activeLiveMatch;
    if (HQ.LiveMatchUI && typeof HQ.LiveMatchUI.render === "function") {
      await HQ.LiveMatchUI.render({
        container: box,
        session: sess,
        appState: state,
        DB,
        onStateChanged: () => { saveState(); },
        onMatchFinished: (res) => {
          state.lastMatch = res;
          recordInternationalResult(res);
          const sc = sess && sess.seriesContext;
          if (sc && HQ.TournamentsSeries) {
            const serOut = HQ.TournamentsSeries.applyMatchResultToSeries(state, sc.seriesId, sc.matchIndex, res);
            if (serOut && serOut.seriesCompleted) {
              showToast(`SERIES COMPLETE! Winner: ${serOut.winnerName} · POTS: ${serOut.pots}`);
            } else if (serOut && serOut.finalCreated) {
              showToast("League stage finished! Multi-Team GRAND FINAL scheduled!");
            }
          }
          const tc = sess && sess.tournamentContext;
          if (tc && HQ.TournamentsSeries) {
            const tOut = HQ.TournamentsSeries.applyMatchResultToTournament(state, tc, res);
            if (tOut && tOut.champion) {
              showToast(`TOURNAMENT CHAMPION: ${tOut.champion}!`);
            } else if (tOut && tOut.stageReady) {
              showToast("Is stage ke saare matches complete! Cups tab me Advance karein.");
            }
          }
          saveState();
          renderAll();
          showToast(res.summary);
          if (HQ.CloudSync) {
            const cfg = HQ.CloudSync.loadLocalConfig();
            if (cfg.autoSync && cfg.token) {
              HQ.CloudSync.pushToGitHub({ state, DB, cfg }).then((r) => {
                if (r.ok) showToast("Auto-Synced to GitHub Cloud!");
              });
            }
          }
        },
        showToast
      });
    }
  }

  function executeQuickMatch() {
    const fmt = document.getElementById("matchFormat").value;
    const oppCode = document.getElementById("matchOpponent").value;
    const venId = document.getElementById("matchVenue").value;
    const teamA = state.countries.find((c) => c.code === "ABR");
    const teamB = state.countries.find((c) => c.code === oppCode);
    const stadium = state.stadiums.find((s) => s.id === venId) || state.stadiums[0];

    if (HQ.LiveMatchUI) { HQ.LiveMatchUI.resetUI(); HQ.LiveMatchUI.openArena(); }
    const allAbr = (state.playersByCountry["ABR"] || []).map(normalizePlayer);
    const fmtAbr = allAbr.filter((p) => p.formats && p.formats[fmt]);
    const fullSquadA = fmtAbr.length ? fmtAbr : allAbr;
    const session = Engine.createLiveSession({
      format: fmt, teamA, teamB,
      squadA: getPlayingXI("ABR", fmt),
      squadB: getPlayingXI(oppCode, fmt),
      fullSquadA,
      stadium
    });
    state.activeLiveMatch = session;
    saveState();
    renderLiveMatch();
    showToast(session.status === "TOSS_DECISION" ? "ABRISTAN won the toss! Bat ya Bowl choose karein." : session.toss);
  }

  function playQuickMatch() {
    const chosenFmt = document.getElementById("matchFormat").value;
    const abrSquad = (state.playersByCountry["ABR"] || []).filter((p) => !p.formats || p.formats[chosenFmt]);
    if (abrSquad.length === 0) {
      openConfirmDialog(
        "ABRISTAN Squad Khali Hai (0 Players)",
        "Abhi ABRISTAN squad me koi player nahi hai. Kya aap temporary Reserve XI ke saath match khelna chahte hain, ya pehle Squads tab me players banayenge?",
        "Play with Reserve XI",
        "btn-gold",
        () => executeQuickMatch()
      );
      return;
    }
    executeQuickMatch();
  }

  function launchSeriesLiveMatch(seriesId, matchIndex) {
    const ser = (state.seriesList || []).find((s) => s.id === seriesId);
    if (!ser || !ser.matches[matchIndex]) return;
    const fm = ser.matches[matchIndex];
    const oppCode = fm.teamA === "ABR" ? fm.teamB : fm.teamA;
    const fmt = ser.format;
    const teamA = state.countries.find((c) => c.code === "ABR");
    const teamB = state.countries.find((c) => c.code === oppCode);
    const stadium = state.stadiums.find((s) => s.id === fm.venueId) || state.stadiums[0];
    const allAbr = (state.playersByCountry["ABR"] || []).map(normalizePlayer);
    const fmtAbr = allAbr.filter((p) => p.formats && p.formats[fmt]);
    const fullSquadA = fmtAbr.length ? fmtAbr : allAbr;

    switchTab("tab-match");
    if (HQ.LiveMatchUI) { HQ.LiveMatchUI.resetUI(); HQ.LiveMatchUI.openArena(); }
    const session = Engine.createLiveSession({
      format: fmt, teamA, teamB,
      squadA: getPlayingXI("ABR", fmt),
      squadB: getPlayingXI(oppCode, fmt),
      fullSquadA,
      stadium,
      seriesContext: { seriesId, matchIndex, seriesName: ser.seriesName }
    });
    state.activeLiveMatch = session;
    saveState();
    renderLiveMatch();
    showToast(`${ser.seriesName} — ${fm.isFinal ? "FINAL" : ("Match " + fm.matchNo)} Live!`);
  }

  function quickSimSeriesMatch(seriesId, matchIndex) {
    const ser = (state.seriesList || []).find((s) => s.id === seriesId);
    if (!ser || !ser.matches[matchIndex] || ser.matches[matchIndex].played) return;
    const fm = ser.matches[matchIndex];
    const teamA = state.countries.find((c) => c.code === fm.teamA);
    const teamB = state.countries.find((c) => c.code === fm.teamB);
    const stadium = state.stadiums.find((s) => s.id === fm.venueId) || state.stadiums[0];

    const res = Engine.simulateMatch({
      format: ser.format, teamA, teamB,
      squadA: getPlayingXI(fm.teamA, ser.format),
      squadB: getPlayingXI(fm.teamB, ser.format),
      stadium
    });
    recordInternationalResult(res);
    const out = HQ.TournamentsSeries ? HQ.TournamentsSeries.applyMatchResultToSeries(state, seriesId, matchIndex, res) : null;
    saveState();
    renderAll();
    if (out && out.seriesCompleted) showToast(`SERIES COMPLETE! Winner: ${out.winnerName} · POTS: ${out.pots}`);
    else if (out && out.finalCreated) showToast("League stage done! Multi-Team GRAND FINAL is ready!");
    else showToast(res.summary);
  }

  function renderSeriesTabWrapper() {
    if (HQ.TournamentsSeries) {
      HQ.TournamentsSeries.renderSeriesTab({
        state, saveState, renderAll, launchSeriesLiveMatch, quickSimSeriesMatch, showToast
      });
    }
  }

  function resolveTournamentFixture(ctx) {
    const isODIWC = ctx.cupKey === "ODIWC";
    const cup = isODIWC ? state.worldCup : (state.tournaments && state.tournaments[ctx.cupKey]);
    if (!cup) return null;
    const hostVenues = state.stadiums.filter((s) => s.countryCode === cup.hostCode);
    const venues = hostVenues.length ? hostVenues : state.stadiums.slice(0, 5);
    let m = null;
    if (ctx.stageType === "GROUP") m = cup.groups[ctx.groupIdx]?.fixtures[ctx.fixIdx];
    else if (ctx.stageType === "SUPER12") m = cup.super12[ctx.groupIdx]?.fixtures[ctx.fixIdx];
    else if (ctx.stageType === "KO") {
      if (ctx.koRound === "qf") m = cup.knockouts.qf[ctx.koIdx];
      else if (ctx.koRound === "sf") m = cup.knockouts.sf[ctx.koIdx];
      else if (ctx.koRound === "bronze") m = cup.knockouts.bronze;
      else if (ctx.koRound === "final") m = cup.knockouts.final;
    }
    if (!m) return null;
    const stadium = state.stadiums.find((s) => s.id === (ctx.stadiumId || m.stadiumId)) || venues[0];
    return { cup, m, stadium, isODIWC, venues };
  }

  function launchTournamentLiveMatch(ctx) {
    const found = resolveTournamentFixture(ctx);
    if (!found || found.m.played || found.m.winner) return;
    const { cup, m, stadium, isODIWC } = found;
    const oppCode = m.a === "ABR" ? m.b : m.a;
    const fmt = cup.format;
    const teamA = state.countries.find((c) => c.code === "ABR");
    const teamB = state.countries.find((c) => c.code === oppCode);
    const allAbr = (state.playersByCountry["ABR"] || []).map(normalizePlayer);
    const fmtAbr = allAbr.filter((p) => p.formats && p.formats[fmt]);
    const fullSquadA = fmtAbr.length ? fmtAbr : allAbr;
    const badge = isODIWC ? ("ODI WC · " + cup.stage) : ((ctx.cupKey || "CUP") + " · " + cup.stage);

    switchTab("tab-match");
    if (HQ.LiveMatchUI) { HQ.LiveMatchUI.resetUI(); HQ.LiveMatchUI.openArena(); }
    const session = Engine.createLiveSession({
      format: fmt, teamA, teamB,
      squadA: getPlayingXI("ABR", fmt),
      squadB: getPlayingXI(oppCode, fmt),
      fullSquadA,
      stadium,
      tournamentContext: { ...ctx, badge }
    });
    state.activeLiveMatch = session;
    saveState();
    renderLiveMatch();
    showToast(`${badge}: ABR vs ${oppCode} Live!`);
  }

  function quickSimTournamentMatch(ctx) {
    const found = resolveTournamentFixture(ctx);
    if (!found || found.m.played || found.m.winner) return;
    const { cup, m, stadium } = found;
    const res = Engine.simulateMatch({
      format: cup.format,
      teamA: state.countries.find((c) => c.code === m.a),
      teamB: state.countries.find((c) => c.code === m.b),
      squadA: getPlayingXI(m.a, cup.format),
      squadB: getPlayingXI(m.b, cup.format),
      stadium
    });
    recordInternationalResult(res);
    const out = HQ.TournamentsSeries ? HQ.TournamentsSeries.applyMatchResultToTournament(state, ctx, res) : null;
    saveState();
    renderAll();
    if (out && out.champion) showToast(`CHAMPION: ${out.champion}!`);
    else showToast(res.summary);
  }

    // ==================== TAB 4: 5-TOURNAMENT HUB (ODI WC, T20 WC, OLYMPICS, ASSOCIATE, CHAMPIONS) ====================
  function renderWorldCupTab() {
    if (HQ.TournamentsSeries) HQ.TournamentsSeries.ensureV14State(state);
    const activeCup = state.activeTournamentTab || "ODIWC";
    document.querySelectorAll("#tournamentHubPills .pill").forEach((p) => {
      p.classList.toggle("active", p.dataset.cup === activeCup);
    });
    const odiPanel = document.getElementById("odiWorldCupPanel");
    const extPanel = document.getElementById("extraTournamentBox");
    if (odiPanel && extPanel) {
      if (activeCup === "ODIWC") {
        odiPanel.style.display = "block";
        extPanel.style.display = "none";
      } else {
        odiPanel.style.display = "none";
        extPanel.style.display = "block";
        if (HQ.TournamentsSeries) {
          HQ.TournamentsSeries.renderExtraTournamentPanel({
            state, cupKey: activeCup, getPlayingXI, recordInternationalResult, saveState, renderAll, launchTournamentLiveMatch, quickSimTournamentMatch, showToast
          });
        }
        return;
      }
    }
    const hostSel = document.getElementById("wcHostSelect");
    const exSel = document.getElementById("wcExcludeSelect");
    if (!hostSel.options.length) {
      state.countries.forEach((c) => {
        const o1 = document.createElement("option");
        o1.value = c.code; o1.textContent = `${c.name} (${state.stadiums.filter((s) => s.countryCode === c.code).length} Venues)`;
        hostSel.appendChild(o1);
        const o2 = document.createElement("option");
        o2.value = c.code; o2.textContent = `${c.name} (${c.code})`;
        exSel.appendChild(o2);
      });
    }
    hostSel.value = state.wcHostCode;
    exSel.value = state.wcExcludedCode;

    const wc = state.worldCup;
    const hostName = state.countries.find((c) => c.code === wc.hostCode)?.name || wc.hostCode;
    const hostVenues = state.stadiums.filter((s) => s.countryCode === wc.hostCode);
    document.getElementById("wcStageBadge").textContent = `Host: ${hostName} · Stage: ${wc.stage} (${wc.format})`;

    // Live ABRISTAN Fixtures Box (Play Live / Quick Sim!)
    const odiFixEl = document.getElementById("odiWcFixturesCard");
    if (odiFixEl && HQ.TournamentsSeries && wc.stage !== "COMPLETED") {
      odiFixEl.innerHTML = HQ.TournamentsSeries.buildAbrFixtureRowsHTML({ cupKey: "ODIWC", cup: wc, venues: hostVenues.length ? hostVenues : state.stadiums.slice(0, 5), state });
      odiFixEl.querySelectorAll(".t-play-live").forEach((btn) => {
        btn.onclick = () => launchTournamentLiveMatch({
          cupKey: "ODIWC", stageType: btn.dataset.st,
          groupIdx: btn.dataset.gi !== undefined ? Number(btn.dataset.gi) : -1,
          fixIdx: btn.dataset.fi !== undefined ? Number(btn.dataset.fi) : -1,
          koRound: btn.dataset.kr || "",
          koIdx: btn.dataset.ki !== undefined ? Number(btn.dataset.ki) : -1,
          stadiumId: btn.dataset.sid || ""
        });
      });
      odiFixEl.querySelectorAll(".t-quick-sim").forEach((btn) => {
        btn.onclick = () => quickSimTournamentMatch({
          cupKey: "ODIWC", stageType: btn.dataset.st,
          groupIdx: btn.dataset.gi !== undefined ? Number(btn.dataset.gi) : -1,
          fixIdx: btn.dataset.fi !== undefined ? Number(btn.dataset.fi) : -1,
          koRound: btn.dataset.kr || "",
          koIdx: btn.dataset.ki !== undefined ? Number(btn.dataset.ki) : -1,
          stadiumId: btn.dataset.sid || ""
        });
      });
    } else if (odiFixEl) {
      odiFixEl.innerHTML = "";
    }

    const isOdiGrp = (wc.stage === "GROUP_STAGE" || wc.stage === "SUPER_12");
    const odiGrpList = wc.stage === "SUPER_12" ? wc.super12 : wc.groups;
    const odiDoneAll = isOdiGrp
      ? odiGrpList.every((g) => g.fixtures.every((f) => f.played))
      : (wc.stage === "QUARTER_FINALS" ? wc.knockouts.qf.every((m) => !!m.winner)
         : wc.stage === "SEMI_FINALS" ? wc.knockouts.sf.every((m) => !!m.winner) : false);
    const btnPromWC = document.getElementById("btnPromoteODIWC");
    if (btnPromWC) btnPromWC.style.display = (odiDoneAll && wc.stage !== "FINAL" && wc.stage !== "COMPLETED") ? "inline-flex" : "none";
    const btnAiWC = document.getElementById("btnSimAiOnlyWC");
    if (btnAiWC) btnAiWC.style.display = isOdiGrp ? "inline-flex" : "none";

    // Host Stadiums Strip + Records
    document.getElementById("wcHostVenuesBody").innerHTML = hostVenues.map((v) => `
      <tr>
        <td><b>${v.name}</b></td><td>${v.city}</td><td>${v.records.matches}</td>
        <td>${v.records.highestTotal} (${v.records.highestTeam})</td><td>${v.records.topScorer}</td>
      </tr>
    `).join("");

    // Stage 1: 4 Groups of 6 (Top 3 Qualify, Bottom 3 Out)
    document.getElementById("wcGroupsGrid").innerHTML = wc.groups.map((g) => {
      const sorted = [...g.table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
      return `
        <div class="group-card">
          <h4>${g.name} <span class="muted">(Top 3 -> Super 12 · 3 Out)</span></h4>
          <table>
            <thead><tr><th>#</th><th>Team</th><th>P</th><th>W</th><th>Pts</th><th>NRR</th></tr></thead>
            <tbody>
              ${sorted.map((t, i) => `
                <tr class="${i < 3 ? "qual-row" : "elim-row"} ${t.isUser ? "host-row" : ""}">
                  <td>${i + 1}</td>
                  <td><b class="${t.isUser ? "gold" : t.isHost ? "blue" : ""}">${t.code}</b>${t.isHost ? " (H)" : ""}</td>
                  <td>${t.p}</td><td>${t.w}</td><td><b>${t.pts}</b></td><td>${t.nrr >= 0 ? "+" : ""}${t.nrr.toFixed(2)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    }).join("");

    // Stage 2: Super 12 (4 Groups of 3 -> Top 2 Qualify, 1 Out)
    const s12Box = document.getElementById("wcSuper12Grid");
    if (!wc.super12.length) {
      s12Box.innerHTML = `<div class="muted">Group Stage ke baad Top 3 har group se Super 12 (4 Groups × 3 Teams) me jayenge.</div>`;
    } else {
      s12Box.innerHTML = wc.super12.map((g) => {
        const sorted = [...g.table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
        return `
          <div class="group-card">
            <h4>${g.name} <span class="muted">(Top 2 -> QF · 1 Out)</span></h4>
            <table>
              <thead><tr><th>#</th><th>Team</th><th>P</th><th>W</th><th>Pts</th><th>NRR</th></tr></thead>
              <tbody>
                ${sorted.map((t, i) => `
                  <tr class="${i < 2 ? "qual-row" : "elim-row"} ${t.isUser ? "host-row" : ""}">
                    <td>${i + 1}</td><td><b>${t.code}</b></td><td>${t.p}</td><td>${t.w}</td><td><b>${t.pts}</b></td><td>${t.nrr >= 0 ? "+" : ""}${t.nrr.toFixed(2)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        `;
      }).join("");
    }

    // Stage 3: Knockouts (QF -> SF -> Final)
    const koBox = document.getElementById("wcKnockoutsBox");
    const renderKO = (title, list) => !list || !list.length ? "" : `
      <div style="margin-top:9px;"><b class="gold">${title}</b>
        <div class="ko-grid">${list.map((m) => `
          <div class="ko-match">
            <div><b>${m.a}</b> vs <b>${m.b}</b></div>
            <div class="muted" style="margin-top:2px;">${m.venue}</div>
            <div class="green" style="margin-top:3px;font-weight:700;">${m.winner ? "Winner: " + m.winner : "Scheduled"}</div>
          </div>
        `).join("")}</div>
      </div>
    `;
    koBox.innerHTML = `
      ${wc.champion ? `<div style="background:var(--gold-soft);border:1px solid var(--gold);padding:11px;border-radius:10px;text-align:center;font-weight:800;color:var(--gold);margin-bottom:8px;">WORLD CUP CHAMPION: ${wc.champion}</div>` : ""}
      ${renderKO("Quarter-Finals (8 Teams -> 4 Winners)", wc.knockouts.qf)}
      ${renderKO("Semi-Finals (4 Teams -> 2 Winners)", wc.knockouts.sf)}
      ${wc.knockouts.final ? renderKO("Grand Final", [wc.knockouts.final]) : ""}
      ${!wc.knockouts.qf.length ? `<div class="muted">Super 12 complete hone ke baad Quarter-Finals, Semi-Finals aur Final unlock honge.</div>` : ""}
    `;
  }

  function simWCGroupSet(groupList, fmt, hostVenues) {
    let vCounter = 0;
    groupList.forEach((g) => {
      g.fixtures.forEach((f) => {
        if (f.played) return;
        const st = (hostVenues.length ? hostVenues : state.stadiums)[vCounter++ % Math.max(1, hostVenues.length || state.stadiums.length)];
        const tA = state.countries.find((c) => c.code === f.a);
        const tB = state.countries.find((c) => c.code === f.b);
        const res = Engine.simulateMatch({ format: fmt, teamA: tA, teamB: tB, squadA: getPlayingXI(f.a, fmt), squadB: getPlayingXI(f.b, fmt), stadium: st });
        f.played = true;
        recordInternationalResult(res);

        const rA = g.table.find((x) => x.code === f.a);
        const rB = g.table.find((x) => x.code === f.b);
        const iA = res.innings.find((i) => i.team === tA.name) || res.innings[0];
        const iB = res.innings.find((i) => i.team === tB.name) || res.innings[1];

        rA.p++; rB.p++;
        rA.rf += iA.runs; rA.of += Math.max(1, iA.balls / 6); rA.ra += iB.runs; rA.oa += Math.max(1, iB.balls / 6);
        rB.rf += iB.runs; rB.of += Math.max(1, iB.balls / 6); rB.ra += iA.runs; rB.oa += Math.max(1, iA.balls / 6);
        if (res.winner.code === f.a) { rA.w++; rA.pts += 2; rB.l++; }
        else { rB.w++; rB.pts += 2; rA.l++; }
        rA.nrr = (rA.rf / rA.of) - (rA.ra / rA.oa);
        rB.nrr = (rB.rf / rB.of) - (rB.ra / rB.oa);
      });
    });
  }

  function advanceWorldCup() {
    const wc = state.worldCup;
    const hostVenues = state.stadiums.filter((s) => s.countryCode === wc.hostCode);

    if (wc.stage === "GROUP_STAGE") {
      simWCGroupSet(wc.groups, wc.format, hostVenues);
      // Top 3 from each of 4 groups = 12 teams -> Split into 4 Super 12 groups of 3
      const q12 = [];
      wc.groups.forEach((g) => {
        const s = [...g.table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
        q12.push(s[0], s[1], s[2]);
      });
      const sNames = ["Super 12 — Group 1", "Super 12 — Group 2", "Super 12 — Group 3", "Super 12 — Group 4"];
      wc.super12 = sNames.map((name, idx) => {
        const members = [q12[idx], q12[idx + 4], q12[idx + 8]];
        const table = members.map((t) => ({
          code: t.code, name: t.name, isHost: t.isHost, isUser: t.isUser,
          p: 0, w: 0, l: 0, pts: 0, rf: 0, of: 0, ra: 0, oa: 0, nrr: 0
        }));
        const fixtures = [
          { a: members[0].code, b: members[1].code, played: false },
          { a: members[1].code, b: members[2].code, played: false },
          { a: members[0].code, b: members[2].code, played: false }
        ];
        return { name, table, fixtures };
      });
      wc.stage = "SUPER_12";
      showToast("Group Stage done! 12 teams advance to Super 12 (4×3).");
    } else if (wc.stage === "SUPER_12") {
      simWCGroupSet(wc.super12, wc.format, hostVenues);
      // Top 2 from each of 4 Super 12 groups = 8 teams -> Quarter-Finals
      const top2 = wc.super12.map((g) => [...g.table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr).slice(0, 2));
      const pairings = [
        [top2[0][0].code, top2[1][1].code],
        [top2[1][0].code, top2[0][1].code],
        [top2[2][0].code, top2[3][1].code],
        [top2[3][0].code, top2[2][1].code]
      ];
      wc.knockouts.qf = pairings.map(([a, b], i) => {
        const st = hostVenues[(i + 1) % hostVenues.length];
        return { a, b, stadiumId: st.id, venue: `${st.name}, ${st.city}`, winner: null };
      });
      wc.stage = "QUARTER_FINALS";
      showToast("Super 12 done! 8 teams reach Quarter-Finals.");
    } else if (wc.stage === "QUARTER_FINALS") {
      const winners = wc.knockouts.qf.map((m) => {
        if (m.winner) return m.winner;
        const st = state.stadiums.find((s) => s.id === m.stadiumId) || hostVenues[0];
        const res = Engine.simulateMatch({
          format: wc.format,
          teamA: state.countries.find((c) => c.code === m.a),
          teamB: state.countries.find((c) => c.code === m.b),
          squadA: getPlayingXI(m.a, wc.format), squadB: getPlayingXI(m.b, wc.format), stadium: st
        });
        recordInternationalResult(res);
        m.winner = res.winner.code;
        m.summary = res.summary;
        return res.winner.code;
      });
      wc.knockouts.sf = [
        { a: winners[0], b: winners[1], stadiumId: hostVenues[1 % hostVenues.length].id, venue: `${hostVenues[1 % hostVenues.length].name}, ${hostVenues[1 % hostVenues.length].city}`, winner: null },
        { a: winners[2], b: winners[3], stadiumId: hostVenues[2 % hostVenues.length].id, venue: `${hostVenues[2 % hostVenues.length].name}, ${hostVenues[2 % hostVenues.length].city}`, winner: null }
      ];
      wc.stage = "SEMI_FINALS";
      showToast("Quarter-Finals complete! Semi-Finals ready.");
    } else if (wc.stage === "SEMI_FINALS") {
      const winners = wc.knockouts.sf.map((m) => {
        if (m.winner) return m.winner;
        const st = state.stadiums.find((s) => s.id === m.stadiumId) || hostVenues[0];
        const res = Engine.simulateMatch({
          format: wc.format,
          teamA: state.countries.find((c) => c.code === m.a),
          teamB: state.countries.find((c) => c.code === m.b),
          squadA: getPlayingXI(m.a, wc.format), squadB: getPlayingXI(m.b, wc.format), stadium: st
        });
        recordInternationalResult(res);
        m.winner = res.winner.code;
        m.summary = res.summary;
        return res.winner.code;
      });
      const finalSt = hostVenues[0];
      wc.knockouts.final = { a: winners[0], b: winners[1], stadiumId: finalSt.id, venue: `${finalSt.name}, ${finalSt.city}`, winner: null };
      wc.stage = "FINAL";
      showToast(`Grand Final set at ${finalSt.name}!`);
    } else if (wc.stage === "FINAL") {
      const f = wc.knockouts.final;
      if (f.winner) { wc.stage = "COMPLETED"; saveState(); renderAll(); return; }
      const st = state.stadiums.find((s) => s.id === f.stadiumId) || hostVenues[0];
      const res = Engine.simulateMatch({
        format: wc.format,
        teamA: state.countries.find((c) => c.code === f.a),
        teamB: state.countries.find((c) => c.code === f.b),
        squadA: getPlayingXI(f.a, wc.format), squadB: getPlayingXI(f.b, wc.format), stadium: st
      });
      recordInternationalResult(res);
      f.winner = res.winner.code;
      wc.champion = res.winner.name;
      wc.stage = "COMPLETED";
      if (HQ.TournamentsSeries) {
        HQ.TournamentsSeries.awardTrophy(state, {
          title: `ICC ${wc.format} World Cup`,
          category: "World Cup",
          format: wc.format,
          medal: "TROPHY",
          winnerCode: res.winner.code,
          winnerName: res.winner.name,
          prizeMillions: 80,
          details: `Host: ${wc.hostCode} · 24-Team Edition`
        });
      }
      showToast(`WORLD CUP CHAMPION: ${res.winner.name}!`);
    }

    saveState();
    renderAll();
  }

  // ==================== TAB 3: DEDICATED ACL T10 (POINT 1) ====================
  function renderACLTab() {
    document.querySelectorAll("#aclSubPills .pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.sub === state.activeACLSubTab);
    });
    const acl = state.acl;
    const teamSel = document.getElementById("aclUserTeamSelect");
    if (!teamSel.options.length) {
      acl.teams.forEach((t) => {
        const o = document.createElement("option");
        o.value = t.id; o.textContent = `${t.name} (${t.city})`;
        teamSel.appendChild(o);
      });
    }
    teamSel.value = acl.userTeamId;

    const container = document.getElementById("aclContentBox");
    const userTeam = acl.teams.find((t) => t.id === acl.userTeamId);

    if (state.activeACLSubTab === "AUCTION") {
      const curP = acl.auctionPool[acl.auctionIdx];
      container.innerHTML = curP ? `
        <div class="auction-stage">
          <div class="muted">LIVE ACL T10 AUCTION · Lot #${acl.auctionIdx + 1}/${acl.auctionPool.length}</div>
          <h2 style="margin:6px 0;color:#fff;">${curP.name} <span class="gold">(${curP.countryCode})</span></h2>
          <div class="muted">${curP.role} · BAT ${curP.batSkill} · BOWL ${curP.bowlSkill} · Base: ${curP.basePrice}M</div>
          <div style="margin:10px 0;font-size:1.15rem;font-weight:800;" class="gold">
            Current Bid: ${acl.currentBid}M Dinar (${acl.highestBidderId ? acl.teams.find((x) => x.id === acl.highestBidderId).name : "Opening"})
          </div>
          <div class="muted" style="margin-bottom:10px;">Your Franchise (${userTeam.name}) Purse: <b class="green">${userTeam.budget}M</b> · Squad: ${userTeam.squad.length}</div>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
            <button class="btn btn-gold" id="btnAclBid">+2M Bid (${userTeam.name})</button>
            <button class="btn btn-primary" id="btnAclAiBid">AI Bid / Hammer</button>
            <button class="btn" id="btnAclAutoAuction">Auto-Finish Auction</button>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Franchise</th><th>Purse Left</th><th>Players Bought</th><th>Rating</th></tr></thead>
            <tbody>
              ${acl.teams.map((t) => `
                <tr class="${t.id === acl.userTeamId ? "host-row" : ""}">
                  <td><b>${t.name}</b></td><td>${t.budget}M</td><td>${t.squad.length}</td><td>${t.rating}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      ` : `<div class="muted" style="text-align:center;padding:16px;">Auction Complete! Schedule tab me jakar ACL T10 matches khelein. <br/><br/><button class="btn btn-gold" id="btnAclResetSeason">Start New ACL Season & Auction</button></div>`;

      if (curP) {
        document.getElementById("btnAclBid").onclick = () => {
          const next = acl.highestBidderId ? acl.currentBid + 2 : curP.basePrice;
          if (userTeam.budget < next) return showToast("Budget kam hai!");
          acl.currentBid = next;
          acl.highestBidderId = userTeam.id;
          // 50% chance an AI franchise counter-bids
          const ai = acl.teams.filter((t) => t.id !== userTeam.id && t.budget >= next + 2);
          if (ai.length && Math.random() < 0.45 && next < curP.basePrice + 14) {
            const pick = ai[Math.floor(Math.random() * ai.length)];
            acl.currentBid = next + 2;
            acl.highestBidderId = pick.id;
            showToast(`${pick.name} counter-bid ${acl.currentBid}M!`);
          }
          saveState(); renderACLTab();
        };
        document.getElementById("btnAclAiBid").onclick = () => {
          let winnerId = acl.highestBidderId;
          let price = acl.currentBid;
          if (!winnerId) {
            const ai = acl.teams.filter((t) => t.id !== userTeam.id && t.budget >= curP.basePrice);
            if (ai.length) {
              winnerId = ai[Math.floor(Math.random() * ai.length)].id;
              price = curP.basePrice;
            }
          }
          if (winnerId) {
            const wt = acl.teams.find((t) => t.id === winnerId);
            wt.budget = Math.max(0, wt.budget - price);
            wt.squad.push({ ...curP, price });
            wt.rating = Math.min(96, wt.rating + (curP.batSkill > 84 || curP.bowlSkill > 84 ? 1 : 0));
            curP.soldTo = wt.name; curP.soldPrice = price;
            showToast(`SOLD! ${curP.name} -> ${wt.name} (${price}M)`);
          } else {
            showToast(`UNSOLD: ${curP.name}`);
          }
          acl.auctionIdx++;
          const nxt = acl.auctionPool[acl.auctionIdx];
          acl.currentBid = nxt ? nxt.basePrice : 2;
          acl.highestBidderId = null;
          saveState(); renderACLTab();
        };
        document.getElementById("btnAclAutoAuction").onclick = () => {
          while (acl.auctionIdx < acl.auctionPool.length) {
            const p = acl.auctionPool[acl.auctionIdx];
            const elig = acl.teams.filter((t) => t.budget >= p.basePrice).sort((a, b) => a.squad.length - b.squad.length);
            if (elig.length) {
              const wt = elig[0];
              wt.budget -= p.basePrice;
              wt.squad.push({ ...p, price: p.basePrice });
            }
            acl.auctionIdx++;
          }
          saveState(); renderACLTab();
          showToast("All remaining auction lots completed!");
        };
      } else {
        document.getElementById("btnAclResetSeason").onclick = () => {
          const prevRec = state.acl.records;
          state.acl = makeACLState(HQ.DEFAULT_ACL_TEAMS);
          state.acl.auctionPool = buildAuctionPool(state.playersByCountry);
          state.acl.records = prevRec;
          saveState(); renderACLTab();
          showToast("New ACL T10 Season & Auction ready!");
        };
      }
    } else if (state.activeACLSubTab === "SCHEDULE") {
      const rem = acl.schedule.filter((m) => !m.played);
      container.innerHTML = `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <button class="btn btn-gold" id="btnAclNextMatch">Play Next ACL T10 Match (${rem.length} left)</button>
          <button class="btn btn-primary" id="btnAclSimAll">Simulate Full Season</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Match</th><th>Teams</th><th>Result</th></tr></thead>
            <tbody>
              ${acl.schedule.slice(0, 45).map((m) => {
                const tA = acl.teams.find((x) => x.id === m.a);
                const tB = acl.teams.find((x) => x.id === m.b);
                return `<tr><td>${m.id}</td><td><b>${tA.name}</b> vs <b>${tB.name}</b></td><td>${m.played ? `<span class="green">${m.result}</span>` : `<span class="muted">Upcoming</span>`}</td></tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      `;
      document.getElementById("btnAclNextMatch").onclick = () => { playACLMatches(1); };
      document.getElementById("btnAclSimAll").onclick = () => { playACLMatches(999); };
    } else if (state.activeACLSubTab === "TABLE") {
      const sorted = [...acl.table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
      container.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Rank</th><th>Franchise</th><th>City</th><th>P</th><th>W</th><th>L</th><th>Pts</th><th>NRR</th></tr></thead>
            <tbody>
              ${sorted.map((t, i) => `
                <tr class="${i < 4 ? "qual-row" : ""} ${t.id === acl.userTeamId ? "host-row" : ""}">
                  <td><b>#${i + 1}</b></td><td><b>${t.name}</b></td><td>${t.city}</td>
                  <td>${t.p}</td><td>${t.w}</td><td>${t.l}</td><td><b>${t.pts}</b></td>
                  <td>${t.nrr >= 0 ? "+" : ""}${t.nrr.toFixed(2)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    } else {
      // ACL RECORDS
      const topR = Object.entries(acl.records.topScorers).sort((a, b) => b[1] - a[1]).slice(0, 8);
      const topW = Object.entries(acl.records.topWicketTakers).sort((a, b) => b[1] - a[1]).slice(0, 8);
      container.innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-box"><div class="k-label">ACL Champions</div><div class="k-val gold">${acl.records.champions.length ? acl.records.champions[0] : "None Yet"}</div></div>
          <div class="kpi-box"><div class="k-label">Highest T10 Score</div><div class="k-val">${acl.records.highestTeamScore}</div></div>
        </div>
        <div class="row-2">
          <div class="table-wrap">
            <div class="gold" style="font-size:0.78rem;font-weight:700;margin-bottom:4px;">Most ACL Runs</div>
            <table><thead><tr><th>Player</th><th>Runs</th></tr></thead><tbody>
              ${topR.length ? topR.map(([n, r]) => `<tr><td>${n}</td><td><b>${r}</b></td></tr>`).join("") : `<tr><td colspan="2" class="muted">Play ACL matches</td></tr>`}
            </tbody></table>
          </div>
          <div class="table-wrap">
            <div class="gold" style="font-size:0.78rem;font-weight:700;margin-bottom:4px;">Most ACL Wickets</div>
            <table><thead><tr><th>Player</th><th>Wkts</th></tr></thead><tbody>
              ${topW.length ? topW.map(([n, w]) => `<tr><td>${n}</td><td><b>${w}</b></td></tr>`).join("") : `<tr><td colspan="2" class="muted">Play ACL matches</td></tr>`}
            </tbody></table>
          </div>
        </div>
      `;
    }
  }

  function playACLMatches(count) {
    const acl = state.acl;
    const abrVenues = state.stadiums.filter((s) => s.countryCode === "ABR");
    let playedNow = 0;

    for (const m of acl.schedule) {
      if (m.played) continue;
      if (playedNow >= count) break;
      const tA = acl.teams.find((x) => x.id === m.a);
      const tB = acl.teams.find((x) => x.id === m.b);
      const st = abrVenues[playedNow % abrVenues.length];

      const makeSq = (tm) => {
        const base = tm.squad.length ? tm.squad.map((p) => ({ id: p.id, fullName: p.name, batSkill: p.batSkill, bowlSkill: p.bowlSkill, career: {} })) : [];
        while (base.length < 11) {
          base.push({ id: `${tm.id}_P${base.length}`, fullName: `${tm.name.split(" ")[0]} Star ${base.length + 1}`, batSkill: tm.rating - (base.length > 6 ? 12 : 0), bowlSkill: tm.rating - (base.length < 5 ? 14 : 0), career: {} });
        }
        return base;
      };

      const res = Engine.simulateMatch({
        format: "T10",
        teamA: { code: tA.id, name: tA.name },
        teamB: { code: tB.id, name: tB.name },
        squadA: makeSq(tA), squadB: makeSq(tB), stadium: st
      });

      m.played = true;
      m.result = res.summary;
      playedNow++;

      const rowA = acl.table.find((x) => x.id === tA.id);
      const rowB = acl.table.find((x) => x.id === tB.id);
      const iA = res.innings.find((i) => i.team === tA.name) || res.innings[0];
      const iB = res.innings.find((i) => i.team === tB.name) || res.innings[1];
      rowA.p++; rowB.p++;
      rowA.rf += iA.runs; rowA.ra += iB.runs;
      rowB.rf += iB.runs; rowB.ra += iA.runs;
      if (res.winner.code === tA.id) { rowA.w++; rowA.pts += 2; rowB.l++; }
      else { rowB.w++; rowB.pts += 2; rowA.l++; }
      rowA.nrr = (rowA.rf - rowA.ra) / (rowA.p * 10);
      rowB.nrr = (rowB.rf - rowB.ra) / (rowB.p * 10);

      res.innings.forEach((inn) => {
        const prevH = parseInt((acl.records.highestTeamScore || "0/0").split("/")[0], 10) || 0;
        if (inn.runs > prevH) acl.records.highestTeamScore = `${inn.runs}/${inn.wickets} (${inn.team})`;
        inn.batters.forEach((b) => { if (b.runs > 0) acl.records.topScorers[b.name] = (acl.records.topScorers[b.name] || 0) + b.runs; });
        inn.bowlers.forEach((bw) => { if (bw.wickets > 0) acl.records.topWicketTakers[bw.name] = (acl.records.topWicketTakers[bw.name] || 0) + bw.wickets; });
      });
    }

    if (acl.schedule.every((x) => x.played)) {
      const champ = [...acl.table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr)[0];
      if (!acl.records.champions.includes(champ.name)) acl.records.champions.unshift(champ.name);
      showToast(`ACL T10 Season Complete! Champion: ${champ.name}`);
    } else if (playedNow > 0) {
      showToast(`Simulated ${playedNow} ACL T10 match(es)!`);
    }
    saveState(); renderACLTab();
  }

  // ==================== TAB 4: DEDICATED RANKINGS (POINT 1 & 7) ====================
  function renderRankingsTab() {
    document.querySelectorAll("#rankPills .pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.format === state.activeRankFormat);
    });
    const fmt = state.activeRankFormat;
    const sorted = [...state.countries].sort((a, b) => b.ratings[fmt] - a.ratings[fmt]);
    document.getElementById("rankingsBody").innerHTML = sorted.map((c, i) => `
      <tr class="${c.code === "ABR" ? "host-row" : ""}">
        <td><b>#${i + 1}</b></td>
        <td><b class="${c.code === "ABR" ? "gold" : ""}">${c.name}</b> (${c.code})</td>
        <td>${c.tier}</td>
        <td><b>${c.ratings[fmt]}</b></td>
      </tr>
    `).join("");

    // Top 10 Batters & Bowlers in selected format
    const allP = Object.values(state.playersByCountry).flat();
    const topBat = [...allP].sort((a, b) => (b.career[fmt].runs + b.batSkill * 12) - (a.career[fmt].runs + a.batSkill * 12)).slice(0, 10);
    const topBowl = [...allP].sort((a, b) => (b.career[fmt].wickets * 10 + b.bowlSkill * 8) - (a.career[fmt].wickets * 10 + a.bowlSkill * 8)).slice(0, 10);

    document.getElementById("topBatRankBody").innerHTML = topBat.map((p, i) => `
      <tr class="${p.countryCode === "ABR" ? "host-row" : ""}"><td>#${i + 1}</td><td><b>${p.fullName}</b> (${p.countryCode})</td><td>${p.career[fmt].runs}</td><td>${p.batSkill}</td></tr>
    `).join("");
    document.getElementById("topBowlRankBody").innerHTML = topBowl.map((p, i) => `
      <tr class="${p.countryCode === "ABR" ? "host-row" : ""}"><td>#${i + 1}</td><td><b>${p.fullName}</b> (${p.countryCode})</td><td>${p.career[fmt].wickets}</td><td>${p.bowlSkill}</td></tr>
    `).join("");
  }

  // ==================== TAB 5: DEDICATED UNIVERSAL RECORD BOOK (POINT 2 & 6) ====================
  function renderRecordsTab() {
    document.querySelectorAll("#recSubPills .pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.sub === state.activeRecSubTab);
    });
    const box = document.getElementById("recordsContentBox");

    if (state.activeRecSubTab === "CAREER") {
      const fmt = state.activeRecFormat;
      const cFilter = state.activeRecCountry;
      const list = cFilter === "ALL"
        ? Object.values(state.playersByCountry).flat()
        : (state.playersByCountry[cFilter] || []);
      const sorted = [...list].sort((a, b) => b.career[fmt].runs - a.career[fmt].runs).slice(0, 60);

      box.innerHTML = `
        <div class="form-grid">
          <div class="field">
            <label>Format (Separate Stats)</label>
            <select id="recFmtSel">
              <option value="TEST" ${fmt === "TEST" ? "selected" : ""}>TEST Career</option>
              <option value="ODI" ${fmt === "ODI" ? "selected" : ""}>ODI Career</option>
              <option value="T20I" ${fmt === "T20I" ? "selected" : ""}>T20I Career</option>
            </select>
          </div>
          <div class="field">
            <label>Team Filter</label>
            <select id="recCountrySel">
              <option value="ALL" ${cFilter === "ALL" ? "selected" : ""}>All 25 Countries</option>
              ${state.countries.map((c) => `<option value="${c.code}" ${cFilter === c.code ? "selected" : ""}>${c.name} (${c.code})</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Player</th><th>Team</th><th>M</th><th>Runs</th><th>HS</th><th>50s/100s</th><th>Wkts</th><th>Best</th></tr></thead>
            <tbody>
              ${sorted.map((p) => {
                const st = p.career[fmt];
                return `<tr class="${p.countryCode === "ABR" ? "host-row" : ""}">
                  <td><b>${p.fullName}</b></td><td>${p.countryCode}</td><td>${Math.floor(st.matches)}</td>
                  <td><b>${st.runs}</b></td><td>${st.hs}</td><td>${st.fifties}/${st.hundreds}</td>
                  <td><b>${st.wickets}</b></td><td>${st.bestW}/${st.bestR}</td>
                </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      `;
      document.getElementById("recFmtSel").onchange = (e) => { state.activeRecFormat = e.target.value; renderRecordsTab(); };
      document.getElementById("recCountrySel").onchange = (e) => { state.activeRecCountry = e.target.value; renderRecordsTab(); };
    } else if (state.activeRecSubTab === "H2H") {
      const entries = Object.values(state.h2h);
      box.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Format</th><th>Matchup</th><th>Played</th><th>Team 1 Wins</th><th>Team 2 Wins</th><th>Draw/Tie</th></tr></thead>
            <tbody>
              ${entries.length ? entries.map((h) => `
                <tr><td><b>${h.format}</b></td><td>${h.team1} vs ${h.team2}</td><td>${h.p}</td><td>${h.team1}: <b>${h.w1}</b></td><td>${h.team2}: <b>${h.w2}</b></td><td>${h.d}</td></tr>
              `).join("") : `<tr><td colspan="6" class="muted">Play international or World Cup matches to build Head-to-Head records.</td></tr>`}
            </tbody>
          </table>
        </div>
      `;
    } else if (state.activeRecSubTab === "STADIUMS") {
      const played = [...state.stadiums].sort((a, b) => b.records.matches - a.records.matches);
      box.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Stadium</th><th>City</th><th>Country</th><th>Matches</th><th>Highest Total</th><th>Top Scorer</th></tr></thead>
            <tbody>
              ${played.slice(0, 40).map((s) => `
                <tr><td><b>${s.name}</b></td><td>${s.city}</td><td>${s.countryCode}</td><td>${s.records.matches}</td><td>${s.records.highestTotal} (${s.records.highestTeam})</td><td>${s.records.topScorer}</td></tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    } else {
      box.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Format</th><th>Match</th><th>Venue</th><th>Result</th></tr></thead>
            <tbody>
              ${state.history.length ? state.history.map((h) => `
                <tr><td><b>${h.format}</b></td><td>${h.match}</td><td>${h.venue}</td><td>${h.result}</td></tr>
              `).join("") : `<tr><td colspan="4" class="muted">No international matches recorded yet.</td></tr>`}
            </tbody>
          </table>
        </div>
      `;
    }
  }

  // ==================== TAB 6: 3-FORMAT SQUADS (TEST / ODI / T20I) & FRONT/BACK PHOTOS ====================
  async function renderPlayersTab() {
    const sel = document.getElementById("squadCountrySelect");
    if (!sel.options.length) {
      state.countries.forEach((c) => {
        const o = document.createElement("option");
        o.value = c.code; o.textContent = `${c.name} (${c.code})`;
        sel.appendChild(o);
      });
    }
    sel.value = state.activeSquadCountry;

    if (!state.activeSquadXIView) state.activeSquadXIView = "XI";

    document.querySelectorAll("#squadFormatPills .pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.format === state.activeSquadFormat);
    });
    document.querySelectorAll("#squadXITabs .squad-xi-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.xiview === state.activeSquadXIView);
    });

    const cc = state.activeSquadCountry;
    const allList = (state.playersByCountry[cc] || []).map(normalizePlayer);
    const countryName = state.countries.find((c) => c.code === cc)?.name || cc;

    const testList = allList.filter((p) => p.formats.TEST);
    const odiList  = allList.filter((p) => p.formats.ODI);
    const t20List  = allList.filter((p) => p.formats.T20I);

    // Update live counts on the 2 Squad Tabs (Playing XI vs Out of XI / Bench)
    const countFmt = state.activeSquadFormat === "ALL" ? "ODI" : state.activeSquadFormat;
    const countPool = allList.filter((p) => p.formats[countFmt]);
    const tabXICnt = countPool.filter((p) => p.xiByFormat[countFmt]).length;
    const tabBenchCnt = countPool.length - tabXICnt;
    document.getElementById("tabBtnPlayingXI").textContent = `Playing XI (${tabXICnt}/11${state.activeSquadFormat === "ALL" ? " ODI" : ""})`;
    document.getElementById("tabBtnBench").textContent = `Out of XI / Bench (${tabBenchCnt}${state.activeSquadFormat === "ALL" ? " ODI" : ""})`;

    document.getElementById("squadCountText").innerHTML =
      `<b>${countryName}</b> · TEST: <b class="gold">${testList.length}</b> · ODI: <b class="blue">${odiList.length}</b> · T20I: <b class="green">${t20List.length}</b>`;

    const delBtn = document.getElementById("btnDeleteAllSquad");
    delBtn.textContent = state.activeSquadFormat === "ALL"
      ? "Delete All Squad"
      : `Clear ${state.activeSquadFormat} Squad`;

    const container = document.getElementById("squadSectionsContainer");
    container.innerHTML = "";

    const formatsToRender = state.activeSquadFormat === "ALL"
      ? ["TEST", "ODI", "T20I"]
      : [state.activeSquadFormat];

    const sectionMeta = {
      TEST: { title: "TEST Format", sub: "White Kit" },
      ODI:  { title: "ODI Format",  sub: "Blue & Gold Kit" },
      T20I: { title: "T20I Format", sub: "Blue & Green Kit" }
    };

    if (state.activeSquadXIView === "NETS") {
      if (HQ.TrainingNets) {
        HQ.TrainingNets.render({
          container,
          state,
          saveState,
          showToast,
          onAfterUpdate: () => {
            updateHeader();
          }
        });
      }
      return;
    }
    if (HQ.TrainingNets) HQ.TrainingNets.stopLoop();

    const showXIOnly = state.activeSquadXIView === "XI";

    for (const fmt of formatsToRender) {
      const fList = allList.filter((p) => p.formats[fmt]);
      const xiList = fList.filter((p) => p.xiByFormat[fmt]);
      const benchList = fList.filter((p) => !p.xiByFormat[fmt]);
      const viewList = showXIOnly ? xiList : benchList;

      const sec = document.createElement("div");
      sec.className = `squad-section-block fmt-${fmt}`;

      const header = document.createElement("div");
      header.className = "squad-section-header";
      header.innerHTML = `
        <div>
          <span class="fmt-badge">
            <span class="fmt-pill-tag ${fmt}">${fmt}</span>
            <span>${sectionMeta[fmt].title} — ${showXIOnly ? "Playing XI" : "Out of XI / Bench"}</span>
          </span>
          <div class="muted" style="margin-top:3px;">
            Playing XI: <b class="green">${xiList.length}/11</b> · Bench: <b class="gold">${benchList.length}</b> · ${sectionMeta[fmt].sub}
          </div>
        </div>
        <button class="btn btn-gold btn-sm" type="button">+ Add ${fmt} Player</button>
      `;
      header.querySelector("button").onclick = () => openCreatePlayerModal(cc, fmt);
      sec.appendChild(header);

      const grid = document.createElement("div");
      grid.className = "grid-players";

      if (!viewList.length) {
        const emptyBox = document.createElement("div");
        emptyBox.className = "empty-squad-box";
        emptyBox.innerHTML = showXIOnly
          ? `<h3>${countryName} — ${fmt} Playing XI Khali Hai (0/11)</h3>
             <p><b>Out of XI / Bench</b> tab se players ko 1 tap me Playing XI me daalein ya naya player create karein.</p>
             <button class="btn btn-gold btn-sm" type="button">Go to Bench Tab</button>`
          : `<h3>${countryName} — ${fmt} Bench / Out of XI Khali Hai</h3>
             <p>Is format ke saare players abhi Playing XI me hain. Naya reserve player add kar sakte hain.</p>
             <button class="btn btn-gold btn-sm" type="button">+ Create ${fmt} Player</button>`;
        emptyBox.querySelector("button").onclick = () => {
          if (showXIOnly) {
            state.activeSquadXIView = "BENCH";
            saveState();
            renderPlayersTab();
          } else {
            openCreatePlayerModal(cc, fmt);
          }
        };
        grid.appendChild(emptyBox);
      } else {
        for (const p of viewList) {
          const frontPhoto = await DB.getPlayerPhoto(p.id, fmt, "front");
          const backPhoto  = await DB.getPlayerPhoto(p.id, fmt, "back");
          const viewKey = `${fmt}_${p.id}`;
          if (!cardSideView[viewKey]) cardSideView[viewKey] = "front";
          const activeSide = cardSideView[viewKey];
          const activePhoto = activeSide === "back" ? backPhoto : frontPhoto;

          const isCap = p.captainByFormat[fmt];
          const isVC  = p.vcByFormat[fmt];
          const inXI  = p.xiByFormat[fmt];
          const badge = isCap ? "C · XI" : isVC ? "VC · XI" : (inXI ? "XI" : "BENCH");
          const cStats = (p.career && p.career[fmt]) ? p.career[fmt] : { runs: 0, wickets: 0 };

          const card = document.createElement("div");
          card.className = "player-card" + (inXI ? " in-xi" : "");
          card.innerHTML = `
            <div class="player-photo-box">
              <span class="xi-tag">${badge}</span>
              <span class="jersey-tag">${p.jerseyNumber ? "#" + p.jerseyNumber : "#-"}</span>
              ${activePhoto
                ? `<img src="${activePhoto}" alt="${p.fullName} ${fmt} ${activeSide}" />`
                : `<div class="placeholder">Tap to upload ${fmt} ${activeSide.toUpperCase()} full photo</div>`}
              <div class="card-side-toggle">
                <button class="card-side-btn ${activeSide === "front" ? "active" : ""}" data-side="front" type="button">Front</button>
                <button class="card-side-btn ${activeSide === "back" ? "active" : ""}" data-side="back" type="button">Back</button>
              </div>
            </div>
            <div class="player-meta">
              <h3>${p.fullName}</h3>
              <div class="sub">${p.role}${p.age ? " · Age " + p.age : ""}${p.city ? " · " + p.city : (p.region ? " · " + p.region : "")}</div>
              <div class="style-chip">${p.battingHand || "RHB"} · ${p.bowlingStyle || "None (Non-Bowler)"}</div>
              <div class="jname">${p.jerseyName} ${p.jerseyNumber ? "#" + p.jerseyNumber : "#-"}</div>
              <div class="sub">${fmt}: ${cStats.runs}R / ${cStats.wickets}W · BAT ${p.batSkill} · BOWL ${p.bowlSkill}</div>
              <div class="form-fat-row">
                <span class="form-badge ${(p.form || "NORMAL").replace(" ", "_")}">${p.form || "NORMAL"} (${(typeof p.formScore === "number" ? p.formScore : 60)}%)</span>
                <span class="gold" style="font-weight:800;">Conf ${(typeof p.confidence === "number" ? p.confidence : 70)}%</span>
                <span class="fat-txt ${(p.fatigue || 0) >= 60 ? "high" : ""}">Fat ${p.fatigue || 0}%</span>
              </div>
              <div class="photo-dots">
                <span class="pdot ${frontPhoto ? "done" : ""}">Front ${frontPhoto ? "OK" : "-"}</span>
                <span class="pdot ${backPhoto ? "done" : ""}">Back ${backPhoto ? "OK" : "-"}</span>
              </div>
              <div class="card-btn-row">
                <button class="card-xi-swap-btn ${inXI ? "to-bench" : "to-xi"}" type="button">
                  ${inXI ? "To Bench" : "+ Add XI"}
                </button>
                <button class="card-train-btn" type="button">Train Nets</button>
              </div>
            </div>
          `;

          card.querySelectorAll(".card-side-btn").forEach((sBtn) => {
            sBtn.onclick = (e) => {
              e.stopPropagation();
              cardSideView[viewKey] = sBtn.dataset.side;
              renderPlayersTab();
            };
          });

          card.querySelector(".card-xi-swap-btn").onclick = (e) => {
            e.stopPropagation();
            if (inXI) {
              p.xiByFormat[fmt] = false;
              p.inXI = p.xiByFormat.ODI || p.xiByFormat.TEST || p.xiByFormat.T20I;
              saveState();
              renderPlayersTab();
              showToast(`${p.fullName} -> ${fmt} Bench par bhej diya!`);
            } else {
              if (xiList.length >= 11) {
                showToast(`${fmt} Playing XI full hai (11/11)! Pehle 1 player ko Bench par bhejein.`);
                return;
              }
              p.xiByFormat[fmt] = true;
              p.inXI = true;
              saveState();
              renderPlayersTab();
              showToast(`${p.fullName} -> ${fmt} Playing XI me add ho gaya!`);
            }
          };

          card.querySelector(".card-train-btn").onclick = (e) => {
            e.stopPropagation();
            if (HQ.TrainingNets) HQ.TrainingNets.selectPlayer(p.id);
            state.activeSquadXIView = "NETS";
            saveState();
            renderPlayersTab();
          };
          card.onclick = () => openPlayerModal(cc, p.id, fmt);
          grid.appendChild(card);
        }
      }

      sec.appendChild(grid);
      container.appendChild(sec);
    }
  }

    function getModalDraftPlayerObj() {
    const cc = editingPlayerRef ? editingPlayerRef.countryCode : state.activeSquadCountry;
    const fn = document.getElementById("pFullName").value.trim() || "Player Name";
    const jn = (document.getElementById("pJerseyName").value.trim() || fn.split(" ").pop() || "PLAYER").toUpperCase();
    const num = Number(document.getElementById("pJerseyNumber").value) || 5;
    const role = document.getElementById("pRole").value.trim() || "All-Rounder";
    return { countryCode: cc, fullName: fn, jerseyName: jn, jerseyNumber: num, role };
  }

  function updateModalAIPromptLive() {
    const pObj = getModalDraftPlayerObj();
    document.getElementById("promptFmtLabel").textContent = modalActiveFormat;
    document.getElementById("pAIPrompt").value = HQ.buildAIPrompt(pObj, modalActiveFormat, modalPromptSide);
  }

  function syncDraftFlagsFromUI() {
    if (!modalDraftFlags) return;
    modalDraftFlags.xiByFormat[modalActiveFormat] = document.getElementById("pInXI").checked;
    modalDraftFlags.captainByFormat[modalActiveFormat] = document.getElementById("pIsCaptain").checked;
    modalDraftFlags.vcByFormat[modalActiveFormat] = document.getElementById("pIsVC").checked;
  }

  function applyDraftFlagsToUI() {
    if (!modalDraftFlags) return;
    document.getElementById("modalRoleFmtLabel").textContent = modalActiveFormat;
    document.getElementById("pInXI").checked = !!modalDraftFlags.xiByFormat[modalActiveFormat];
    document.getElementById("pIsCaptain").checked = !!modalDraftFlags.captainByFormat[modalActiveFormat];
    document.getElementById("pIsVC").checked = !!modalDraftFlags.vcByFormat[modalActiveFormat];
  }

  async function refreshModalPhotos() {
    document.querySelectorAll("#modalFormatPills .pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.format === modalActiveFormat);
    });
    document.getElementById("frontSlotFmtLabel").textContent = modalActiveFormat;
    document.getElementById("backSlotFmtLabel").textContent = modalActiveFormat;

    const getSlot = async (fmt, side) => {
      if (modalMode === "CREATE") return pendingCreatePhotos ? pendingCreatePhotos[fmt][side] : null;
      return editingPlayerRef && editingPlayerRef.id ? await DB.getPlayerPhoto(editingPlayerRef.id, fmt, side) : null;
    };

    const frontImg = await getSlot(modalActiveFormat, "front");
    const backImg  = await getSlot(modalActiveFormat, "back");

    document.getElementById("modalFrontFrame").innerHTML = frontImg
      ? `<img src="${frontImg}" alt="${modalActiveFormat} Front" />`
      : `<div class="placeholder">Upload ${modalActiveFormat} Front Photo</div>`;

    document.getElementById("modalBackFrame").innerHTML = backImg
      ? `<img src="${backImg}" alt="${modalActiveFormat} Back" />`
      : `<div class="placeholder">Upload ${modalActiveFormat} Back Photo</div>`;

    // Update 6-slot matrix status (TEST / ODI / T20I x Front / Back)
    const matrix = document.getElementById("modalPhotoMatrix");
    matrix.innerHTML = "";
    for (const f of ["TEST", "ODI", "T20I"]) {
      const fOk = !!(await getSlot(f, "front"));
      const bOk = !!(await getSlot(f, "back"));
      const cell = document.createElement("div");
      cell.className = "matrix-cell";
      cell.innerHTML = `
        <b>${f}</b>
        <span class="${fOk ? "green" : "muted"}">F:${fOk ? "OK" : "-"}</span> ·
        <span class="${bOk ? "green" : "muted"}">B:${bOk ? "OK" : "-"}</span>
      `;
      matrix.appendChild(cell);
    }

    updateModalAIPromptLive();
  }

  function setModalSubtab(paneId) {
    document.querySelectorAll("#modalSubtabs .modal-subtab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.pane === paneId);
    });
    document.querySelectorAll("#playerModal .modal-pane").forEach((p) => {
      p.classList.toggle("active", p.id === paneId);
    });
    if (paneId === "pane-shotmap") renderModalShotMap();
    if (paneId === "pane-bowlmap") renderModalBowlMap();
  }

  function renderModalShotMap() {
    const hand = document.getElementById("pBattingHand").value === "LHB" ? "LHB" : "RHB";
    const map = HQ.BATTING_SHOT_MAPS[hand];
    document.getElementById("shotMapHeading").textContent = `${map.label} — 360° Shot Map (12 Shots)`;
    document.getElementById("btnHandRHB").classList.toggle("active", hand === "RHB");
    document.getElementById("btnHandLHB").classList.toggle("active", hand === "LHB");

    const svgBox = document.getElementById("shotMapSvgBox");
    svgBox.innerHTML = buildBattingShotMapSVG(hand, modalDraftShotSkills);
    svgBox.querySelectorAll(".shot-node").forEach((node) => {
      node.onclick = () => {
        const sNum = node.dataset.shot;
        const cur = Number(modalDraftShotSkills[sNum]) || 70;
        modalDraftShotSkills[sNum] = cur >= 90 ? 60 : Math.min(98, cur + 10);
        renderModalShotMap();
      };
    });

    const listEl = document.getElementById("shotSkillsList");
    listEl.innerHTML = "";
    map.shots.forEach((s) => {
      const val = Number(modalDraftShotSkills[String(s.num)]) || 70;
      const item = document.createElement("div");
      item.className = "skill-row-item" + (val >= 85 ? " master" : "");
      item.innerHTML = `
        <div class="skill-row-head">
          <span>#${s.num} ${s.name}</span>
          <span class="skill-val-pill">${val}</span>
        </div>
        <div class="skill-row-desc">${s.desc}</div>
        <div class="skill-slider-wrap">
          <input type="range" min="35" max="99" value="${val}" data-shot-range="${s.num}" />
        </div>
      `;
      const rng = item.querySelector("input");
      rng.oninput = (e) => {
        const nv = Number(e.target.value);
        modalDraftShotSkills[String(s.num)] = nv;
        item.querySelector(".skill-val-pill").textContent = nv;
        item.classList.toggle("master", nv >= 85);
        document.getElementById("shotMapSvgBox").innerHTML = buildBattingShotMapSVG(hand, modalDraftShotSkills);
      };
      listEl.appendChild(item);
    });
  }

  function renderModalBowlMap() {
    const style = document.getElementById("pBowlingStyle").value;
    document.getElementById("bowlMapStyleSelect").value = style;
    const grp = HQ.getBowlingGroup(style);
    const meta = HQ.BOWLING_SUBCATEGORIES.find((x) => x.id === style) || HQ.BOWLING_SUBCATEGORIES[0];

    document.getElementById("bowlMapHeading").textContent = `${style} (${meta.type})`;
    document.getElementById("bowlMapSubtitle").textContent = grp === "NONE"
      ? "Non-bowler selected. Variations dekhne ke liye 8 sub-categories me se koi select karein."
      : `${HQ.BOWLING_VARIATION_CATALOG[grp].subtitle} · Speed: ${meta.speed}`;

    if (grp !== "NONE") {
      const vars = HQ.BOWLING_VARIATION_CATALOG[grp].variations;
      const baseBowl = Number(document.getElementById("pBowlSkill").value) || 70;
      if (Object.keys(modalDraftBowlVars).length !== vars.length) {
        modalDraftBowlVars = makeDefaultBowlVars(style, baseBowl);
      }
    }

    const svgBox = document.getElementById("bowlMapSvgBox");
    svgBox.innerHTML = buildBowlingSkillMapSVG(style, modalDraftBowlVars);
    svgBox.querySelectorAll(".bowl-node").forEach((node) => {
      node.onclick = () => {
        const vNum = node.dataset.var;
        const cur = Number(modalDraftBowlVars[vNum]) || 70;
        modalDraftBowlVars[vNum] = cur >= 90 ? 60 : Math.min(98, cur + 10);
        renderModalBowlMap();
      };
    });

    const listEl = document.getElementById("bowlSkillsList");
    listEl.innerHTML = "";
    if (grp === "NONE") {
      listEl.innerHTML = `<div class="muted" style="padding:14px;text-align:center;">Upar dropdown se <b>Right Arm Fast</b>, <b>Right Arm Off Break</b>, <b>Left Arm Orthodox</b> etc. choose karein taaki us bowler ke variations aur pitch map unlock ho sakein.</div>`;
      return;
    }

    HQ.BOWLING_VARIATION_CATALOG[grp].variations.forEach((v) => {
      const val = Number(modalDraftBowlVars[String(v.num)]) || 70;
      const item = document.createElement("div");
      item.className = "skill-row-item" + (val >= 85 ? " master" : "");
      item.innerHTML = `
        <div class="skill-row-head">
          <span>#${v.num} ${v.name}</span>
          <span class="skill-val-pill">${val}</span>
        </div>
        <div class="skill-row-desc">${v.desc}</div>
        <div class="skill-slider-wrap">
          <input type="range" min="35" max="99" value="${val}" data-var-range="${v.num}" />
        </div>
      `;
      const rng = item.querySelector("input");
      rng.oninput = (e) => {
        const nv = Number(e.target.value);
        modalDraftBowlVars[String(v.num)] = nv;
        item.querySelector(".skill-val-pill").textContent = nv;
        item.classList.toggle("master", nv >= 85);
        document.getElementById("bowlMapSvgBox").innerHTML = buildBowlingSkillMapSVG(style, modalDraftBowlVars);
      };
      listEl.appendChild(item);
    });
  }

  function openCreatePlayerModal(countryCode, preferredFormat) {
    modalMode = "CREATE";
    pendingCreatePhotos = emptyPhotoDraft();
    editingPlayerRef = { countryCode, id: null };

    const activeFmt = (preferredFormat && preferredFormat !== "ALL")
      ? preferredFormat
      : (state.activeSquadFormat !== "ALL" ? state.activeSquadFormat : "ODI");
    modalActiveFormat = activeFmt;
    modalPromptSide = "front";

    const existing = (state.playersByCountry[countryCode] || []).map(normalizePlayer);
    const nextNum = Math.min(99, existing.length + 1);

    const checkAll = !preferredFormat || preferredFormat === "ALL";
    document.getElementById("pFmtTEST").checked = checkAll || preferredFormat === "TEST";
    document.getElementById("pFmtODI").checked  = checkAll || preferredFormat === "ODI";
    document.getElementById("pFmtT20I").checked = checkAll || preferredFormat === "T20I";

    modalDraftFlags = {
      xiByFormat: {
        TEST: existing.filter((x) => x.formats.TEST && x.xiByFormat.TEST).length < 11,
        ODI:  existing.filter((x) => x.formats.ODI  && x.xiByFormat.ODI).length < 11,
        T20I: existing.filter((x) => x.formats.T20I && x.xiByFormat.T20I).length < 11
      },
      captainByFormat: { TEST: false, ODI: false, T20I: false },
      vcByFormat: { TEST: false, ODI: false, T20I: false }
    };

    document.getElementById("modalTitle").textContent = `Create New Player (${countryCode})`;
    document.getElementById("pFullName").value = "";
    document.getElementById("pAge").value = 22;
    document.getElementById("pJerseyName").value = "";
    document.getElementById("pJerseyNumber").value = nextNum;
    document.getElementById("pRole").value = "Batsman";
    document.getElementById("pCity").value = "";
    document.getElementById("pRegion").value = countryCode === "ABR" ? "Samayun" : countryCode;
    document.getElementById("pBattingHand").value = "RHB";
    document.getElementById("pBowlingStyle").value = "Right Arm Fast Medium";
    document.getElementById("pBatSkill").value = 82;
    document.getElementById("pBowlSkill").value = 65;
    modalDraftShotSkills = makeDefaultShots(82);
    modalDraftBowlVars = makeDefaultBowlVars("Right Arm Fast Medium", 65);
    setModalSubtab("pane-profile");
    document.getElementById("pCareerSummary").innerHTML = `<span class="gold">Har format (TEST/ODI/T20I) ki Front & Back photo yahan upload kar sakte hain.</span>`;
    document.getElementById("btnSavePlayer").textContent = "Create Player";
    document.getElementById("btnDeletePlayer").style.display = "none";

    applyDraftFlagsToUI();
    refreshModalPhotos();
    document.getElementById("playerModal").classList.add("open");
  }

  async function openPlayerModal(countryCode, id, preferredFormat) {
    modalMode = "EDIT";
    pendingCreatePhotos = null;
    editingPlayerRef = { countryCode, id };
    const p = (state.playersByCountry[countryCode] || []).map(normalizePlayer).find((x) => x.id === id);
    if (!p) return;

    modalActiveFormat = (preferredFormat && preferredFormat !== "ALL")
      ? preferredFormat
      : (p.formats.ODI ? "ODI" : p.formats.TEST ? "TEST" : "T20I");
    modalPromptSide = "front";

    modalDraftFlags = {
      xiByFormat: { ...p.xiByFormat },
      captainByFormat: { ...p.captainByFormat },
      vcByFormat: { ...p.vcByFormat }
    };

    document.getElementById("modalTitle").textContent = `${p.fullName} (${countryCode}) — Profile & Front/Back Photos`;
    document.getElementById("pFullName").value = p.fullName;
    document.getElementById("pAge").value = p.age || "";
    document.getElementById("pJerseyName").value = p.jerseyName;
    document.getElementById("pJerseyNumber").value = p.jerseyNumber || "";
    document.getElementById("pRole").value = p.role;
    document.getElementById("pCity").value = p.city || "";
    document.getElementById("pRegion").value = p.region || "";
    document.getElementById("pBattingHand").value = p.battingHand || "RHB";
    document.getElementById("pBowlingStyle").value = p.bowlingStyle || "None (Non-Bowler)";
    document.getElementById("pBatSkill").value = p.batSkill;
    document.getElementById("pBowlSkill").value = p.bowlSkill;
    modalDraftShotSkills = { ...p.shotSkills };
    modalDraftBowlVars = { ...p.bowlVariations };
    setModalSubtab("pane-profile");
    document.getElementById("pFmtTEST").checked = !!p.formats.TEST;
    document.getElementById("pFmtODI").checked  = !!p.formats.ODI;
    document.getElementById("pFmtT20I").checked = !!p.formats.T20I;

    document.getElementById("btnSavePlayer").textContent = "Save Changes";
    document.getElementById("btnDeletePlayer").style.display = "inline-flex";

    document.getElementById("pCareerSummary").innerHTML = `
      <b>TEST:</b> ${p.career.TEST.runs}R / ${p.career.TEST.wickets}W ·
      <b>ODI:</b> ${p.career.ODI.runs}R / ${p.career.ODI.wickets}W ·
      <b>T20I:</b> ${p.career.T20I.runs}R / ${p.career.T20I.wickets}W
    `;

    applyDraftFlagsToUI();
    await refreshModalPhotos();
    document.getElementById("playerModal").classList.add("open");
  }

  // ==================== TAB 7: GLOBAL IDENTITY + FORMAT-WISE KITS (POINT 8) ====================
  async function renderKitsTab() {
    // 1. Global National Identity (Flag, Symbol, Board Logo — SAME across ALL formats)
    const gGrid = document.getElementById("globalAssetsGrid");
    gGrid.innerHTML = "";
    for (const slot of HQ.GLOBAL_SLOTS) {
      const key = DB.globalKey(slot.key);
      const img = await DB.get(key);
      const inId = `glob_${slot.key}`;
      const card = document.createElement("div");
      card.className = "asset-card";
      card.innerHTML = `
        <div class="asset-label"><span>${slot.label}</span><span class="${img ? "green" : "gold"}" style="font-size:0.66rem;">${img ? "All Formats" : "Global"}</span></div>
        <div class="asset-preview">${img ? `<img src="${img}" />` : `<div class="placeholder">1 Upload = All Formats</div>`}</div>
        <div class="asset-actions">
          <label class="file-label" for="${inId}">${img ? "Change" : "Upload"}</label>
          <input type="file" id="${inId}" accept="image/*" />
          ${img ? `<button class="btn btn-danger btn-sm" data-del="${key}">X</button>` : ""}
        </div>
      `;
      card.querySelector(`#${inId}`).onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        await DB.save(key, await DB.readFile(f));
        showToast(`${slot.label} saved for ALL formats!`);
        renderKitsTab(); updateHeader();
      };
      const del = card.querySelector("[data-del]");
      if (del) del.onclick = async () => { await DB.remove(key); renderKitsTab(); updateHeader(); };
      gGrid.appendChild(card);
    }

    // 2. Format-Specific Gear (Jersey, Helmet, Bat, Ball — Separate per TEST / ODI / T20I)
    document.querySelectorAll("#formatPills .pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.format === state.activeKitFormat);
    });
    const fGrid = document.getElementById("formatAssetsGrid");
    fGrid.innerHTML = "";
    for (const slot of HQ.FORMAT_SLOTS) {
      const key = DB.formatKey(state.activeKitFormat, slot.key);
      const img = await DB.get(key);
      const inId = `fmt_${state.activeKitFormat}_${slot.key}`;
      const card = document.createElement("div");
      card.className = "asset-card";
      card.innerHTML = `
        <div class="asset-label"><span>${slot.label}</span><span class="gold" style="font-size:0.66rem;">${state.activeKitFormat}</span></div>
        <div class="asset-preview">${img ? `<img src="${img}" />` : `<div class="placeholder">Upload ${state.activeKitFormat} ${slot.label}</div>`}</div>
        <div class="asset-actions">
          <label class="file-label" for="${inId}">${img ? "Change" : "Upload"}</label>
          <input type="file" id="${inId}" accept="image/*" />
          ${img ? `<button class="btn btn-danger btn-sm" data-del="${key}">X</button>` : ""}
        </div>
      `;
      card.querySelector(`#${inId}`).onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        await DB.save(key, await DB.readFile(f));
        showToast(`${state.activeKitFormat} ${slot.label} saved!`);
        renderKitsTab();
      };
      const del = card.querySelector("[data-del]");
      if (del) del.onclick = async () => { await DB.remove(key); renderKitsTab(); };
      fGrid.appendChild(card);
    }
  }

  // ==================== TAB 8: RENAMEABLE VENUES & CITIES (POINT 4) ====================
  function renderStadiumsTab() {
    const sel = document.getElementById("venueCountrySelect");
    if (!sel.options.length) {
      state.countries.forEach((c) => {
        const o = document.createElement("option");
        o.value = c.code; o.textContent = `${c.name} (${state.stadiums.filter((s) => s.countryCode === c.code).length} Venues)`;
        sel.appendChild(o);
      });
    }
    sel.value = state.activeVenueCountry;

    const list = state.stadiums.filter((s) => s.countryCode === state.activeVenueCountry);
    const grid = document.getElementById("stadiumsGrid");
    grid.innerHTML = "";
    list.forEach((s) => {
      const c = document.createElement("div");
      c.className = "stadium-card";
      c.innerHTML = `
        <div class="stadium-top">
          <h3>${s.name}</h3>
          ${(s.rankLabel || s.rank) ? `<span class="rank-badge">${s.rankLabel || ("TOP #" + s.rank)}</span>` : ""}
        </div>
        <div class="stadium-sub">${s.city} · ${s.region} · Capacity: ${s.capacity}</div>
        <div class="stadium-pitch">${s.pitchSummary}</div>
        <div class="bars">
          <div class="bar-item">BAT<b>${s.pitch.batting}</b></div>
          <div class="bar-item">PACE<b>${s.pitch.pace}</b></div>
          <div class="bar-item">SPIN<b>${s.pitch.spin}</b></div>
          <div class="bar-item">SWING<b>${s.pitch.swing}</b></div>
          <div class="bar-item">DEW<b>${s.pitch.dew}</b></div>
        </div>
        <div style="margin-top:9px;display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <span class="muted">Matches: ${s.records.matches} · HS: ${s.records.highestTotal}</span>
          <button class="btn btn-sm" data-rename="${s.id}">Rename Stadium / City</button>
        </div>
      `;
      c.querySelector(`[data-rename="${s.id}"]`).onclick = () => {
        openRenameVenueDialog(s);
      };
      grid.appendChild(c);
    });
  }

  // ==================== EVENT BINDINGS ====================
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.tab).classList.add("active");
    };
  });

  document.getElementById("matchHostCountry").onchange = renderMatchCentreTab;
  document.querySelectorAll("#tournamentHubPills .pill").forEach((b) => {
    b.onclick = () => { state.activeTournamentTab = b.dataset.cup; saveState(); renderWorldCupTab(); };
  });
  document.getElementById("btnRestSquad").onclick = () => {
    const cc = state.activeSquadCountry;
    (state.playersByCountry[cc] || []).forEach((p) => { p.fatigue = 0; if (p.form === "COLD") p.form = "NORMAL"; });
    saveState(); renderPlayersTab();
    showToast("Poora squad rest hokar 100% fresh ho gaya!");
  };
  document.getElementById("btnResetDefault23").onclick = () => {
    openConfirmDialog(
      "Official 23-Player ABRISTAN Squad Set Karein?",
      "Isse aapke official 23 players (Sr. 1–11 Playing XI aur Sr. 12–23 Bench) exact skills, jersey numbers aur roles ke saath apply ho jayenge. Aapki uploaded photos aur career stats safe rahenge.",
      "Apply 23 Squad",
      "btn-gold",
      () => {
        state = applyRosterSync(state, true);
        state.activeSquadCountry = "ABR";
        saveState();
        renderAll();
        showToast("Official 23-Player ABRISTAN Squad (11 Playing XI + 12 Bench) applied!");
      }
    );
  };
  document.getElementById("btnPlayMatch").onclick = playQuickMatch;

  document.getElementById("wcHostSelect").onchange = (e) => {
    state.wcHostCode = e.target.value;
    state.worldCup = Engine.createWorldCupState(state.countries, state.wcHostCode, state.wcExcludedCode, document.getElementById("wcFormatSelect").value);
    saveState(); renderWorldCupTab();
    showToast(`World Cup Host set to ${state.wcHostCode}!`);
  };
  document.getElementById("wcFormatSelect").onchange = (e) => {
    state.worldCup = Engine.createWorldCupState(state.countries, state.wcHostCode, state.wcExcludedCode, e.target.value);
    saveState(); renderWorldCupTab();
    showToast(`World Cup format set to ${e.target.value}!`);
  };
  document.getElementById("wcExcludeSelect").onchange = (e) => {
    state.wcExcludedCode = e.target.value;
    state.worldCup = Engine.createWorldCupState(state.countries, state.wcHostCode, state.wcExcludedCode, document.getElementById("wcFormatSelect").value);
    saveState(); renderWorldCupTab();
  };
  document.getElementById("btnDrawWC").onclick = () => {
    state.worldCup = Engine.createWorldCupState(state.countries, state.wcHostCode, state.wcExcludedCode, document.getElementById("wcFormatSelect").value);
    saveState(); renderWorldCupTab();
    showToast("New 24-Team World Cup (4×6 Groups -> Super 12) drawn!");
  };
  document.getElementById("btnAdvanceWC").onclick = advanceWorldCup;
  document.getElementById("btnSimAiOnlyWC").onclick = () => {
    const wc = state.worldCup;
    const hostVenues = state.stadiums.filter((s) => s.countryCode === wc.hostCode);
    const venues = hostVenues.length ? hostVenues : state.stadiums.slice(0, 5);
    const list = wc.stage === "SUPER_12" ? wc.super12 : wc.groups;
    if (HQ.TournamentsSeries) {
      const cnt = HQ.TournamentsSeries.simOtherMatchesOnly(list, wc.format, venues, state, getPlayingXI, recordInternationalResult);
      if (list.every((g) => g.fixtures.every((f) => f.played))) advanceWorldCup();
      else { saveState(); renderAll(); showToast(`${cnt} AI matches simulated! Ab apne ABRISTAN matches Play Live karein.`); }
    }
  };
  document.getElementById("btnPromoteODIWC").onclick = () => {
    const wc = state.worldCup;
    const hostVenues = state.stadiums.filter((s) => s.countryCode === wc.hostCode);
    const venues = hostVenues.length ? hostVenues : state.stadiums.slice(0, 5);
    if (wc.stage === "GROUP_STAGE") {
      advanceWorldCup();
    } else if (wc.stage === "SUPER_12") {
      advanceWorldCup();
    } else if (wc.stage === "QUARTER_FINALS" && wc.knockouts.qf.every((m) => !!m.winner)) {
      const w = wc.knockouts.qf.map((m) => m.winner);
      wc.knockouts.sf = [
        { a: w[0], b: w[1], stadiumId: venues[1 % venues.length].id, venue: `${venues[1 % venues.length].name}, ${venues[1 % venues.length].city}`, winner: null },
        { a: w[2], b: w[3], stadiumId: venues[2 % venues.length].id, venue: `${venues[2 % venues.length].name}, ${venues[2 % venues.length].city}`, winner: null }
      ];
      wc.stage = "SEMI_FINALS";
      saveState(); renderAll();
      showToast("Semi-Finals unlocked! Play Live ya Quick Sim karein.");
    } else if (wc.stage === "SEMI_FINALS" && wc.knockouts.sf.every((m) => !!m.winner)) {
      const w = wc.knockouts.sf.map((m) => m.winner);
      const finalSt = venues[0];
      wc.knockouts.final = { a: w[0], b: w[1], stadiumId: finalSt.id, venue: `${finalSt.name}, ${finalSt.city}`, winner: null };
      wc.stage = "FINAL";
      saveState(); renderAll();
      showToast(`Grand Final set at ${finalSt.name}!`);
    }
  };

  document.querySelectorAll("#aclSubPills .pill").forEach((b) => {
    b.onclick = () => { state.activeACLSubTab = b.dataset.sub; renderACLTab(); };
  });
  document.getElementById("aclUserTeamSelect").onchange = (e) => {
    state.acl.userTeamId = e.target.value; saveState(); renderACLTab();
  };

  document.querySelectorAll("#rankPills .pill").forEach((b) => {
    b.onclick = () => { state.activeRankFormat = b.dataset.format; renderRankingsTab(); };
  });
  document.querySelectorAll("#recSubPills .pill").forEach((b) => {
    b.onclick = () => { state.activeRecSubTab = b.dataset.sub; renderRecordsTab(); };
  });

  document.getElementById("squadCountrySelect").onchange = (e) => {
    state.activeSquadCountry = e.target.value; renderPlayersTab();
  };
  document.querySelectorAll("#squadFormatPills .pill").forEach((b) => {
    b.onclick = () => { state.activeSquadFormat = b.dataset.format; saveState(); renderPlayersTab(); };
  });
  document.querySelectorAll("#squadXITabs .squad-xi-tab").forEach((b) => {
    b.onclick = () => { state.activeSquadXIView = b.dataset.xiview; saveState(); renderPlayersTab(); };
  });
  document.getElementById("venueCountrySelect").onchange = (e) => {
    state.activeVenueCountry = e.target.value; renderStadiumsTab();
  };

  document.querySelectorAll("#formatPills .pill").forEach((b) => {
    b.onclick = () => { state.activeKitFormat = b.dataset.format; saveState(); renderKitsTab(); };
  });

  document.getElementById("btnDownloadSquadPDF").onclick = () => {
    const cc = state.activeSquadCountry;
    const fmt = state.activeSquadFormat;
    const cname = state.countries.find((c) => c.code === cc)?.name || cc;
    const allList = (state.playersByCountry[cc] || []).map(normalizePlayer);
    const filtered = fmt === "ALL" ? allList : allList.filter((p) => p.formats[fmt]);
    const label = fmt === "ALL" ? "All Formats" : fmt;
    const fname = HQ.PDFExporter.exportSquadPDF({
      countryName: cname,
      countryCode: cc,
      formatLabel: label,
      players: filtered
    });
    showToast(`PDF Downloaded: ${fname}`);
  };

  document.getElementById("btnDownloadVenuesPDF").onclick = () => {
    const cc = state.activeVenueCountry;
    const cname = state.countries.find((c) => c.code === cc)?.name || cc;
    const list = state.stadiums.filter((s) => s.countryCode === cc);
    const fname = HQ.PDFExporter.exportStadiumsPDF({
      countryName: cname,
      countryCode: cc,
      stadiums: list
    });
    showToast(`Venues PDF Downloaded: ${fname}`);
  };

  document.getElementById("btnAddPlayer").onclick = () => {
    openCreatePlayerModal(state.activeSquadCountry, state.activeSquadFormat);
  };

  document.getElementById("btnDeleteAllSquad").onclick = () => {
    const cc = state.activeSquadCountry;
    const fmt = state.activeSquadFormat;
    const allList = (state.playersByCountry[cc] || []).map(normalizePlayer);
    const cname = state.countries.find((c) => c.code === cc)?.name || cc;

    if (fmt === "ALL") {
      if (!allList.length) return showToast("Squad pehle se khali hai!");
      openConfirmDialog(
        `Delete All ${cname} Players?`,
        `Kya aap ${cname} ke teeno formats (TEST, ODI, T20I) ke sare ${allList.length} players permanently delete karna chahte hain?`,
        "Yes, Delete All",
        "btn-danger",
        async () => {
          const toRemove = [...allList];
          state.playersByCountry[cc] = [];
          saveState();
          renderAll();
          showToast(`${cname} ke sare ${toRemove.length} players delete ho gaye!`);
          for (const p of toRemove) {
            try { await DB.removeAllPlayerPhotos(p.id); } catch {}
          }
        }
      );
    } else {
      const targetList = allList.filter((p) => p.formats[fmt]);
      if (!targetList.length) return showToast(`${fmt} squad pehle se khali hai!`);
      openConfirmDialog(
        `Clear ${cname} ${fmt} Squad?`,
        `Kya aap ${cname} ke ${fmt} squad se sare ${targetList.length} players hatana chahte hain? (Jo players sirf ${fmt} me hain wo permanently delete ho jayenge)`,
        `Yes, Clear ${fmt}`,
        "btn-danger",
        async () => {
          const fullyDeletedIds = [];
          const remaining = [];
          allList.forEach((p) => {
            if (p.formats[fmt]) {
              p.formats[fmt] = false;
              p.xiByFormat[fmt] = false;
              p.captainByFormat[fmt] = false;
              p.vcByFormat[fmt] = false;
            }
            if (p.formats.TEST || p.formats.ODI || p.formats.T20I) {
              remaining.push(p);
            } else {
              fullyDeletedIds.push(p.id);
            }
          });
          state.playersByCountry[cc] = remaining;
          saveState();
          renderAll();
          showToast(`${cname} ${fmt} squad clear ho gaya!`);
          for (const pid of fullyDeletedIds) {
            try { await DB.removeAllPlayerPhotos(pid); } catch {}
          }
        }
      );
    }
  };

  // Wire In-App Confirm & Stadium Rename Modals
  document.getElementById("btnConfirmCancel").onclick = () => {
    confirmCallback = null;
    document.getElementById("confirmModal").classList.remove("open");
  };
  document.getElementById("btnConfirmOk").onclick = () => {
    const fn = confirmCallback;
    confirmCallback = null;
    document.getElementById("confirmModal").classList.remove("open");
    if (typeof fn === "function") fn();
  };
  document.getElementById("btnRenameCancel").onclick = () => {
    renamingStadiumId = null;
    document.getElementById("renameVenueModal").classList.remove("open");
  };
  document.getElementById("btnRenameSave").onclick = () => {
    const st = state.stadiums.find((s) => s.id === renamingStadiumId);
    if (st) {
      const n = document.getElementById("renameStadiumInput").value.trim();
      const c = document.getElementById("renameCityInput").value.trim();
      if (n) st.name = n;
      if (c) st.city = c;
      saveState();
      renderAll();
      showToast("Stadium & City renamed!");
    }
    renamingStadiumId = null;
    document.getElementById("renameVenueModal").classList.remove("open");
  };

  // Modal Sub-Tabs (Profile / Batting Shot Map / Bowling Skill Map)
  document.querySelectorAll("#modalSubtabs .modal-subtab-btn").forEach((b) => {
    b.onclick = () => setModalSubtab(b.dataset.pane);
  });
  document.getElementById("btnHandRHB").onclick = () => {
    document.getElementById("pBattingHand").value = "RHB";
    renderModalShotMap();
  };
  document.getElementById("btnHandLHB").onclick = () => {
    document.getElementById("pBattingHand").value = "LHB";
    renderModalShotMap();
  };
  document.getElementById("pBattingHand").onchange = () => {
    if (document.getElementById("pane-shotmap").classList.contains("active")) renderModalShotMap();
  };
  document.getElementById("pBowlingStyle").onchange = (e) => {
    const st = e.target.value;
    modalDraftBowlVars = makeDefaultBowlVars(st, Number(document.getElementById("pBowlSkill").value) || 70);
    if (document.getElementById("pane-bowlmap").classList.contains("active")) renderModalBowlMap();
  };
  document.getElementById("bowlMapStyleSelect").onchange = (e) => {
    const st = e.target.value;
    document.getElementById("pBowlingStyle").value = st;
    modalDraftBowlVars = makeDefaultBowlVars(st, Number(document.getElementById("pBowlSkill").value) || 70);
    renderModalBowlMap();
  };

  // Modal Format Switcher (TEST / ODI / T20I)
  document.querySelectorAll("#modalFormatPills .pill").forEach((b) => {
    b.onclick = () => {
      syncDraftFlagsFromUI();
      modalActiveFormat = b.dataset.format;
      applyDraftFlagsToUI();
      refreshModalPhotos();
    };
  });

  ["pFullName", "pJerseyName", "pJerseyNumber", "pRole"].forEach((fid) => {
    document.getElementById(fid).addEventListener("input", updateModalAIPromptLive);
  });

  document.getElementById("btnCloseModal").onclick = () => {
    pendingCreatePhotos = null;
    modalDraftFlags = null;
    document.getElementById("playerModal").classList.remove("open");
  };

  async function handleSideUpload(side, fileInput) {
    const f = fileInput.files[0];
    if (!f || !editingPlayerRef) return;
    const dataUrl = await DB.readFile(f);
    if (modalMode === "CREATE") {
      if (!pendingCreatePhotos) pendingCreatePhotos = emptyPhotoDraft();
      pendingCreatePhotos[modalActiveFormat][side] = dataUrl;
      await refreshModalPhotos();
      showToast(`${modalActiveFormat} ${side.toUpperCase()} photo attached!`);
    } else {
      await DB.savePlayerPhoto(editingPlayerRef.id, modalActiveFormat, side, dataUrl);
      await refreshModalPhotos();
      renderPlayersTab();
      showToast(`${modalActiveFormat} ${side.toUpperCase()} photo saved!`);
    }
    fileInput.value = "";
  }

  async function handleSideClear(side) {
    if (!editingPlayerRef) return;
    if (modalMode === "CREATE") {
      if (pendingCreatePhotos) pendingCreatePhotos[modalActiveFormat][side] = null;
      await refreshModalPhotos();
    } else {
      await DB.removePlayerPhoto(editingPlayerRef.id, modalActiveFormat, side);
      await refreshModalPhotos();
      renderPlayersTab();
    }
    showToast(`${modalActiveFormat} ${side.toUpperCase()} photo removed`);
  }

  document.getElementById("modalFrontUpload").onchange = (e) => handleSideUpload("front", e.target);
  document.getElementById("modalBackUpload").onchange  = (e) => handleSideUpload("back", e.target);
  document.getElementById("btnClearFrontPhoto").onclick = () => handleSideClear("front");
  document.getElementById("btnClearBackPhoto").onclick  = () => handleSideClear("back");

  document.getElementById("btnSavePlayer").onclick = async () => {
    if (!editingPlayerRef) return;
    syncDraftFlagsFromUI();
    const cc = editingPlayerRef.countryCode;
    const list = (state.playersByCountry[cc] || (state.playersByCountry[cc] = [])).map(normalizePlayer);
    state.playersByCountry[cc] = list;

    const fullName = document.getElementById("pFullName").value.trim();
    if (!fullName) return showToast("Player ka Full Name likhein!");

    const formats = {
      TEST: document.getElementById("pFmtTEST").checked,
      ODI:  document.getElementById("pFmtODI").checked,
      T20I: document.getElementById("pFmtT20I").checked
    };
    if (!formats.TEST && !formats.ODI && !formats.T20I) {
      return showToast("Kam se kam ek format (TEST, ODI ya T20I) select karein!");
    }

    const ageRaw = document.getElementById("pAge").value.trim();
    const age = ageRaw ? Math.min(55, Math.max(14, Number(ageRaw))) : null;
    const jerseyName = (document.getElementById("pJerseyName").value.trim() || fullName.split(" ").pop() || "PLAYER").toUpperCase();
    const jRaw = document.getElementById("pJerseyNumber").value.trim();
    const jerseyNumber = jRaw ? Math.min(99, Math.max(1, Number(jRaw))) : null;
    const role = document.getElementById("pRole").value.trim() || "Batsman";
    const city = document.getElementById("pCity").value.trim();
    const region = document.getElementById("pRegion").value.trim();
    const battingHand = document.getElementById("pBattingHand").value === "LHB" ? "LHB" : "RHB";
    const bowlingStyle = document.getElementById("pBowlingStyle").value || "None (Non-Bowler)";
    const batSkill = Math.min(99, Math.max(20, Number(document.getElementById("pBatSkill").value) || 75));
    const bowlSkill = Math.min(99, Math.max(20, Number(document.getElementById("pBowlSkill").value) || 65));
    const grpCheck = HQ.getBowlingGroup(bowlingStyle);
    const savedShotSkills = { ...modalDraftShotSkills };
    const savedBowlVars = grpCheck === "NONE" ? {} : { ...modalDraftBowlVars };

    const xiByFormat = {
      TEST: formats.TEST && !!modalDraftFlags.xiByFormat.TEST,
      ODI:  formats.ODI  && !!modalDraftFlags.xiByFormat.ODI,
      T20I: formats.T20I && !!modalDraftFlags.xiByFormat.T20I
    };
    const captainByFormat = {
      TEST: formats.TEST && !!modalDraftFlags.captainByFormat.TEST,
      ODI:  formats.ODI  && !!modalDraftFlags.captainByFormat.ODI,
      T20I: formats.T20I && !!modalDraftFlags.captainByFormat.T20I
    };
    const vcByFormat = {
      TEST: formats.TEST && !!modalDraftFlags.vcByFormat.TEST,
      ODI:  formats.ODI  && !!modalDraftFlags.vcByFormat.ODI,
      T20I: formats.T20I && !!modalDraftFlags.vcByFormat.T20I
    };

    // Ensure unique Captain / Vice-Captain per format
    ["TEST", "ODI", "T20I"].forEach((f) => {
      if (captainByFormat[f]) list.forEach((x) => { x.captainByFormat[f] = false; });
      if (vcByFormat[f]) list.forEach((x) => { x.vcByFormat[f] = false; });
    });

    if (modalMode === "CREATE") {
      const nid = cc + "_" + String(Date.now()).slice(-6);
      list.push(normalizePlayer({
        id: nid, countryCode: cc, fullName, age, jerseyName, jerseyNumber, role, city, region,
        battingHand, bowlingStyle,
        batSkill, bowlSkill,
        shotSkills: savedShotSkills, bowlVariations: savedBowlVars,
        formats, xiByFormat, captainByFormat, vcByFormat,
        inXI: xiByFormat.ODI || xiByFormat.TEST || xiByFormat.T20I,
        isCaptain: captainByFormat.ODI || captainByFormat.TEST || captainByFormat.T20I,
        isVC: vcByFormat.ODI || vcByFormat.TEST || vcByFormat.T20I,
        career: {
          TEST: { matches: 0, runs: 0, hs: 0, fifties: 0, hundreds: 0, wickets: 0, bestW: 0, bestR: 0 },
          ODI:  { matches: 0, runs: 0, hs: 0, fifties: 0, hundreds: 0, wickets: 0, bestW: 0, bestR: 0 },
          T20I: { matches: 0, runs: 0, hs: 0, fifties: 0, hundreds: 0, wickets: 0, bestW: 0, bestR: 0 }
        }
      }));
      if (pendingCreatePhotos) {
        for (const f of ["TEST", "ODI", "T20I"]) {
          for (const s of ["front", "back"]) {
            if (pendingCreatePhotos[f][s]) {
              await DB.savePlayerPhoto(nid, f, s, pendingCreatePhotos[f][s]);
            }
          }
        }
        pendingCreatePhotos = null;
      }
      saveState();
      document.getElementById("playerModal").classList.remove("open");
      renderAll();
      showToast(`${fullName} (#${jerseyNumber}) squad me add ho gaya!`);
    } else {
      const idx = list.findIndex((x) => x.id === editingPlayerRef.id);
      if (idx === -1) return;
      list[idx] = {
        ...list[idx],
        fullName, age, jerseyName, jerseyNumber, role, city, region,
        battingHand, bowlingStyle,
        batSkill, bowlSkill,
        shotSkills: savedShotSkills, bowlVariations: savedBowlVars,
        formats, xiByFormat, captainByFormat, vcByFormat,
        inXI: xiByFormat.ODI || xiByFormat.TEST || xiByFormat.T20I,
        isCaptain: captainByFormat.ODI || captainByFormat.TEST || captainByFormat.T20I,
        isVC: vcByFormat.ODI || vcByFormat.TEST || vcByFormat.T20I
      };
      saveState();
      document.getElementById("playerModal").classList.remove("open");
      renderAll();
      showToast("Player profile & format squads updated!");
    }
  };

  document.getElementById("btnDeletePlayer").onclick = async () => {
    if (!editingPlayerRef || modalMode === "CREATE") return;
    const targetId = editingPlayerRef.id;
    const cc = editingPlayerRef.countryCode;
    state.playersByCountry[cc] = (state.playersByCountry[cc] || []).filter((x) => x.id !== targetId);
    await DB.removeAllPlayerPhotos(targetId);
    saveState();
    document.getElementById("playerModal").classList.remove("open");
    renderAll();
    showToast("Player deleted!");
  };

  document.getElementById("btnCopyFrontPrompt").onclick = async () => {
    modalPromptSide = "front";
    updateModalAIPromptLive();
    try { await navigator.clipboard.writeText(document.getElementById("pAIPrompt").value); showToast(`${modalActiveFormat} Front AI Prompt copied!`); }
    catch { showToast("Select & copy prompt"); }
  };
  document.getElementById("btnCopyBackPrompt").onclick = async () => {
    modalPromptSide = "back";
    updateModalAIPromptLive();
    try { await navigator.clipboard.writeText(document.getElementById("pAIPrompt").value); showToast(`${modalActiveFormat} Back AI Prompt copied!`); }
    catch { showToast("Select & copy prompt"); }
  };

  document.getElementById("btnExportBackup").onclick = async () => {
    const assets = await DB.getAll();
    const blob = new Blob([JSON.stringify({ version: 15, state, assets })], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "abristan_cricket_hq_v15_backup.json"; a.click();
    showToast("Full backup downloaded!");
  };
  document.getElementById("importBackupInput").onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    const data = JSON.parse(await f.text());
    if (data.state) { const jNeeds = (data.state.rosterSyncVersion !== ROSTER_SYNC_VER); state = applyRosterSync(normalizeStatePlayers({ ...getDefaultState(), ...data.state }), jNeeds); saveState(); }
    if (data.assets) { for (const [k, v] of Object.entries(data.assets)) await DB.save(k, v); }
    renderAll(); showToast("Backup restored!");
  };

  function safeRun(fn) {
    try { fn(); } catch (e) { console.error(e); }
  }

  function renderAll() {
    if (HQ.TournamentsSeries) HQ.TournamentsSeries.ensureV14State(state);
    safeRun(updateHeader);
    safeRun(renderHQTab);
    safeRun(renderSeriesTabWrapper);
    safeRun(renderWorldCupTab);
    safeRun(renderACLTab);
    safeRun(renderRankingsTab);
    safeRun(renderRecordsTab);
    safeRun(renderPlayersTab);
    safeRun(renderKitsTab);
    safeRun(renderStadiumsTab);
  }

  // ==================== GITHUB CLOUD SYNC MODAL (v12) ====================
  async function openCloudSyncModal() {
    const cfg = HQ.CloudSync ? await HQ.CloudSync.hydrateConfig(DB) : { token: "", gistId: "", includeAssets: true, autoSync: false, lastSyncedAt: "" };
    document.getElementById("cloudTokenInput").value = cfg.token || "";
    document.getElementById("cloudGistIdInput").value = cfg.gistId || "";
    document.getElementById("cloudIncludeAssets").checked = cfg.includeAssets !== false;
    document.getElementById("cloudAutoSync").checked = !!cfg.autoSync;
    document.getElementById("cloudStatusText").textContent = cfg.lastSyncedAt
      ? ("Last GitHub Sync: " + cfg.lastSyncedAt + " (Offline Dual-Save Active)")
      : "Offline Auto-Save (LocalStorage + IndexedDB): Active · GitHub Sync Ready";
    try { window.history.pushState({ abristanView: "modal" }, ""); } catch {}
    document.getElementById("cloudSyncModal").classList.add("open");
  }

  document.getElementById("btnOpenCloudSync").onclick = openCloudSyncModal;
  document.getElementById("btnCloseCloudModal").onclick = () => {
    document.getElementById("cloudSyncModal").classList.remove("open");
  };
  document.getElementById("btnCopyGistId").onclick = async () => {
    const gid = document.getElementById("cloudGistIdInput").value.trim();
    if (!gid) return showToast("Pehle Save to GitHub Cloud karein!");
    try { await navigator.clipboard.writeText(gid); showToast("Gist ID copied!"); }
    catch { showToast("Select & copy Gist ID"); }
  };

  document.getElementById("btnCloudPush").onclick = async () => {
    if (!HQ.CloudSync) return;
    const statusEl = document.getElementById("cloudStatusText");
    const cfg = {
      token: document.getElementById("cloudTokenInput").value.trim(),
      gistId: document.getElementById("cloudGistIdInput").value.trim(),
      includeAssets: document.getElementById("cloudIncludeAssets").checked,
      autoSync: document.getElementById("cloudAutoSync").checked
    };
    statusEl.textContent = "Uploading to GitHub Private Cloud...";
    const res = await HQ.CloudSync.pushToGitHub({ state, DB, cfg });
    if (res.ok) {
      document.getElementById("cloudGistIdInput").value = res.gistId;
      statusEl.textContent = "Synced to GitHub Private Gist (" + res.savedAt + ")";
      showToast("Saved to GitHub Cloud! Gist ID saved.");
    } else {
      statusEl.textContent = res.error;
      showToast(res.error);
    }
  };

  document.getElementById("btnCloudPull").onclick = async () => {
    if (!HQ.CloudSync) return;
    const statusEl = document.getElementById("cloudStatusText");
    const cfg = {
      token: document.getElementById("cloudTokenInput").value.trim(),
      gistId: document.getElementById("cloudGistIdInput").value.trim(),
      includeAssets: document.getElementById("cloudIncludeAssets").checked,
      autoSync: document.getElementById("cloudAutoSync").checked
    };
    statusEl.textContent = "Downloading from GitHub Private Cloud...";
    const res = await HQ.CloudSync.pullFromGitHub({ DB, cfg });
    if (res.ok && res.state) {
      const cloudNeedsSync = (res.state.rosterSyncVersion !== ROSTER_SYNC_VER);
      state = applyRosterSync(normalizeStatePlayers({ ...getDefaultState(), ...res.state }), cloudNeedsSync);
      saveState();
      renderAll();
      statusEl.textContent = "Restored from GitHub Cloud (" + res.savedAt + ", " + res.assetsCount + " media files)";
      showToast("Cloud Data & Photos Restored!");
    } else {
      statusEl.textContent = res.error || "Restore failed";
      showToast(res.error || "Restore failed");
    }
  };

  // ==================== LIFECYCLE AUTO-SAVE & SMART BACK BUTTON LOCK ====================
  window.addEventListener("pagehide", () => { saveState(); });
  window.addEventListener("beforeunload", () => { saveState(); });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") saveState();
  });

  // Seed history state so phone Back button closes open modals/arena instead of losing place
  try { window.history.replaceState({ abristanRoot: true }, ""); } catch {}
  try { window.history.pushState({ abristanGuard: true }, ""); } catch {}

  let lastBackHintTs = 0;
  window.addEventListener("popstate", () => {
    saveState();
    // 1. Check Full-Screen Landscape Match Arena first
    if (HQ.LiveMatchUI && HQ.LiveMatchUI.isArenaOpen && HQ.LiveMatchUI.isArenaOpen()) {
      const action = HQ.LiveMatchUI.handleBackPress();
      try { window.history.pushState({ abristanGuard: true }, ""); } catch {}
      if (action === "rerender" || action === "closed") renderLiveMatch();
      return;
    }
    // 2. Check any open in-app modal
    const openModalIds = ["cloudSyncModal", "playerModal", "confirmModal", "renameVenueModal"];
    for (const mid of openModalIds) {
      const el = document.getElementById(mid);
      if (el && el.classList.contains("open")) {
        el.classList.remove("open");
        try { window.history.pushState({ abristanGuard: true }, ""); } catch {}
        return;
      }
    }
    // 3. Double-back protection on root screen so accidental Back never exits abruptly
    const now = Date.now();
    if (now - lastBackHintTs > 2400) {
      lastBackHintTs = now;
      try { window.history.pushState({ abristanGuard: true }, ""); } catch {}
      showToast("Data Auto-Saved! Bahar jane ke liye dobara Back dabayein.");
    }
  });

  window.__ABRISTAN_BOOTED__ = true;
  renderAll();
  hydrateFromIndexedDB();
})();
