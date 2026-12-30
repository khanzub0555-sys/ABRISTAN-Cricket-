// File: app.js (Flat root file)
(function () {
  const HQ = window.AbristanHQ;
  const DB = HQ.AssetDB;
  const Engine = HQ.MatchEngine;
  const STATE_KEY = "abristan_hq_state_master";
  const SAFETY_BAK_KEY = "abristan_hq_state_safety_bak";
  const LIVE_RESUME_KEY = "abristan_hq_live_resume_v1";
  const UNIV_KEY_PREFIX = "abristan_hq_univ_";

  function clone(obj) {
    if (obj === null || obj === undefined) return obj;
    return JSON.parse(JSON.stringify(obj));
  }

  let storageHydrated = false;
  try {
    ["abristan_squad_v2", "abristan_hq_full_state_v2", "abristan_hq_v3_state", "abristan_hq_v4_state"].forEach((k) => {
      localStorage.removeItem(k);
    });
  } catch {}

  function makeACLState(teams, stadiums) {
    if (HQ.ACLModule) {
      const acl = HQ.ACLModule.makeSixTeamACL(teams || HQ.DEFAULT_ACL_TEAMS, stadiums || HQ.DEFAULT_STADIUMS);
      return acl;
    }
    return { version: "1.01.23", userTeamId: "ACL1", teams: [], table: [], schedule: [], playoffs: {}, auctionPool: [], auctionIdx: 0, currentBid: 2, highestBidderId: null, bidLog: [], records: { champions: [], topScorers: {}, topWicketTakers: {}, highestTeamScore: "0/0" } };
  }

  function buildAuctionPool(playersByCountry) {
    return HQ.ACLModule ? HQ.ACLModule.buildPool(playersByCountry) : [];
  }

  function getDefaultState() {
    const countries = JSON.parse(JSON.stringify(HQ.DEFAULT_COUNTRIES));
    const stadiums = JSON.parse(JSON.stringify(HQ.DEFAULT_STADIUMS));
    const playersByCountry = JSON.parse(JSON.stringify(HQ.DEFAULT_PLAYERS_BY_COUNTRY));
    const acl = makeACLState(HQ.DEFAULT_ACL_TEAMS, stadiums);
    acl.auctionPool = buildAuctionPool(playersByCountry);
    return {
      activeGender: "MEN",
      controlledCountry: "ABR",
      matchDifficulty: "MEDIUM",
      activeScheduleFilter: "ALL",
      scoutedProspects: [],
      academyPool: [],
      domesticCup: null,
      universes: { MEN: null, WOMEN: null },
      fundMillions: 555,
      activeKitFormat: "ODI",
      activeMatchFormat: "ODI",
      activeRankFormat: "ODI",
      activeSquadCountry: "ABR",
      activeSquadFormat: "ODI",
      activeSquadXIView: "XI",
      rosterSyncVersion: 10123,
      activeCareerCat: "BAT",
      activeTeamRecFmt: "ODI",
      activeTeamRecCountry: "ABR",
      activeVenueCountry: "ABR",
      activeRecSubTab: "CAREER",
      activeRecFormat: "ODI",
      activeRecCountry: "ALL",
      activeRecComp: "ALL",
      activeRecVenueSplit: "ALL",
      matchLedger: [],
      activeACLSubTab: "AUCTION",
      wcHostCode: "ABR",
      wcExcludedCode: "HKG",
      countries,
      stadiums,
      playersByCountry,
      worldCup: Engine.createWorldCupState(countries, "ABR", "HKG", "ODI"),
      acl,
      h2h: {}, // key: "ABR_IND_ODI" -> { p, wA, wB, d }
      streakLog: [],
      history: [],
      savedMatchHistory: [],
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

  const VALID_BOWLING_STYLES = new Set((HQ.BOWLING_SUBCATEGORIES || []).map((x) => x.id));
  function normalizePlayer(p) {
    if (!p) return p;
    if (p._nver === 10123 && p.career && p.career.TEST && p.career.ODI && p.career.T20I && p.formats && p.xiByFormat && p.orderByFormat) return p;
    if (!p.formats) p.formats = { TEST: true, ODI: true, T20I: true };
    if (!p.xiByFormat) p.xiByFormat = { TEST: !!p.inXI, ODI: !!p.inXI, T20I: !!p.inXI };
    if (!p.captainByFormat) p.captainByFormat = { TEST: !!p.isCaptain, ODI: !!p.isCaptain, T20I: !!p.isCaptain };
    if (!p.vcByFormat) p.vcByFormat = { TEST: !!p.isVC, ODI: !!p.isVC, T20I: !!p.isVC };
    if (!p.battingHand || (p.battingHand !== "RHB" && p.battingHand !== "LHB")) p.battingHand = "RHB";
    if (p.bowlingStyle === "RA Off Spinner") p.bowlingStyle = "Right Arm Off Break";
    if (p.bowlingStyle === "RA Leg Spinner") p.bowlingStyle = "Right Arm Leg Break";
    if (!p.bowlingStyle || !VALID_BOWLING_STYLES.has(p.bowlingStyle)) {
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
    if (!p.orderByFormat) p.orderByFormat = { TEST: 99, ODI: 99, T20I: 99 };
    if (typeof p.confidence !== "number") p.confidence = 70;
    if (typeof p.formScore !== "number") p.formScore = p.form === "HOT" ? 76 : p.form === "COLD" ? 28 : 60;
    if (!p.form) p.form = p.formScore >= 85 ? "ON FIRE" : p.formScore >= 70 ? "HOT" : p.formScore < 35 ? "COLD" : "NORMAL";
    if (typeof p.fatigue !== "number") p.fatigue = 0;
    if (typeof p.trainingSessions !== "number") p.trainingSessions = 0;
    if (typeof p.goodBatStreak !== "number") p.goodBatStreak = 0;
    if (typeof p.goodBowlStreak !== "number") p.goodBowlStreak = 0;
    if (typeof p.skillUpsEarned !== "number") p.skillUpsEarned = 0;
    ["TEST", "ODI", "T20I"].forEach((f) => {
      if (!p.career) p.career = {};
      const c = p.career[f] || (p.career[f] = {});
      const defs = {
        matches: 0, innings: 0, notOuts: 0, runs: 0, hs: 0, ballsFaced: 0, fours: 0, sixes: 0, fifties: 0, hundreds: 0,
        bowlBalls: 0, maidens: 0, runsConceded: 0, wickets: 0, bestW: 0, bestR: 0, fourW: 0, fiveW: 0,
        catches: 0, runOuts: 0, wkCatches: 0, stumpings: 0,
        batRatingPts: 0, bowlRatingPts: 0, arRatingPts: 0,
        potmAwards: 0, pottAwards: 0,
        fastest50Balls: 0, fastest100Balls: 0, innsTo1000: 0, matchesTo50W: 0,
        cur50Streak: 0, cur100Streak: 0,
        htWickets: 0, htFours: 0, htSixes: 0, htMaidens: 0, htFifties: 0, htHundreds: 0,
        s6Wickets: 0, s6Fours: 0, s6Sixes: 0, s6Maidens: 0, s6Fifties: 0, s6Hundreds: 0
      };
      Object.keys(defs).forEach((k) => { if (typeof c[k] !== "number") c[k] = defs[k]; });
    });
    p._nver = 10123;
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

  const ROSTER_SYNC_VER = 10123;

  // Measure how much real user progress a state contains (so an empty default state can NEVER overwrite saved records!)
  function computeRichness(st) {
    if (!st || typeof st !== "object") return 0;
    let score = 0;
    if (Array.isArray(st.history)) score += st.history.length * 100;
    if (Array.isArray(st.trophies)) score += st.trophies.length * 60;
    if (Array.isArray(st.seriesList)) score += st.seriesList.length * 40;
    if (st.h2h && typeof st.h2h === "object") score += Object.keys(st.h2h).length * 30;
    const abrList = (st.playersByCountry && Array.isArray(st.playersByCountry["ABR"])) ? st.playersByCountry["ABR"] : [];
    abrList.forEach((p) => {
      if (!p || !p.career) return;
      ["TEST", "ODI", "T20I"].forEach((f) => {
        const c = p.career[f];
        if (c) score += ((c.matches || 0) * 20) + ((c.runs || 0) > 0 ? 15 : 0) + ((c.wickets || 0) > 0 ? 15 : 0);
      });
    });
    if (Array.isArray(st.stadiums)) {
      st.stadiums.forEach((s) => { if (s && s.records && s.records.matches > 0) score += s.records.matches * 10; });
    }
    if (st.acl && Array.isArray(st.acl.schedule)) {
      score += st.acl.schedule.filter((m) => m && m.played).length * 15;
    }
    if (Array.isArray(st.streakLog)) score += st.streakLog.length * 35;
    if (st.activeLiveMatch && st.activeLiveMatch.status !== "FINISHED") score += 45;
    if (st.activeGender === "WOMEN" && abrList.length > 0) score += abrList.length * 15;
    return score;
  }

  // NON-DESTRUCTIVE Schema Upgrade: NEVER wipes user's players, career stats, ratings, records, series, or trophies!
  // Only when forceResetAbr === true (user clicked "Apply 23 Squad") does it apply the 23 default Men's players.
  function applyRosterSync(st, forceResetAbr) {
    if (!st) return st;
    const isWomen = st.activeGender === "WOMEN";
    if (!st.playersByCountry) st.playersByCountry = {};

    // 1. Only touch ABR roster if user explicitly clicked "Apply 23 Squad" OR Men's ABR roster is completely missing on first boot
    const curAbr = Array.isArray(st.playersByCountry["ABR"]) ? st.playersByCountry["ABR"] : [];
    if (forceResetAbr && !isWomen) {
      const byId = {};
      const byName = {};
      curAbr.forEach((p) => {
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
      curAbr.forEach((p) => {
        if (!p || !p.fullName) return;
        const inNew = freshDefaults.some((d) => d.id === p.id || d.fullName.trim().toLowerCase() === p.fullName.trim().toLowerCase());
        if (!inNew && !matchedIds.has(p.id)) {
          const copy = normalizePlayer({ ...p });
          copy.inXI = false;
          copy.xiByFormat = { TEST: false, ODI: false, T20I: false };
          merged.push(copy);
        }
      });
      st.playersByCountry["ABR"] = merged;
    } else {
      // Preserve ALL user players, custom names, Playing XI, orderByFormat & career stats 100%!
      st.playersByCountry["ABR"] = curAbr.map(normalizePlayer);
    }

    // 2. Ensure ALL 50 nations (15 TEST / 30 ODI / 50 T20I), their stadiums & eligibleFormats exist (NEVER erase existing records/ratings!)
    const defCountries = isWomen && HQ.WomensData ? HQ.WomensData.buildWomensCountryList() : (HQ.DEFAULT_COUNTRIES || []);
    if (!Array.isArray(st.countries)) st.countries = [];
    defCountries.forEach((defC) => {
      const existing = st.countries.find((x) => x.code === defC.code);
      if (!existing) {
        st.countries.push(clone(defC));
      } else {
        if (!existing.teamRecords) existing.teamRecords = clone(defC.teamRecords);
        existing.eligibleFormats = clone(defC.eligibleFormats || { TEST: true, ODI: true, T20I: true });
      }
    });
    if (!Array.isArray(st.stadiums)) st.stadiums = [];
    (HQ.DEFAULT_STADIUMS || []).forEach((defS) => {
      if (!st.stadiums.some((x) => x.id === defS.id)) {
        st.stadiums.push(clone(defS));
      }
    });
    if (!Array.isArray(st.matchLedger)) st.matchLedger = [];

    // 3. Gently add missing fields to opponent squads without overwriting any played stats
    const defPbc = isWomen && HQ.WomensData ? HQ.WomensData.buildWomensPlayersByCountry() : (HQ.DEFAULT_PLAYERS_BY_COUNTRY || {});
    Object.keys(defPbc).forEach((cc) => {
      if (cc === "ABR") return;
      const curList = st.playersByCountry[cc] || [];
      const defList = defPbc[cc] || [];
      if (!curList.length) {
        st.playersByCountry[cc] = clone(defList);
      } else {
        const mergedList = [...curList];
        defList.forEach((dp) => {
          if (!mergedList.some((x) => x.id === dp.id || (x.fullName && dp.fullName && x.fullName.toLowerCase() === dp.fullName.toLowerCase()))) {
            mergedList.push(clone(dp));
          }
        });
        st.playersByCountry[cc] = mergedList.map((pl, idx) => {
          const dp = defList.find((x) => x.id === pl.id) || defList[idx];
          const np = normalizePlayer(pl);
          if (dp) {
            ["TEST", "ODI", "T20I"].forEach((f) => {
              const s = np.career[f];
              if (dp.career && dp.career[f] && !s.batRatingPts && !s.bowlRatingPts && s.matches === 0) {
                np.career[f] = { ...dp.career[f], ...s };
              }
              if (s && s.matches > 0) {
                if (!s.potmAwards) s.potmAwards = Math.max(0, Math.round(s.matches * 0.08));
                if (!s.pottAwards) s.pottAwards = Math.max(0, Math.round(s.matches * 0.02));
                if (!s.fastest50Balls && s.fifties > 0) s.fastest50Balls = (f === "T20I" ? 20 : f === "ODI" ? 31 : 52) + ((idx * 3) % 15);
                if (!s.fastest100Balls && s.hundreds > 0) s.fastest100Balls = (f === "T20I" ? 45 : f === "ODI" ? 68 : 108) + ((idx * 5) % 24);
                if (!s.innsTo1000 && s.runs >= 1000) s.innsTo1000 = Math.max(18, Math.round(22 + (95 - (np.batSkill || 75)) * 0.8));
                if (!s.matchesTo50W && s.wickets >= 50) s.matchesTo50W = Math.max(11, Math.round(16 + (95 - (np.bowlSkill || 75)) * 0.6));
              }
            });
            if (!pl.orderByFormat) np.orderByFormat = clone(dp.orderByFormat || { TEST: idx + 1, ODI: idx + 1, T20I: idx + 1 });
          }
          return np;
        });
      }
    });

    // 4. Upgrade ACL only if missing or unplayed legacy format (NEVER wipe an active ACL season!)
    if (HQ.ACLModule) {
      const aclHasProgress = st.acl && Array.isArray(st.acl.schedule) && st.acl.schedule.some((m) => m && m.played);
      if (!aclHasProgress) HQ.ACLModule.ensureSixTeamACL(st);
      else {
        if (!st.acl.bidLog) st.acl.bidLog = [];
        if (!st.acl.playoffs) st.acl.playoffs = { q1: null, elim: null, q2: null, final: null };
      }
    }

    if (st.activeSquadFormat === "ALL") st.activeSquadFormat = "ODI";
    if (!st.controlledCountry) st.controlledCountry = "ABR";
    if (!st.activeGender) st.activeGender = "MEN";
    if (!st.matchDifficulty || st.matchDifficulty === "REALISTIC") st.matchDifficulty = st.matchDifficulty === "REALISTIC" ? "HARD" : "MEDIUM";
    if (st.matchDifficulty === "NORMAL") st.matchDifficulty = "MEDIUM";
    HQ._activeDifficulty = st.matchDifficulty;
    if (HQ.AcademyModule) HQ.AcademyModule.ensureAcademyState(st);
    if (HQ.ContractsModule) HQ.ContractsModule.ensureContractsState(st);
    st.rosterSyncVersion = ROSTER_SYNC_VER;
    return st;
  }

  function tryParseStoredKey(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      return (obj && typeof obj === "object") ? obj : null;
    } catch {
      return null;
    }
  }

  function loadState() {
    try {
      const primary = tryParseStoredKey(STATE_KEY);
      const safety  = tryParseStoredKey(SAFETY_BAK_KEY);

      // Pick whichever of primary vs safety has valid data (if primary was corrupted or accidentally blanked, auto-recover from safety!)
      let best = primary;
      if (!best && safety) best = safety;
      else if (best && safety && computeRichness(best) === 0 && computeRichness(safety) > 0) {
        best = safety;
      }

      if (best) {
        const combined = normalizeStatePlayers({ ...getDefaultState(), ...best });
        if (!combined.activeLiveMatch || combined.activeLiveMatch.status === "FINISHED") {
          const liveRec = tryParseStoredKey(LIVE_RESUME_KEY);
          if (liveRec && liveRec.session && liveRec.session.status !== "FINISHED" && (!liveRec.gender || liveRec.gender === (combined.activeGender || "MEN"))) {
            combined.activeLiveMatch = liveRec.session;
          }
        }
        return applyRosterSync(combined, false);
      }

      for (const prevKey of ["abristan_hq_v11_state", "abristan_hq_v10_state", "abristan_hq_v9_state", "abristan_hq_v8_state"]) {
        const prevObj = tryParseStoredKey(prevKey);
        if (prevObj) {
          const migrated = applyRosterSync(normalizeStatePlayers({ ...getDefaultState(), ...prevObj }), false);
          migrated._savedAt = Date.now();
          try { localStorage.setItem(STATE_KEY, JSON.stringify(migrated)); } catch {}
          return migrated;
        }
      }
      return normalizeStatePlayers(getDefaultState());
    } catch (err) {
      console.error("loadState error:", err);
      return normalizeStatePlayers(getDefaultState());
    }
  }

  // Strip bulky display-only caches before persisting to localStorage so we NEVER exceed mobile Chrome's 5MB quota!
  function trimLiveMatchForStorage(sess) {
    if (!sess || sess.status === "FINISHED") return null;
    const copy = clone(sess);
    (copy.innings || []).forEach((inn) => {
      if (Array.isArray(inn.commentary) && inn.commentary.length > 30) inn.commentary = inn.commentary.slice(0, 30);
      if (Array.isArray(inn.shotEvents) && inn.shotEvents.length > 25) inn.shotEvents = inn.shotEvents.slice(-25);
    });
    return copy;
  }

  let _liveSaveTimer = null;
  function flushLiveMatchNow(sess) {
    if (_liveSaveTimer) { clearTimeout(_liveSaveTimer); _liveSaveTimer = null; }
    const clean = trimLiveMatchForStorage(sess);
    const payloadStr = clean ? JSON.stringify({ savedAt: Date.now(), gender: state ? state.activeGender : "MEN", session: clean }) : null;
    try {
      if (payloadStr) localStorage.setItem(LIVE_RESUME_KEY, payloadStr);
      else localStorage.removeItem(LIVE_RESUME_KEY);
    } catch {}
    if (DB && typeof DB.saveLiveMatch === "function") {
      DB.saveLiveMatch(payloadStr).catch(() => {});
    }
  }
  function persistLiveMatchDedicated(sess, immediate) {
    if (immediate) { flushLiveMatchNow(sess); return; }
    if (_liveSaveTimer) clearTimeout(_liveSaveTimer);
    _liveSaveTimer = setTimeout(() => flushLiveMatchNow(state ? state.activeLiveMatch : sess), 1200);
  }

  function buildLeanPersistPayload(st) {
    const out = { ...st };
    out.universes = { MEN: null, WOMEN: null };
    out.lastMatch = null;
    if (out.activeLiveMatch) out.activeLiveMatch = trimLiveMatchForStorage(out.activeLiveMatch);
    return out;
  }

  function updateSaveBadge(ok, extraTxt) {
    const el = document.getElementById("headerSaveStatus");
    if (!el) return;
    const mCnt = Array.isArray(state.history) ? state.history.length : 0;
    el.textContent = ok ? (`Saved ✓ (${mCnt}M)` + (extraTxt ? " " + extraTxt : "")) : "Saving...";
  }

  let _saveTimer = null;
  let _lastSafetyBakTs = 0;

  function flushSaveStateNow(forceSafety) {
    if (_saveTimer) { clearTimeout(_saveTimer); _saveTimer = null; }
    if (!storageHydrated && computeRichness(state) === 0) return;

    state._savedAt = Date.now();
    const lean = buildLeanPersistPayload(state);
    const jsonStr = JSON.stringify(lean);
    let lsOk = false;

    flushLiveMatchNow(state.activeLiveMatch);

    try {
      localStorage.setItem(STATE_KEY, jsonStr);
      lsOk = true;
    } catch (err) {
      try {
        const superLean = { ...lean, activeLiveMatch: null };
        localStorage.setItem(STATE_KEY, JSON.stringify(superLean));
        lsOk = true;
      } catch (e2) {
        console.warn("localStorage quota full — IndexedDB holds full save:", e2);
      }
    }

    const nowTs = Date.now();
    if ((forceSafety || (nowTs - _lastSafetyBakTs > 15000)) && computeRichness(state) > 0) {
      _lastSafetyBakTs = nowTs;
      try { localStorage.setItem(SAFETY_BAK_KEY, jsonStr); } catch {}
      if (DB && typeof DB.saveSafetyBackup === "function") {
        DB.saveSafetyBackup(jsonStr).catch(() => {});
      }
    }

    if (DB && typeof DB.saveAppState === "function") {
      DB.saveAppState(jsonStr).catch(() => {});
    }
    updateSaveBadge(true, lsOk ? "" : "IDB");
    updateHeader();
  }

  function saveState(immediate) {
    if (immediate === true) {
      flushSaveStateNow(true);
      return;
    }
    if (_saveTimer) clearTimeout(_saveTimer);
    _saveTimer = setTimeout(() => flushSaveStateNow(false), 650);
  }

  async function hydrateFromIndexedDB() {
    if (!DB || typeof DB.getAppState !== "function") {
      storageHydrated = true;
      return;
    }
    try {
      const idbMain = await DB.getAppState();
      const idbSafe = typeof DB.getSafetyBackup === "function" ? await DB.getSafetyBackup() : null;

      // Pick the richest/newest valid IndexedDB candidate
      let idbCand = idbMain;
      if (!idbCand && idbSafe) idbCand = idbSafe;
      else if (idbCand && idbSafe && computeRichness(idbCand) === 0 && computeRichness(idbSafe) > 0) {
        idbCand = idbSafe;
      }

      if (idbCand && typeof idbCand === "object") {
        const localRich = computeRichness(state);
        const idbRich = computeRichness(idbCand);
        const localTs = Number(state._savedAt) || 0;
        const idbTs = Number(idbCand._savedAt) || 0;
        const hadLocal = !!localStorage.getItem(STATE_KEY);

        // Protect user data: ALWAYS restore IndexedDB if local is blank while IDB has real progress, OR if IDB is newer!
        const shouldRestoreIDB = (localRich === 0 && idbRich > 0) || (!hadLocal && idbRich >= 0) || (idbTs > localTs && idbRich >= localRich);

        if (shouldRestoreIDB) {
          state = applyRosterSync(normalizeStatePlayers({ ...getDefaultState(), ...idbCand }), false);
          storageHydrated = true;
          flushSaveStateNow();
          renderAll();
          if (idbRich > 0 && localRich === 0) {
            showToast("Saved Career & Records Restored Safely!");
          }
          return;
        }
      }
      if ((!state.activeLiveMatch || state.activeLiveMatch.status === "FINISHED") && typeof DB.getLiveMatch === "function") {
        const idbLive = await DB.getLiveMatch();
        if (idbLive && idbLive.session && idbLive.session.status !== "FINISHED" && (!idbLive.gender || idbLive.gender === (state.activeGender || "MEN"))) {
          state.activeLiveMatch = idbLive.session;
          showToast("Live Match Auto-Recovered! Resume karne ke liye HQ/Match tab dekhein.");
        }
      }
      storageHydrated = true;
      if (computeRichness(state) > 0) {
        flushSaveStateNow();
      } else {
        updateSaveBadge(true);
      }
    } catch (err) {
      console.error("hydrateFromIndexedDB error:", err);
      storageHydrated = true;
    }
  }

  function showToast(msg) {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.style.display = "block";
    clearTimeout(window._tt);
    window._tt = setTimeout(() => { t.style.display = "none"; }, 2600);
  }

  let activeTabId = "tab-hq";
  const dirtyTabs = new Set(["tab-hq","tab-match","tab-schedule","tab-series","tab-worldcup","tab-acl","tab-rankings","tab-records","tab-milestones","tab-players","tab-kits","tab-stadiums","tab-history"]);

  function renderSingleTab(tabId) {
    dirtyTabs.delete(tabId);
    if (HQ.TournamentsSeries) HQ.TournamentsSeries.ensureV14State(state);
    if (tabId === "tab-hq") safeRun(renderHQTab);
    else if (tabId === "tab-match") safeRun(renderMatchCentreTab);
    else if (tabId === "tab-schedule") safeRun(renderScheduleTab);
    else if (tabId === "tab-series") safeRun(renderSeriesTabWrapper);
    else if (tabId === "tab-worldcup") safeRun(renderWorldCupTab);
    else if (tabId === "tab-acl") safeRun(renderACLTab);
    else if (tabId === "tab-rankings") safeRun(renderRankingsTab);
    else if (tabId === "tab-records") safeRun(renderRecordsTab);
    else if (tabId === "tab-milestones") safeRun(renderMilestonesTab);
    else if (tabId === "tab-players") safeRun(renderPlayersTab);
    else if (tabId === "tab-kits") safeRun(renderKitsTab);
    else if (tabId === "tab-stadiums") safeRun(renderStadiumsTab);
    else if (tabId === "tab-history") safeRun(renderDedicatedHistoryTab);
  }

  function switchTab(tabId) {
    const target = document.getElementById(tabId);
    if (!target) return;
    activeTabId = tabId;
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabId));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === tabId));
    if (dirtyTabs.has(tabId)) {
      renderSingleTab(tabId);
    }
  }

  function getUserCode() {
    return (state && state.controlledCountry) ? state.controlledCountry : "ABR";
  }

  const UNIVERSE_FIELDS = [
    "fundMillions", "controlledCountry", "activeSquadCountry", "activeVenueCountry",
    "activeTeamRecCountry", "wcHostCode", "wcExcludedCode", "countries", "stadiums",
    "playersByCountry", "worldCup", "tournaments", "acl", "seriesList", "incomingOffers",
    "seriesBuilder", "trophies", "financeLog", "seriesAwards", "boardContracts", "academyPool", "streakLog", "matchLedger", "h2h", "history",
    "lastMatch", "activeLiveMatch"
  ];

  function createFreshWomensUniverse() {
    const countries = HQ.WomensData ? HQ.WomensData.buildWomensCountryList() : clone(HQ.DEFAULT_COUNTRIES);
    const stadiums = clone(HQ.DEFAULT_STADIUMS);
    const playersByCountry = HQ.WomensData ? HQ.WomensData.buildWomensPlayersByCountry() : { ABR: [] };
    const wAclTeams = HQ.WomensData ? HQ.WomensData.buildWomensACLTeams() : clone(HQ.DEFAULT_ACL_TEAMS);
    const acl = makeACLState(wAclTeams, stadiums);
    acl.auctionPool = buildAuctionPool(playersByCountry);
    return {
      fundMillions: 555,
      controlledCountry: "ABR",
      activeSquadCountry: "ABR",
      activeVenueCountry: "ABR",
      activeTeamRecCountry: "ABR",
      wcHostCode: "ABR",
      wcExcludedCode: "HKG",
      countries,
      stadiums,
      playersByCountry,
      worldCup: Engine.createWorldCupState(countries, "ABR", "HKG", "ODI", "ABR"),
      tournaments: HQ.TournamentsSeries ? {
        T20WC: HQ.TournamentsSeries.createCupState("T20WC", countries, "ABR", {}),
        OLYMPICS: HQ.TournamentsSeries.createCupState("OLYMPICS", countries, "ABR", {}),
        ASSOCIATE: HQ.TournamentsSeries.createCupState("ASSOCIATE", countries, "ABR", { format: "ODI" }),
        CHAMPIONS: HQ.TournamentsSeries.createCupState("CHAMPIONS", countries, "ABR", { includeAbr: true })
      } : null,
      acl,
      seriesList: [],
      incomingOffers: [],
      seriesBuilder: null,
      trophies: [],
      financeLog: [{ date: new Date().toLocaleDateString(), label: "ABRISTAN Women's Cricket Board Opening Reserve", amount: 555 }],
      seriesAwards: [],
      h2h: {},
      history: [],
      lastMatch: null,
      activeLiveMatch: null
    };
  }

  function snapshotActiveUniverse() {
    const snap = {};
    UNIVERSE_FIELDS.forEach((k) => { snap[k] = state[k]; });
    return clone(snap);
  }

  async function switchGenderUniverse(targetGender) {
    const nextG = targetGender === "WOMEN" ? "WOMEN" : "MEN";
    const curG = state.activeGender === "WOMEN" ? "WOMEN" : "MEN";
    if (nextG === curG) return;

    if (HQ.LiveMatchUI) HQ.LiveMatchUI.closeArena();

    // 1. Save current universe snapshot to its OWN dedicated localStorage key + IndexedDB!
    const curSnap = snapshotActiveUniverse();
    curSnap.lastMatch = null;
    try { localStorage.setItem(UNIV_KEY_PREFIX + curG, JSON.stringify(curSnap)); } catch {}
    if (DB && typeof DB.saveUniverse === "function") {
      try { await DB.saveUniverse(curG, curSnap); } catch {}
    }

    // 2. Load target universe from IndexedDB or dedicated localStorage key (or create fresh Women's universe!)
    let targetSnap = null;
    if (DB && typeof DB.getUniverse === "function") {
      try { targetSnap = await DB.getUniverse(nextG); } catch {}
    }
    if (!targetSnap) {
      targetSnap = tryParseStoredKey(UNIV_KEY_PREFIX + nextG);
    }
    if (!targetSnap && state.universes && state.universes[nextG]) {
      targetSnap = state.universes[nextG];
    }
    if (!targetSnap || !Array.isArray(targetSnap.countries) || !targetSnap.countries.length) {
      targetSnap = nextG === "WOMEN" ? createFreshWomensUniverse() : snapshotActiveUniverse();
    }

    UNIVERSE_FIELDS.forEach((k) => {
      if (targetSnap[k] !== undefined) state[k] = clone(targetSnap[k]);
    });
    state.activeGender = nextG;
    if (!state.controlledCountry) state.controlledCountry = "ABR";
    normalizeStatePlayers(state);
    if (HQ.TournamentsSeries) HQ.TournamentsSeries.ensureV14State(state);
    if (HQ.ACLModule) HQ.ACLModule.ensureSixTeamACL(state);

    ["matchOpponent", "squadCountrySelect", "venueCountrySelect", "wcHostSelect", "wcExcludeSelect"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = "";
    });
    storageHydrated = true;
    saveState(true);
    renderAll();
    const uName = state.countries.find((c) => c.code === getUserCode())?.name || getUserCode();
    showToast(nextG === "WOMEN"
      ? `Switched to ${uName} Women's Cricket! Men's data safely saved.`
      : `Switched back to ${uName} Men's Cricket! Women's data safely saved.`);
  }

  function switchControlledCountry(newCode) {
    if (!newCode || !state.countries.some((c) => c.code === newCode)) return;
    state.controlledCountry = newCode;
    state.activeSquadCountry = newCode;
    state.activeTeamRecCountry = newCode;
    const oppSel = document.getElementById("matchOpponent");
    if (oppSel) oppSel.innerHTML = "";
    // Refresh series builder default host/opponents if no custom draft is open
    if (state.seriesBuilder) {
      state.seriesBuilder.hostCountry = newCode;
      state.seriesBuilder.opponents = (state.seriesBuilder.opponents || []).filter((c) => c !== newCode);
      if (!state.seriesBuilder.opponents.length) {
        const fb = state.countries.find((c) => c.code !== newCode)?.code || "AUS";
        state.seriesBuilder.opponents = [fb];
      }
      state.seriesBuilder.pactOpen = false;
    }
    saveState(true);
    renderAll();
    const cname = state.countries.find((c) => c.code === newCode)?.name || newCode;
    showToast(`Now managing & playing as ${cname} (${state.activeGender === "WOMEN" ? "Women" : "Men"})!`);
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
    const modal = document.getElementById("renameVenueModal");
    document.getElementById("renameVenueModalTitle").textContent = "Rename Stadium & City";
    document.getElementById("renameVenueNameInput").value = stadium.name;
    document.getElementById("renameVenueCityInput").value = stadium.city;
    modal.dataset.mode = "STADIUM";
    modal.dataset.targetId = stadium.id;
    modal.classList.add("open");
  }

  let _cachedHeaderFlagLoaded = false;
  let _cachedHeaderFlagVal = null;
  let _lastHeaderFlagKey = "";

  async function updateHeader(forceReloadFlag) {
    const uCode = getUserCode();
    const uName = (state.countries || []).find((c) => c.code === uCode)?.name || uCode;
    const gTxt = state.activeGender === "WOMEN" ? "Women's Cricket" : "Men's Cricket";
    const fundEl = document.getElementById("headerFund");
    if (fundEl) fundEl.textContent = `${state.fundMillions}M ZED`;
    const subEl = document.getElementById("headerModeSub");
    if (subEl) subEl.textContent = `${gTxt} · Playing as ${uName} (${uCode}) · Milestones · Broadcast`;
    if (!_cachedHeaderFlagLoaded || forceReloadFlag) {
      _cachedHeaderFlagVal = await DB.get(DB.globalKey("flag"));
      _cachedHeaderFlagLoaded = true;
      if (HQ.Flags) HQ.Flags.setUploadedAbrFlag(_cachedHeaderFlagVal || null);
    }
    const box = document.getElementById("headerBoardLogo");
    if (box) {
      const fUrl = HQ.Flags ? HQ.Flags.getFlagUrl(uCode) : (_cachedHeaderFlagVal || "");
      const hKey = uCode + "_" + (fUrl ? fUrl.length : 0);
      if (hKey !== _lastHeaderFlagKey) {
        _lastHeaderFlagKey = hKey;
        box.innerHTML = fUrl ? `<img src="${fUrl}" alt="${uCode} Flag" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" />` : uCode;
      }
    }
  }

  function getPlayingXI(countryCode, format) {
    const fmt = (format === "TEST" || format === "ODI" || format === "T20I") ? format : "ODI";
    const allSq = (state.playersByCountry[countryCode] || []).map(normalizePlayer);
    const fmtSq = allSq.filter((p) => p.formats && p.formats[fmt]);
    const pool = fmtSq.length ? fmtSq : allSq;

    const sortByLockedOrder = (arr) => [...arr].sort((a, b) => {
      const oa = (a.orderByFormat && typeof a.orderByFormat[fmt] === "number") ? a.orderByFormat[fmt] : 999;
      const ob = (b.orderByFormat && typeof b.orderByFormat[fmt] === "number") ? b.orderByFormat[fmt] : 999;
      if (oa !== ob) return oa - ob;
      return Engine.batRoleRank(a) - Engine.batRoleRank(b) || (b.batSkill || 0) - (a.batSkill || 0);
    });

    const xi = sortByLockedOrder(pool.filter((p) => p.xiByFormat ? p.xiByFormat[fmt] : p.inXI));
    const rest = sortByLockedOrder(pool.filter((p) => !(p.xiByFormat ? p.xiByFormat[fmt] : p.inXI)));
    const chosen = [...xi, ...rest].slice(0, 11);

    let idx = chosen.length + 1;
    while (chosen.length < 11) {
      chosen.push(normalizePlayer({
        id: `RES_${countryCode}_${idx}`, countryCode,
        fullName: `${countryCode} Reserve ${idx}`, jerseyName: `RES${idx}`, jerseyNumber: 80 + idx,
        role: idx > 6 ? "Fast Bowler" : "Batsman", region: countryCode,
        battingHand: "RHB", bowlingStyle: idx > 6 ? "Right Arm Fast Medium" : "None (Non-Bowler)",
        batSkill: idx > 6 ? 48 : 68, bowlSkill: idx > 6 ? 70 : 25, isReserve: true
      }));
      idx++;
    }
    return chosen;
  }

  // Record match stats into 4-Part Career (Bat/Bowl/Fld/WK), 14+ Team Records, Partnerships, H2H, Stadiums & Rankings!
  function ensureTeamRecordObj(countryObj, fmt) {
    if (!countryObj.teamRecords) countryObj.teamRecords = {};
    if (!countryObj.teamRecords[fmt]) {
      countryObj.teamRecords[fmt] = {
        isBaseline: false,
        highestTotal: "0/0", highestTotalVal: 0, highestTotalOpp: "-",
        lowestTotal: "-", lowestTotalVal: 9999, lowestTotalOpp: "-",
        highestChase: "-", highestChaseVal: 0, highestChaseOpp: "-",
        lowestDefend: "-", lowestDefendVal: 9999, lowestDefendOpp: "-",
        highPowerplay: 0, highMiddle: 0, highDeath: 0,
        homeWins: 0, awayWins: 0,
        hugeRunWin: "-", hugeRunWinVal: 0,
        hugeWktWin: "-", hugeWktWinVal: 0,
        hugeBallsSpare: "-", hugeBallsSpareVal: 0,
        lowestMarginWin: "-", lowestMarginWinVal: 9999,
        partnerships: { 1:{runs:0,pair:"-",opp:"-"},2:{runs:0,pair:"-",opp:"-"},3:{runs:0,pair:"-",opp:"-"},4:{runs:0,pair:"-",opp:"-"},5:{runs:0,pair:"-",opp:"-"},6:{runs:0,pair:"-",opp:"-"},7:{runs:0,pair:"-",opp:"-"},8:{runs:0,pair:"-",opp:"-"},9:{runs:0,pair:"-",opp:"-"},10:{runs:0,pair:"-",opp:"-"} }
      };
    }
    return countryObj.teamRecords[fmt];
  }

  function logStreakEventToMilestones({ sessionId, format, matchLabel, venue, playerName, countryCode, tier, kind, title, detail, overs }) {
    if (!Array.isArray(state.streakLog)) state.streakLog = [];
    const eid = [sessionId || "M", format || "ODI", tier || "HATTRICK", kind || "", playerName || "", overs || ""].join("_");
    if (state.streakLog.some((x) => x.id === eid)) return false;
    state.streakLog.unshift({
      id: eid,
      date: new Date().toLocaleDateString(),
      format: format || "ODI",
      match: matchLabel || "International Match",
      venue: venue || "-",
      playerName: playerName || "-",
      countryCode: countryCode || getUserCode(),
      tier: tier || "HATTRICK",
      kind: kind || "",
      title: title || "HAT-TRICK",
      detail: detail || "",
      overs: overs || ""
    });
    if (state.streakLog.length > 250) state.streakLog.length = 250;
    return true;
  }

  function pushMatchToLedger(res, compMeta) {
    if (!res) return;
    if (!Array.isArray(state.matchLedger)) state.matchLedger = [];
    const fmt = res.format || "ODI";
    const meta = compMeta || res.compMeta || { compKey: "QUICK", compName: "Quick International" };
    const hostCode = (res.stadium && res.stadium.countryCode) ? res.stadium.countryCode : "";
    const entry = {
      id: "ML_" + Date.now() + "_" + Math.floor(Math.random() * 9999),
      date: new Date().toLocaleDateString(),
      format: fmt,
      compKey: meta.compKey || "QUICK",
      compName: meta.compName || "Quick International",
      teamA: res.teamA ? res.teamA.code : "",
      teamB: res.teamB ? res.teamB.code : "",
      winnerCode: res.winner ? res.winner.code : null,
      hostCountry: hostCode,
      stadiumId: res.stadium ? res.stadium.id : "",
      stadiumName: res.stadium ? res.stadium.name : "",
      stadiumCity: res.stadium ? res.stadium.city : "",
      summary: res.summary || "",
      motmPlayerName: res.motmPlayerName || "",
      innings: (res.innings || []).map((inn) => ({
        teamCode: inn.teamCode,
        bowlTeamCode: inn.bowlTeamCode,
        runs: inn.runs || 0,
        wickets: inn.wickets || 0,
        balls: inn.balls || 0,
        declared: !!inn.declared,
        target: inn.target !== undefined ? inn.target : null,
        maxBalls: inn.maxBalls || 0,
        phaseRuns: inn.phaseRuns || { pp: 0, mid: 0, death: 0 },
        batters: (inn.batters || []).filter((b) => b.balls > 0 || b.out).map((b) => ({
          id: b.id, name: b.name, r: b.runs || 0, b: b.balls || 0, f: b.fours || 0, s: b.sixes || 0,
          out: !!b.out, b50: b.ballsTo50 || 0, b100: b.ballsTo100 || 0
        })),
        bowlers: (inn.bowlers || []).filter((bw) => bw.balls > 0).map((bw) => ({
          id: bw.id, name: bw.name, bl: bw.balls || 0, m: bw.maidens || 0, r: bw.runs || 0, w: bw.wickets || 0
        })),
        fielders: (inn.fieldersRoster || []).filter((fr) => (fr.catches || 0) + (fr.runOuts || 0) + (fr.wkCatches || 0) + (fr.stumpings || 0) > 0).map((fr) => ({
          id: fr.id, name: fr.name, ct: fr.catches || 0, ro: fr.runOuts || 0, wk: fr.wkCatches || 0, st: fr.stumpings || 0
        })),
        partnerships: (inn.partnerships || []).filter((ps) => (ps.runs || 0) > 0).map((ps) => ({
          w: ps.wkt, r: ps.runs, p: ps.bat1 + " & " + ps.bat2
        }))
      }))
    };
    state.matchLedger.unshift(entry);
    if (state.matchLedger.length > 250) state.matchLedger.length = 250;
  }

  function recordInternationalResult(res, compMeta) {
    const fmt = res.format;
    if (fmt === "T10" || fmt === "T25") return;
    const cA = res.teamA.code, cB = res.teamB.code;

    // 1. Update 4-Part Career Stats (Batting, Bowling, Fielding, Wicketkeeping) + Rating Points!
    const playedMatchIds = new Set();
    res.innings.forEach((inn) => {
      const batCode = inn.teamCode || (inn.team === res.teamA.name ? cA : cB);
      const bowlCode = inn.bowlTeamCode || (batCode === cA ? cB : cA);
      const batList = state.playersByCountry[batCode] || [];
      const bowlList = state.playersByCountry[bowlCode] || [];

      inn.batters.forEach((b) => {
        const pl = batList.find((x) => x.id === b.id);
        if (!pl) return;
        normalizePlayer(pl);
        const st = pl.career[fmt];
        if (!playedMatchIds.has(pl.id)) {
          playedMatchIds.add(pl.id);
          st.matches += 1;
        }
        if (b.balls > 0 || b.out) {
          st.innings += 1;
          if (!b.out) st.notOuts += 1;
          st.runs += b.runs;
          st.ballsFaced += b.balls;
          st.fours += (b.fours || 0);
          st.sixes += (b.sixes || 0);
          if (b.runs > st.hs) st.hs = b.runs;
          if (b.runs >= 100) st.hundreds += 1;
          else if (b.runs >= 50) st.fifties += 1;
          // In-innings 4s & 6s Hat-Tricks (3x) and Super-6 (6x)
          if (b.htFours) st.htFours = (st.htFours || 0) + b.htFours;
          if (b.s6Fours) st.s6Fours = (st.s6Fours || 0) + b.s6Fours;
          if (b.htSixes) st.htSixes = (st.htSixes || 0) + b.htSixes;
          if (b.s6Sixes) st.s6Sixes = (st.s6Sixes || 0) + b.s6Sixes;
          // Consecutive Innings 50+ & 100+ Streaks (3x Hat-Trick & 6x Super-6!)
          const venTxt = res.stadium ? (res.stadium.name + ", " + res.stadium.city) : "-";
          const mTxt = res.teamA.code + " vs " + res.teamB.code;
          if (b.runs >= 50) {
            st.cur50Streak = (st.cur50Streak || 0) + 1;
            if (st.cur50Streak === 3 || (st.cur50Streak > 3 && st.cur50Streak % 3 === 0 && st.cur50Streak % 6 !== 0)) {
              st.htFifties = (st.htFifties || 0) + 1;
              logStreakEventToMilestones({ sessionId: res.id || Date.now(), format: fmt, matchLabel: mTxt, venue: venTxt, playerName: pl.fullName, countryCode: batCode, tier: "HATTRICK", kind: "FIFTIES", title: "50s HAT-TRICK (" + st.cur50Streak + " Innings)", detail: b.runs + " (" + b.balls + "b)", overs: inn.oversText });
            }
            if (st.cur50Streak > 0 && st.cur50Streak % 6 === 0) {
              st.s6Fifties = (st.s6Fifties || 0) + 1;
              logStreakEventToMilestones({ sessionId: res.id || Date.now(), format: fmt, matchLabel: mTxt, venue: venTxt, playerName: pl.fullName, countryCode: batCode, tier: "SUPER6", kind: "FIFTIES", title: "SUPER-6 FIFTIES (" + st.cur50Streak + " Innings)", detail: b.runs + " (" + b.balls + "b)", overs: inn.oversText });
            }
          } else {
            st.cur50Streak = 0;
          }
          if (b.runs >= 100) {
            st.cur100Streak = (st.cur100Streak || 0) + 1;
            if (st.cur100Streak === 3 || (st.cur100Streak > 3 && st.cur100Streak % 3 === 0 && st.cur100Streak % 6 !== 0)) {
              st.htHundreds = (st.htHundreds || 0) + 1;
              logStreakEventToMilestones({ sessionId: res.id || Date.now(), format: fmt, matchLabel: mTxt, venue: venTxt, playerName: pl.fullName, countryCode: batCode, tier: "HATTRICK", kind: "HUNDREDS", title: "100s HAT-TRICK (" + st.cur100Streak + " Innings)", detail: b.runs + " (" + b.balls + "b)", overs: inn.oversText });
            }
            if (st.cur100Streak > 0 && st.cur100Streak % 6 === 0) {
              st.s6Hundreds = (st.s6Hundreds || 0) + 1;
              logStreakEventToMilestones({ sessionId: res.id || Date.now(), format: fmt, matchLabel: mTxt, venue: venTxt, playerName: pl.fullName, countryCode: batCode, tier: "SUPER6", kind: "HUNDREDS", title: "SUPER-6 CENTURIES (" + st.cur100Streak + " Innings)", detail: b.runs + " (" + b.balls + "b)", overs: inn.oversText });
            }
          } else {
            st.cur100Streak = 0;
          }
          // Earn Batting Ranking points (ABRISTAN starts from 0 and climbs!)
          if (b.ballsTo50 > 0 && (!st.fastest50Balls || b.ballsTo50 < st.fastest50Balls)) st.fastest50Balls = b.ballsTo50;
          if (b.ballsTo100 > 0 && (!st.fastest100Balls || b.ballsTo100 < st.fastest100Balls)) st.fastest100Balls = b.ballsTo100;
          if (st.runs >= 1000 && !st.innsTo1000) st.innsTo1000 = st.innings;
          const gain = Math.round(b.runs * (fmt === "T20I" ? 1.4 : fmt === "ODI" ? 0.9 : 0.7) + (b.runs >= 100 ? 30 : b.runs >= 50 ? 14 : 0));
          st.batRatingPts = Math.min(960, (st.batRatingPts || 0) + gain);
        }
      });

      inn.bowlers.forEach((bw) => {
        const pl = bowlList.find((x) => x.id === bw.id);
        if (!pl) return;
        normalizePlayer(pl);
        const st = pl.career[fmt];
        if (!playedMatchIds.has(pl.id)) {
          playedMatchIds.add(pl.id);
          st.matches += 1;
        }
        if (bw.balls > 0) {
          st.bowlBalls += bw.balls;
          st.maidens += (bw.maidens || 0);
          st.runsConceded += bw.runs;
          st.wickets += bw.wickets;
          // In-innings Wicket & Maiden Hat-Tricks (3x) and Super-6 (6x)
          if (bw.htWickets) st.htWickets = (st.htWickets || 0) + bw.htWickets;
          if (bw.s6Wickets) st.s6Wickets = (st.s6Wickets || 0) + bw.s6Wickets;
          if (bw.htMaidens) st.htMaidens = (st.htMaidens || 0) + bw.htMaidens;
          if (bw.s6Maidens) st.s6Maidens = (st.s6Maidens || 0) + bw.s6Maidens;
          if (bw.wickets >= 5) st.fiveW += 1;
          else if (bw.wickets === 4) st.fourW += 1;
          if (bw.wickets > st.bestW || (bw.wickets === st.bestW && (st.bestR === 0 || bw.runs < st.bestR))) {
            st.bestW = bw.wickets;
            st.bestR = bw.runs;
          }
          if (st.wickets >= 50 && !st.matchesTo50W) st.matchesTo50W = Math.max(1, Math.floor(st.matches));
          const wGain = Math.round(bw.wickets * 22 + (bw.maidens || 0) * 4 + (bw.wickets >= 5 ? 32 : 0));
          st.bowlRatingPts = Math.min(950, (st.bowlRatingPts || 0) + wGain);
          if (st.batRatingPts > 0 && st.bowlRatingPts > 0) {
            st.arRatingPts = Math.min(600, Math.round((st.batRatingPts * st.bowlRatingPts) / 1000));
          }
        }
      });

      // Save all in-innings Hat-Trick (3x) & Super-6 (6x) events into permanent Milestones Hall of Fame!
      const venTxt2 = res.stadium ? (res.stadium.name + ", " + res.stadium.city) : "-";
      const mTxt2 = res.teamA.code + " vs " + res.teamB.code;
      (inn.streakEvents || []).forEach((ev) => {
        const isBowlKind = ev.kind === "WICKETS" || ev.kind === "MAIDENS";
        logStreakEventToMilestones({
          sessionId: res.id || (mTxt2 + "_" + state.history.length),
          format: fmt, matchLabel: mTxt2, venue: venTxt2,
          playerName: ev.playerName,
          countryCode: isBowlKind ? bowlCode : batCode,
          tier: ev.tier, kind: ev.kind, title: ev.title, detail: ev.detail, overs: ev.overs
        });
      });

      // Fielding (Catches, Run Outs) & Wicketkeeping (WK Catches, Stumpings)
      (inn.fieldersRoster || []).forEach((fr) => {
        const pl = bowlList.find((x) => x.id === fr.id);
        if (!pl) return;
        normalizePlayer(pl);
        const st = pl.career[fmt];
        st.catches += (fr.catches || 0);
        st.runOuts += (fr.runOuts || 0);
        st.wkCatches += (fr.wkCatches || 0);
        st.stumpings += (fr.stumpings || 0);
      });
    });

    // 1b. Credit Player of the Match (POTM) award to career stats!
    if (res.motmPlayerId || res.motmPlayerName) {
      const checkLists = [state.playersByCountry[cA] || [], state.playersByCountry[cB] || []];
      let awarded = false;
      for (const arr of checkLists) {
        if (awarded) break;
        const pl = arr.find((x) => (res.motmPlayerId && x.id === res.motmPlayerId) || (res.motmPlayerName && x.fullName === res.motmPlayerName));
        if (pl) {
          normalizePlayer(pl);
          pl.career[fmt].potmAwards = (pl.career[fmt].potmAwards || 0) + 1;
          awarded = true;
        }
      }
    }

    // 2. Update Format-Wise Team Records (14+ categories + 1st-10th Wicket Partnerships!)
    res.innings.forEach((inn) => {
      const cObj = state.countries.find((c) => c.code === inn.teamCode);
      if (!cObj) return;
      const tr = ensureTeamRecordObj(cObj, fmt);
      const opp = inn.bowlTeamCode || (inn.teamCode === cA ? cB : cA);
      if (inn.runs > tr.highestTotalVal) {
        tr.highestTotalVal = inn.runs;
        tr.highestTotal = `${inn.runs}/${inn.wickets}${inn.declared ? "d" : ""}`;
        tr.highestTotalOpp = opp;
      }
      if (inn.wickets >= 10 && inn.runs < tr.lowestTotalVal) {
        tr.lowestTotalVal = inn.runs;
        tr.lowestTotal = `${inn.runs}/${inn.wickets}`;
        tr.lowestTotalOpp = opp;
      }
      const pr = inn.phaseRuns || {};
      if ((pr.pp || 0) > tr.highPowerplay) tr.highPowerplay = pr.pp;
      if ((pr.mid || 0) > tr.highMiddle) tr.highMiddle = pr.mid;
      if ((pr.death || 0) > tr.highDeath) tr.highDeath = pr.death;

      // Update 1st–10th wicket partnerships
      (inn.partnerships || []).forEach((ps) => {
        const wk = String(ps.wkt);
        if (tr.partnerships && tr.partnerships[wk] && ps.runs > tr.partnerships[wk].runs) {
          tr.partnerships[wk] = { runs: ps.runs, pair: `${ps.bat1} & ${ps.bat2}`, opp };
        }
      });
    });

    if (res.winner) {
      const winObj = state.countries.find((c) => c.code === res.winner.code);
      if (winObj) {
        const tr = ensureTeamRecordObj(winObj, fmt);
        const hostCode = res.stadium ? res.stadium.countryCode : "";
        if (hostCode === winObj.code) tr.homeWins += 1;
        else tr.awayWins += 1;

        const lastInn = res.innings[res.innings.length - 1];
        const prevInn = res.innings.length >= 2 ? res.innings[res.innings.length - 2] : null;
        const winBattedLast = lastInn && lastInn.teamCode === winObj.code;
        if (winBattedLast && lastInn.target !== null && lastInn.runs >= lastInn.target) {
          // Successful chase!
          if (lastInn.runs > tr.highestChaseVal) {
            tr.highestChaseVal = lastInn.runs;
            tr.highestChase = `${lastInn.runs}/${lastInn.wickets}`;
            tr.highestChaseOpp = lastInn.bowlTeamCode;
          }
          const wktsMargin = 10 - lastInn.wickets;
          if (wktsMargin > tr.hugeWktWinVal) {
            tr.hugeWktWinVal = wktsMargin;
            tr.hugeWktWin = `${wktsMargin} wkts vs ${lastInn.bowlTeamCode}`;
          }
          if (fmt !== "TEST") {
            const ballsSpare = Math.max(0, lastInn.maxBalls - lastInn.balls);
            if (ballsSpare > tr.hugeBallsSpareVal) {
              tr.hugeBallsSpareVal = ballsSpare;
              tr.hugeBallsSpare = `${ballsSpare} balls vs ${lastInn.bowlTeamCode}`;
            }
          }
          if (wktsMargin < tr.lowestMarginWinVal) {
            tr.lowestMarginWinVal = wktsMargin;
            tr.lowestMarginWin = `${wktsMargin} wkt${wktsMargin > 1 ? "s" : ""} vs ${lastInn.bowlTeamCode}`;
          }
        } else if (lastInn && prevInn) {
          // Defended total!
          const defendTotal = fmt === "TEST" ? (lastInn.target ? lastInn.target - 1 : prevInn.runs) : prevInn.runs;
          if (defendTotal > 0 && defendTotal < tr.lowestDefendVal) {
            tr.lowestDefendVal = defendTotal;
            tr.lowestDefend = `${defendTotal}`;
            tr.lowestDefendOpp = lastInn.teamCode;
          }
          const runMargin = Math.max(1, defendTotal - lastInn.runs);
          if (runMargin > tr.hugeRunWinVal) {
            tr.hugeRunWinVal = runMargin;
            tr.hugeRunWin = `${runMargin} runs vs ${lastInn.teamCode}`;
          }
          if (runMargin < tr.lowestMarginWinVal) {
            tr.lowestMarginWinVal = runMargin;
            tr.lowestMarginWin = `${runMargin} run${runMargin > 1 ? "s" : ""} vs ${lastInn.teamCode}`;
          }
        }
      }
    }

    // 3. Update Stadium Record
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

    // 4. Update Head-to-Head
    const [k1, k2] = [cA, cB].sort();
    const hKey = `${k1}_${k2}_${fmt}`;
    if (!state.h2h[hKey]) state.h2h[hKey] = { team1: k1, team2: k2, format: fmt, p: 0, w1: 0, w2: 0, d: 0 };
    state.h2h[hKey].p += 1;
    if (!res.winner) state.h2h[hKey].d += 1;
    else if (res.winner.code === k1) state.h2h[hKey].w1 += 1;
    else state.h2h[hKey].w2 += 1;

    // 5. Update User Team Player Confidence, Form, Fatigue & Match-Streak Permanent Skill Growth!
    const skillUpAlerts = [];
    const uC = getUserCode(); if (cA === uC || cB === uC) {
      const abrPlayedIds = new Set();
      const abrRunsById = {};
      const abrBattedById = {};
      const abrOutById = {};
      const abrWktsById = {};
      const abrBowlBallsById = {};
      const abrBowlRunsById = {};
      res.innings.forEach((inn) => {
        if (inn.teamCode === uC) {
          inn.batters.forEach((b) => {
            abrPlayedIds.add(b.id);
            abrRunsById[b.id] = (abrRunsById[b.id] || 0) + (b.runs || 0);
            if (b.balls > 0 || b.out) abrBattedById[b.id] = true;
            if (b.out) abrOutById[b.id] = true;
          });
        }
        if (inn.bowlTeamCode === uC) {
          inn.bowlers.forEach((bw) => {
            abrPlayedIds.add(bw.id);
            abrWktsById[bw.id] = (abrWktsById[bw.id] || 0) + (bw.wickets || 0);
            abrBowlBallsById[bw.id] = (abrBowlBallsById[bw.id] || 0) + (bw.balls || 0);
            abrBowlRunsById[bw.id] = (abrBowlRunsById[bw.id] || 0) + (bw.runs || 0);
          });
        }
      });
      const staffB = (HQ.ContractsModule && HQ.ContractsModule.getActiveStaffBonuses) ? HQ.ContractsModule.getActiveStaffBonuses(state) : { confBonus: 0, fatigueDiscountPct: 0, batFormBonus: 0, bowlFormBonus: 0 };
      const rawFatGain = fmt === "TEST" ? 28 : fmt === "ODI" ? 18 : 12;
      const fatGain = Math.max(4, Math.round(rawFatGain * (1 - (staffB.fatigueDiscountPct || 0) / 100)));
      (state.playersByCountry[uC] || []).forEach((pl) => {
        normalizePlayer(pl);
        if (abrPlayedIds.has(pl.id)) {
          pl.fatigue = Math.min(100, (pl.fatigue || 0) + fatGain);
          const r = abrRunsById[pl.id] || 0;
          const batted = !!abrBattedById[pl.id];
          const wasOut = !!abrOutById[pl.id];
          const w = abrWktsById[pl.id] || 0;
          const bBalls = abrBowlBallsById[pl.id] || 0;
          const bRuns = abrBowlRunsById[pl.id] || 0;
          const bEcon = bBalls > 0 ? (bRuns / (bBalls / 6)) : 99;
          const isGenBowl = Engine.isGenuineBowler(pl);

          const cNow = typeof pl.confidence === "number" ? pl.confidence : 70;
          const fNow = typeof pl.formScore === "number" ? pl.formScore : 60;
          let cd = 0, fd = 0;
          if (r >= 100 || w >= 5) { cd = 12; fd = 15; }
          else if (r >= 50 || w >= 3) { cd = 7; fd = 10; }
          else if (r >= 25 || w >= 1) { cd = 3; fd = 4; }
          else if ((batted && wasOut && r <= 10) && w === 0) { cd = -4; fd = -5; }
          const coachConfAdd = staffB.confBonus ? 1 : 0;
          const coachFormAdd = (batted && staffB.batFormBonus ? 1 : 0) + (isGenBowl && staffB.bowlFormBonus ? 1 : 0);
          pl.confidence = Math.max(0, Math.min(100, cNow + cd + coachConfAdd));
          pl.formScore = Math.max(0, Math.min(100, fNow + fd + coachFormAdd));
          pl.form = pl.formScore >= 85 ? "ON FIRE" : pl.formScore >= 70 ? "HOT" : pl.formScore < 35 ? "COLD" : "NORMAL";

          // Permanent Batting Skill Growth: ONLY from consecutive good match runs + good form!
          const goodBat = (fmt === "T20I" && (r >= 35 || (r >= 25 && !wasOut)))
            || (fmt === "ODI" && (r >= 50 || (r >= 40 && !wasOut)))
            || (fmt === "TEST" && r >= 65);
          const hugeBat = (fmt === "T20I" && r >= 75) || (fmt === "ODI" && r >= 100) || (fmt === "TEST" && r >= 120);
          const batFail = batted && wasOut && ((fmt === "T20I" && r < 15) || (fmt === "ODI" && r < 20) || (fmt === "TEST" && r < 25));

          if (goodBat) {
            pl.goodBatStreak = (pl.goodBatStreak || 0) + (hugeBat && pl.formScore >= 75 ? 2 : 1);
            if (pl.goodBatStreak >= 3 && pl.formScore >= 65) {
              pl.goodBatStreak = 0;
              if ((pl.batSkill || 70) < 99) {
                pl.batSkill = Math.min(99, (pl.batSkill || 70) + 1);
                pl.skillUpsEarned = (pl.skillUpsEarned || 0) + 1;
                if (pl.shotSkills) {
                  const sKeys = Object.keys(pl.shotSkills);
                  for (let k = 0; k < 2 && sKeys.length; k++) {
                    const rk = sKeys[Math.floor(Math.random() * sKeys.length)];
                    pl.shotSkills[rk] = Math.min(99, (pl.shotSkills[rk] || pl.batSkill) + 1);
                  }
                }
                skillUpAlerts.push(pl.fullName + " BAT +1 (" + pl.batSkill + ")");
              }
            }
          } else if (batFail) {
            pl.goodBatStreak = 0;
          }

          // Permanent Bowling Skill Growth: ONLY for genuine bowlers on consecutive wicket-taking/economical spells + good form!
          const goodBowl = isGenBowl && (
            (fmt === "T20I" && (w >= 2 || (bBalls >= 18 && w >= 1 && bEcon <= 6.5)))
            || (fmt === "ODI" && (w >= 2 || (bBalls >= 42 && w >= 1 && bEcon <= 4.5)))
            || (fmt === "TEST" && w >= 3)
          );
          const hugeBowl = isGenBowl && ((fmt === "T20I" && w >= 4) || (fmt === "ODI" && w >= 4) || (fmt === "TEST" && w >= 5));
          const bowlFail = isGenBowl && bBalls >= 12 && w === 0 && ((fmt === "T20I" && bEcon > 9.0) || (fmt === "ODI" && bEcon > 6.5) || (fmt === "TEST" && bEcon > 4.2));

          if (goodBowl) {
            pl.goodBowlStreak = (pl.goodBowlStreak || 0) + (hugeBowl && pl.formScore >= 75 ? 2 : 1);
            if (pl.goodBowlStreak >= 3 && pl.formScore >= 65) {
              pl.goodBowlStreak = 0;
              if ((pl.bowlSkill || 65) < 99) {
                pl.bowlSkill = Math.min(99, (pl.bowlSkill || 65) + 1);
                pl.skillUpsEarned = (pl.skillUpsEarned || 0) + 1;
                if (pl.bowlVariations) {
                  const vKeys = Object.keys(pl.bowlVariations);
                  for (let k = 0; k < 2 && vKeys.length; k++) {
                    const rk = vKeys[Math.floor(Math.random() * vKeys.length)];
                    pl.bowlVariations[rk] = Math.min(99, (pl.bowlVariations[rk] || pl.bowlSkill) + 1);
                  }
                }
                skillUpAlerts.push(pl.fullName + " BWL +1 (" + pl.bowlSkill + ")");
              }
            }
          } else if (bowlFail) {
            pl.goodBowlStreak = 0;
          }
        } else {
          pl.fatigue = Math.max(0, (pl.fatigue || 0) - 35);
          if (pl.formScore < 40) pl.formScore = Math.min(50, (pl.formScore || 35) + 5);
          pl.form = pl.formScore >= 85 ? "ON FIRE" : pl.formScore >= 70 ? "HOT" : pl.formScore < 35 ? "COLD" : "NORMAL";
        }
      });
    }
    res.skillUpAlerts = skillUpAlerts;

    // 6. Update International Team Ratings (ABRISTAN climbs from 0!)
    const teamAObj = state.countries.find((c) => c.code === cA);
    const teamBObj = state.countries.find((c) => c.code === cB);
    if (res.winner && teamAObj && teamBObj) {
      const winObj = res.winner.code === cA ? teamAObj : teamBObj;
      const loseObj = res.winner.code === cA ? teamBObj : teamAObj;
      const boost = winObj.code === getUserCode() && (winObj.ratings[fmt] || 0) < 40 ? 8 : 4;
      winObj.ratings[fmt] = Math.min(310, (winObj.ratings[fmt] || 0) + boost);
      loseObj.ratings[fmt] = Math.max(0, (loseObj.ratings[fmt] || 0) - 1);
      if (winObj.code === getUserCode()) {
        if (winObj.ratings[fmt] > 0 && winObj.tier === "Newcomer (Unranked)") winObj.tier = "Rising Nation";
        state.fundMillions += 10;
      }
    }

    const cMeta = compMeta || res.compMeta || { compKey: "QUICK", compName: "Quick International" };
    pushMatchToLedger(res, cMeta);
    state.history.unshift({
      format: fmt,
      compKey: cMeta.compKey || "QUICK",
      compName: cMeta.compName || "Quick International",
      teamA: res.teamA.code,
      teamB: res.teamB.code,
      winnerCode: res.winner ? res.winner.code : null,
      hostCountry: res.stadium ? res.stadium.countryCode : "",
      match: `${res.teamA.code} vs ${res.teamB.code}`,
      venue: `${res.stadium.name}, ${res.stadium.city}`,
      result: res.summary
    });
    state.history = state.history.slice(0, 120);
    if (!Array.isArray(state.savedMatchHistory)) state.savedMatchHistory = [];
    state.savedMatchHistory.unshift({
      id: "MH_" + Date.now() + "_" + Math.floor(Math.random() * 999),
      date: new Date().toLocaleDateString(),
      format: fmt,
      matchLabel: (cMeta && cMeta.compName) || res.matchLabel || (fmt + " International"),
      teamA: res.teamA,
      teamB: res.teamB,
      stadium: { id: res.stadium.id, name: res.stadium.name, city: res.stadium.city },
      toss: res.toss || "",
      summary: res.summary || "",
      motm: res.motm || "-",
      innings: (res.innings || []).map((inn) => ({
        team: inn.team, teamCode: inn.teamCode, bowlTeam: inn.bowlTeam, bowlTeamCode: inn.bowlTeamCode,
        runs: inn.runs, extras: inn.extras || 0, wickets: inn.wickets, balls: inn.balls, oversText: inn.oversText,
        declared: !!inn.declared, isFollowOn: !!inn.isFollowOn, fow: inn.fow || [], partnerships: inn.partnerships || [],
        batters: (inn.batters || []).map((b) => ({ name: b.name, runs: b.runs, balls: b.balls, fours: b.fours, sixes: b.sixes, out: b.out, howOut: b.howOut })),
        bowlers: (inn.bowlers || []).filter((bw) => bw.balls > 0).map((bw) => ({ name: bw.name, balls: bw.balls, maidens: bw.maidens || 0, runs: bw.runs, wickets: bw.wickets }))
      }))
    });
    if (state.savedMatchHistory.length > 50) state.savedMatchHistory.length = 50;
  }

  // ==================== TAB 1: HQ (BOARD OFFICE) & TAB 2: MATCH CENTRE ====================
  function getRank(code, fmt) {
    const pool = HQ.getCountriesForFormat ? HQ.getCountriesForFormat(state.countries, fmt) : state.countries;
    const idx = [...pool].sort((a, b) => (b.ratings[fmt] || 0) - (a.ratings[fmt] || 0)).findIndex((c) => c.code === code);
    return idx === -1 ? pool.length : (idx + 1);
  }

  function renderResumeLiveBanner() {
    const box = document.getElementById("hqResumeMatchBanner");
    if (!box) return;
    const sess = state.activeLiveMatch;
    if (!sess || sess.status === "FINISHED") {
      box.innerHTML = "";
      return;
    }
    const inn = (sess.innings && sess.innings[sess.currentInningsIdx]) || null;
    const scoreTxt = inn ? (inn.teamCode + " " + inn.runs + "/" + inn.wickets + " (" + inn.oversText + " ov)") : (sess.status === "SELECT_XI" ? "Playing XI Selection Pending" : "Toss / Pre-Match");
    const venTxt = sess.stadium ? (sess.stadium.name + ", " + sess.stadium.city) : "";
    box.innerHTML = `<div class="resume-live-banner">
      <div style="min-width:0;flex:1;">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="live-dot-pill">● LIVE PAUSED</span>
          <span class="fmt-pill-tag ${sess.format}">${sess.format}</span>
          <b>${sess.teamA.code} vs ${sess.teamB.code}</b>
          <b class="gold">${scoreTxt}</b>
        </div>
        <div class="muted" style="font-size:0.7rem;margin-top:2px;">${sess.matchLabel || "Live Match"} · ${venTxt}</div>
      </div>
      <div style="display:flex;gap:6px;flex-shrink:0;">
        <button class="btn btn-gold btn-sm" id="btnHqResumeLiveMatch" type="button">Resume Live Match ▶</button>
        <button class="btn btn-danger btn-sm" id="btnHqDiscardLiveMatch" type="button">Discard</button>
      </div>
    </div>`;
    document.getElementById("btnHqResumeLiveMatch").onclick = () => {
      switchTab("tab-match");
      if (HQ.LiveMatchUI) HQ.LiveMatchUI.openArena();
      renderLiveMatch();
    };
    document.getElementById("btnHqDiscardLiveMatch").onclick = () => {
      openConfirmDialog(
        "Discard Paused Live Match?",
        "Kya aap is adhure live match ko discard karna chahte hain?",
        "Yes, Discard",
        "btn-danger",
        () => {
          if (HQ.LiveMatchUI) HQ.LiveMatchUI.closeArena();
          state.activeLiveMatch = null;
          persistLiveMatchDedicated(null);
          saveState(true);
          renderAll();
          showToast("Paused live match discarded.");
        }
      );
    };
  }

  function renderHQTab() {
    renderResumeLiveBanner();
    const uCode = getUserCode();
    const uName = (state.countries.find((c) => c.code === uCode)?.name || uCode);
    const isW = state.activeGender === "WOMEN";

    const gBadge = document.getElementById("hqGenderBadge");
    if (gBadge) {
      gBadge.textContent = isW ? "WOMEN'S CRICKET" : "MEN'S CRICKET";
      gBadge.className = "fmt-pill-tag " + (isW ? "T20I" : "ODI");
    }
    const tTitle = document.getElementById("hqActiveTeamTitle");
    if (tTitle) tTitle.textContent = `${uName} ${isW ? "Women's" : "Men's"} Team`;
    document.getElementById("btnSwitchMens").classList.toggle("active", !isW);
    document.getElementById("btnSwitchWomens").classList.toggle("active", isW);

    document.querySelectorAll(".hq-kpi-team").forEach((el) => { el.textContent = uCode; });

    const ccSel = document.getElementById("hqCountryControlSelect");
    if (ccSel) {
      if (!ccSel.options.length) {
        state.countries.forEach((c) => {
          const o = document.createElement("option");
          o.value = c.code; o.textContent = `${c.name} (${c.code})`;
          ccSel.appendChild(o);
        });
      }
      ccSel.value = uCode;
    }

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
    const hqDiff = document.getElementById("hqDifficultySelect");
    if (hqDiff) {
      hqDiff.value = state.matchDifficulty || "MEDIUM";
      hqDiff.onchange = (e) => {
        state.matchDifficulty = e.target.value;
        HQ._activeDifficulty = state.matchDifficulty;
        const mcDiff = document.getElementById("matchDifficulty");
        if (mcDiff) mcDiff.value = state.matchDifficulty;
        saveState(true);
        showToast("Match Difficulty set to: " + state.matchDifficulty);
      };
    }
    const contractsBox = document.getElementById("hqContractsBox");
    if (contractsBox && HQ.ContractsModule) {
      HQ.ContractsModule.render({ container: contractsBox, state, saveState, showToast, renderAll });
    }
    const hqAcaBtn = document.getElementById("btnHqOpenAcademy");
    if (hqAcaBtn) {
      hqAcaBtn.onclick = () => {
        state.activeSquadCountry = "ABR";
        state.activeSquadXIView = "ACADEMY";
        saveState(true);
        switchTab("tab-players");
        renderPlayersTab();
      };
    }
  }

  function renderMatchCentreTab() {
    const oppSel = document.getElementById("matchOpponent");
    const hostSel = document.getElementById("matchHostCountry");
    const venSel = document.getElementById("matchVenue");

    const fmtSelEl = document.getElementById("matchFormat");
    const chosenFmtMC = fmtSelEl ? fmtSelEl.value : "ODI";
    if (oppSel) {
      const uC = getUserCode();
      const eligPool = (HQ.getCountriesForFormat ? HQ.getCountriesForFormat(state.countries, chosenFmtMC) : state.countries).filter((c) => c.code !== uC);
      const prevOpp = oppSel.value;
      oppSel.innerHTML = eligPool.map((c) => `<option value="${c.code}">${c.name} (${c.code})</option>`).join("");
      if (eligPool.some((c) => c.code === prevOpp)) oppSel.value = prevOpp;
      const lblOpp = document.getElementById("matchOppLabel");
      if (lblOpp) lblOpp.textContent = `Opponent (${eligPool.length} ${chosenFmtMC} Teams)`;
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
      const uCodeMC = getUserCode(); const isReadyAbr = (m) => !m.played && m.teamA !== "TBA" && m.teamB !== "TBA" && (m.teamA === uCodeMC || m.teamB === uCodeMC);
      const nextSer = (state.seriesList || []).find((s) => !s.completed && s.matches.some(isReadyAbr));
      if (nextSer) {
        const mi = nextSer.matches.findIndex(isReadyAbr);
        const fm = nextSer.matches[mi];
        const mTag = fm.koLabel || (fm.isFinal ? "GRAND FINAL" : ("Match " + fm.matchNo));
        bannerEl.innerHTML = `<div class="series-banner-match">
          <div>
            <span class="fmt-pill-tag ${nextSer.format}">${nextSer.format}</span>
            <b>${nextSer.seriesName}</b> — ${mTag}: <b class="gold">${fm.teamA} vs ${fm.teamB}</b>
            <div class="muted" style="font-size:0.71rem;">${fm.venueName} · Sponsor: ${nextSer.sponsor}</div>
          </div>
          <button class="btn btn-gold btn-sm" id="btnLaunchNextSeriesMatch" type="button">Play Series Match Live</button>
        </div>`;
        document.getElementById("btnLaunchNextSeriesMatch").onclick = () => launchSeriesLiveMatch(nextSer.id, mi);
      } else {
        bannerEl.innerHTML = "";
      }
    }

    const mcDiffEl = document.getElementById("matchDifficulty");
    if (mcDiffEl) {
      mcDiffEl.value = state.matchDifficulty || "MEDIUM";
      mcDiffEl.onchange = (e) => {
        state.matchDifficulty = e.target.value;
        HQ._activeDifficulty = state.matchDifficulty;
        const hqDiff = document.getElementById("hqDifficultySelect");
        if (hqDiff) hqDiff.value = state.matchDifficulty;
        saveState(true);
        showToast("Match Difficulty set to: " + state.matchDifficulty);
      };
    }
    const schedBox = document.getElementById("upcomingScheduleBox");
    if (schedBox) {
      const upItems = [];
      (state.seriesList || []).filter((s) => !s.completed).forEach((ser) => {
        ser.matches.forEach((m, mi) => {
          if (!m.played && m.teamA !== "TBA" && m.teamB !== "TBA") {
            upItems.push({ tag: ser.format + " · " + ser.seriesName, match: m.teamA + " vs " + m.teamB, venue: m.venueName, sid: ser.id, midx: mi });
          }
        });
      });
      if (upItems.length) {
        schedBox.innerHTML = `<div class="section-title"><span>Upcoming Match Schedule (${upItems.length} Scheduled)</span></div>`
          + `<div class="ser-fix-list">` + upItems.slice(0, 10).map((it) => `
            <div class="ser-fix-row">
              <div><span class="gold" style="font-size:0.7rem;font-weight:800;">${it.tag}</span> · <b>${it.match}</b><div class="muted" style="font-size:0.68rem;">${it.venue}</div></div>
              <button class="btn btn-gold btn-sm sched-play-btn" data-sid="${it.sid}" data-midx="${it.midx}" type="button">Play</button>
            </div>`).join("") + `</div>`;
        schedBox.querySelectorAll(".sched-play-btn").forEach((b) => {
          b.onclick = () => launchSeriesLiveMatch(b.dataset.sid, Number(b.dataset.midx));
        });
      } else {
        schedBox.innerHTML = `<div class="section-title"><span>Upcoming Match Schedule</span><button class="btn btn-gold btn-sm" id="btnGoFullSchedule" type="button">Open Full Schedule Tab</button></div><div class="muted" style="font-size:0.75rem;">Series, World Cup, ACL T10 aur Domestic ke saare upcoming matches dekhne ke liye <b>Schedule</b> tab kholein.</div>`; const gfs = document.getElementById("btnGoFullSchedule"); if (gfs) gfs.onclick = () => switchTab("tab-schedule");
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
        onStateChanged: (imm) => {
          persistLiveMatchDedicated(state.activeLiveMatch, imm === true);
        },
        onStreakEvent: (ev, curSess, curInn) => {
          if (!ev || !curSess || !curInn) return;
          const isBowlKind = ev.kind === "WICKETS" || ev.kind === "MAIDENS";
          const cc = isBowlKind ? curInn.bowlTeamCode : curInn.teamCode;
          const ven = curSess.stadium ? (curSess.stadium.name + ", " + curSess.stadium.city) : "-";
          logStreakEventToMilestones({
            sessionId: curSess.id,
            format: curSess.format,
            matchLabel: curSess.teamA.code + " vs " + curSess.teamB.code,
            venue: ven,
            playerName: ev.playerName,
            countryCode: cc,
            tier: ev.tier, kind: ev.kind, title: ev.title, detail: ev.detail, overs: ev.overs
          });
          saveState(true);
        },
        onMatchFinished: (res) => {
          state.lastMatch = res;
          if (sess && sess.aclContext && HQ.ACLModule) {
            const ac = sess.aclContext;
            const mObj = ac.isPlayoff ? state.acl.playoffs[ac.roundKey] : state.acl.schedule[ac.matchIdx];
            if (mObj) HQ.ACLModule.recordACLMatchResult(state.acl, mObj, res, ac.isPlayoff, ac.roundKey, state);
            pushMatchToLedger(res, { compKey: "ACL", compName: "ICL 25-Over League" });
          } else if (sess && sess.domesticContext && HQ.AcademyModule) {
            const dc = sess.domesticContext;
            const cup = state.domesticCup;
            const mObj = dc.isFinal ? cup.finalMatch : cup.schedule[dc.matchIdx];
            if (mObj) {
              const out = HQ.AcademyModule.recordDomesticMatchResult(state, mObj, res, dc.isFinal);
              if (out && out.growthNotes && out.growthNotes.length) {
                showToast("Domestic Growth: " + out.growthNotes.slice(0, 2).join(", "));
              }
            }
          } else {
            const liveMeta = (sess && sess.seriesContext)
              ? { compKey: "SERIES", compName: sess.seriesContext.seriesName || "Series" }
              : (sess && sess.tournamentContext)
              ? { compKey: sess.tournamentContext.cupKey || "CUP", compName: sess.tournamentContext.cupName || sess.tournamentContext.badge || sess.tournamentContext.cupKey }
              : { compKey: "QUICK", compName: "Quick International" };
            recordInternationalResult(res, liveMeta);
          }
          const sc = sess && sess.seriesContext;
          if (sc && HQ.TournamentsSeries) {
            const serOut = HQ.TournamentsSeries.applyMatchResultToSeries(state, sc.seriesId, sc.matchIndex, res);
            if (serOut && serOut.seriesCompleted) {
              showToast(`SERIES COMPLETE! Winner: ${serOut.winnerName} · POTS: ${serOut.pots}`);
            } else if (serOut && (serOut.knockoutUnlocked || serOut.finalCreated)) {
              showToast("Knockout Teams Decided! TBA slots auto-filled from Points Table!");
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
          saveState(true);
          renderAll();
          if (res.skillUpAlerts && res.skillUpAlerts.length) {
            showToast("MATCH FORM SKILL UP! " + res.skillUpAlerts.join(" · "));
          } else {
            showToast(res.summary);
          }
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
    const uCode = getUserCode();
    const fmt = document.getElementById("matchFormat").value;
    const oppCode = document.getElementById("matchOpponent").value;
    const venId = document.getElementById("matchVenue").value;
    const teamA = state.countries.find((c) => c.code === uCode);
    const teamB = state.countries.find((c) => c.code === oppCode);
    const stadium = state.stadiums.find((s) => s.id === venId) || state.stadiums[0];
    const gLbl = state.activeGender === "WOMEN" ? "WOMEN'S " : "";

    if (HQ.LiveMatchUI) { HQ.LiveMatchUI.resetUI(); HQ.LiveMatchUI.openArena(); }
    const session = Engine.createLiveSession({
      format: fmt, teamA, teamB,
      squadA: getPlayingXI(uCode, fmt),
      squadB: getPlayingXI(oppCode, fmt),
      stadium,
      userCode: uCode,
      matchLabel: `${gLbl}${fmt} INTERNATIONAL`,
      difficulty: state.matchDifficulty || "MEDIUM",
      showIntro: true
    });
    state.activeLiveMatch = session;
    saveState();
    renderLiveMatch();
    showToast(session.status === "TOSS_DECISION" ? "ABRISTAN won the toss! Bat ya Bowl choose karein." : session.toss);
  }

  function playQuickMatch() {
    const chosenFmt = document.getElementById("matchFormat").value;
    const uCode = getUserCode(); const abrSquad = (state.playersByCountry[uCode] || []).filter((p) => !p.formats || p.formats[chosenFmt]);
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
    if (fm.teamA === "TBA" || fm.teamB === "TBA") return showToast("Pehle league/previous knockout matches poore karein — teams TBA hain!");
    const uCode = getUserCode();
    const oppCode = fm.teamA === uCode ? fm.teamB : fm.teamA;
    const fmt = ser.format;
    const teamA = state.countries.find((c) => c.code === uCode);
    const teamB = state.countries.find((c) => c.code === oppCode);
    const stadium = state.stadiums.find((s) => s.id === fm.venueId) || state.stadiums[0];

    switchTab("tab-match");
    if (HQ.LiveMatchUI) { HQ.LiveMatchUI.resetUI(); HQ.LiveMatchUI.openArena(); }
    const session = Engine.createLiveSession({
      format: fmt, teamA, teamB,
      squadA: getPlayingXI(uCode, fmt),
      squadB: getPlayingXI(oppCode, fmt),
      userCode: uCode,
      stadium,
      seriesContext: { seriesId, matchIndex, seriesName: ser.seriesName },
      difficulty: state.matchDifficulty || "MEDIUM",
      matchLabel: `${ser.seriesName} · ${fm.koLabel || (fm.isFinal ? "GRAND FINAL" : ("MATCH " + fm.matchNo))}`,
      showIntro: true
    });
    state.activeLiveMatch = session;
    saveState();
    renderLiveMatch();
    showToast(`${ser.seriesName} — ${fm.koLabel || (fm.isFinal ? "GRAND FINAL" : ("Match " + fm.matchNo))} Live!`);
  }

  function quickSimSeriesMatch(seriesId, matchIndex, silent) {
    const ser = (state.seriesList || []).find((s) => s.id === seriesId);
    if (!ser || !ser.matches[matchIndex] || ser.matches[matchIndex].played) return;
    const fm = ser.matches[matchIndex];
    if (fm.teamA === "TBA" || fm.teamB === "TBA") return silent ? null : showToast("Pehle league/previous knockout matches poore karein — teams TBA hain!");
    const teamA = state.countries.find((c) => c.code === fm.teamA);
    const teamB = state.countries.find((c) => c.code === fm.teamB);
    const stadium = state.stadiums.find((s) => s.id === fm.venueId) || state.stadiums[0];

    const res = Engine.simulateMatch({
      format: ser.format, teamA, teamB,
      squadA: getPlayingXI(fm.teamA, ser.format),
      squadB: getPlayingXI(fm.teamB, ser.format),
      stadium
    });
    recordInternationalResult(res, { compKey: "SERIES", compName: ser.seriesName || "Series" });
    const out = HQ.TournamentsSeries ? HQ.TournamentsSeries.applyMatchResultToSeries(state, seriesId, matchIndex, res) : null;
    if (!silent) {
      saveState();
      renderAll();
      if (out && out.seriesCompleted) showToast(`SERIES COMPLETE! Winner: ${out.winnerName} · POTS: ${out.pots}`);
      else if (out && (out.knockoutUnlocked || out.finalCreated)) showToast("Knockout Teams Decided! TBA slots auto-filled from Points Table!");
      else showToast(res.summary);
    }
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
    const uCode = getUserCode();
    const oppCode = m.a === uCode ? m.b : m.a;
    const fmt = cup.format;
    const teamA = state.countries.find((c) => c.code === uCode);
    const teamB = state.countries.find((c) => c.code === oppCode);
    const badge = isODIWC ? ("ODI WC · " + cup.stage) : ((ctx.cupKey || "CUP") + " · " + cup.stage);

    switchTab("tab-match");
    if (HQ.LiveMatchUI) { HQ.LiveMatchUI.resetUI(); HQ.LiveMatchUI.openArena(); }
    const session = Engine.createLiveSession({
      format: fmt, teamA, teamB,
      squadA: getPlayingXI(uCode, fmt),
      squadB: getPlayingXI(oppCode, fmt),
      userCode: uCode,
      stadium,
      tournamentContext: { ...ctx, badge },
      difficulty: state.matchDifficulty || "MEDIUM",
      matchLabel: badge,
      showIntro: true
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
    const cName = ctx.cupKey === "ODIWC" ? "ICC ODI World Cup" : (found.cup && found.cup.title ? found.cup.title : ctx.cupKey);
    recordInternationalResult(res, { compKey: ctx.cupKey || "CUP", compName: cName });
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
        recordInternationalResult(res, { compKey: "ODIWC", compName: "ICC ODI World Cup" });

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
        recordInternationalResult(res, { compKey: "ODIWC", compName: "ICC ODI World Cup" });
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
        recordInternationalResult(res, { compKey: "ODIWC", compName: "ICC ODI World Cup" });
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
      recordInternationalResult(res, { compKey: "ODIWC", compName: "ICC ODI World Cup" });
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
      if (HQ.TournamentsSeries && res.motmPlayerName) HQ.TournamentsSeries.creditPottToPlayer(state, res.motmPlayerName, wc.format);
      showToast(`WORLD CUP CHAMPION: ${res.winner.name}!`);
    }

    saveState();
    renderAll();
  }

  // ==================== TAB 5: DEDICATED 6-TEAM ACL T10 (acl_module.js) ====================
  function launchACLLiveMatch(ac) {
    if (!HQ.ACLModule) return;
    HQ.ACLModule.ensureSixTeamACL(state);
    const acl = state.acl;
    const m = ac.isPlayoff ? acl.playoffs[ac.roundKey] : acl.schedule[ac.matchIdx];
    if (!m || m.played) return;
    const tA = acl.teams.find((x) => x.id === m.a);
    const tB = acl.teams.find((x) => x.id === m.b);
    const st = state.stadiums.find((s) => s.id === m.venueId) || state.stadiums[0];
    // Put user's team as teamA so UI controls align cleanly
    const userIsA = tA.id === acl.userTeamId;
    const uTeam = userIsA ? tA : tB;
    const oTeam = userIsA ? tB : tA;

    switchTab("tab-match");
    if (HQ.LiveMatchUI) { HQ.LiveMatchUI.resetUI(); HQ.LiveMatchUI.openArena(); }
    const session = Engine.createLiveSession({
      format: "T25",
      teamA: { code: uTeam.id, name: uTeam.name },
      teamB: { code: oTeam.id, name: oTeam.name },
      squadA: (HQ.ACLModule.buildACLFullSquad ? HQ.ACLModule.buildACLFullSquad(uTeam, state) : HQ.ACLModule.buildACLMatchSquad(uTeam, state)),
      squadB: (HQ.ACLModule.buildACLFullSquad ? HQ.ACLModule.buildACLFullSquad(oTeam, state) : HQ.ACLModule.buildACLMatchSquad(oTeam, state)),
      stadium: st,
      aclContext: { ...ac, userTeamId: acl.userTeamId },
      difficulty: state.matchDifficulty || "MEDIUM",
      matchLabel: `ICL 25-Over · ${m.id}`,
      showIntro: true
    });
    state.activeLiveMatch = session;
    saveState(true);
    renderLiveMatch();
    showToast(`ICL 25-Over ${m.id}: ${uTeam.name} vs ${oTeam.name} Live!`);
  }


  function launchDomesticLiveMatch(dc) {
    if (!HQ.AcademyModule) return;
    HQ.AcademyModule.ensureAcademyState(state);
    const cup = state.domesticCup;
    const m = dc.isFinal ? cup.finalMatch : cup.schedule[dc.matchIdx];
    if (!m || m.played) return;
    const tA = cup.teams.find((t) => t.id === m.a);
    const tB = cup.teams.find((t) => t.id === m.b);
    const st = state.stadiums.find((s) => s.id === m.venueId) || state.stadiums[0];
    const userIsA = tA.id === cup.userTeamId;
    const uTeam = userIsA ? tA : tB;
    const oTeam = userIsA ? tB : tA;

    switchTab("tab-match");
    if (HQ.LiveMatchUI) { HQ.LiveMatchUI.resetUI(); HQ.LiveMatchUI.openArena(); }
    const session = Engine.createLiveSession({
      format: cup.format,
      teamA: { code: uTeam.id, name: uTeam.name },
      teamB: { code: oTeam.id, name: oTeam.name },
      squadA: HQ.AcademyModule.buildDomesticSquad(uTeam, state),
      squadB: HQ.AcademyModule.buildDomesticSquad(oTeam, state),
      userCode: cup.userTeamId,
      stadium: st,
      domesticContext: { ...dc, userTeamId: cup.userTeamId },
      difficulty: state.matchDifficulty || "MEDIUM",
      matchLabel: `${cup.title} · ${dc.isFinal ? "GRAND FINAL" : ("Match " + m.matchNo)}`,
      showIntro: true
    });
    state.activeLiveMatch = session;
    saveState(true);
    renderLiveMatch();
    showToast(`${cup.title}: ${uTeam.name} vs ${oTeam.name} Live!`);
  }

  // ==================== DEDICATED UPCOMING MATCHES SCHEDULE TAB (POINT 9) ====================
  function renderScheduleTab() {
    if (HQ.TournamentsSeries) HQ.TournamentsSeries.ensureV14State(state);
    if (HQ.ACLModule) HQ.ACLModule.ensureSixTeamACL(state);
    if (HQ.AcademyModule) HQ.AcademyModule.ensureAcademyState(state);

    const filter = state.activeScheduleFilter || "ALL";
    document.querySelectorAll("#scheduleFilterPills .pill").forEach((p) => {
      p.classList.toggle("active", p.dataset.sf === filter);
    });

    const uCode = getUserCode();
    const flagOf = (cc) => (HQ.Flags && state.countries.some((c) => c.code === cc) ? HQ.Flags.flagImgHTML(cc, 15) : "");
    const items = [];

    // 1. Series & Tours
    (state.seriesList || []).filter((s) => !s.completed).forEach((ser) => {
      ser.matches.forEach((m, mi) => {
        if (m.played || m.teamA === "TBA" || m.teamB === "TBA") return;
        const involves = (m.teamA === uCode || m.teamB === uCode);
        items.push({
          cat: "SERIES",
          fmt: ser.format,
          comp: ser.seriesName,
          label: m.koLabel || (m.isFinal ? "GRAND FINAL" : ("Match " + m.matchNo)),
          matchHtml: `${flagOf(m.teamA)} <b>${m.teamA}</b> vs ${flagOf(m.teamB)} <b>${m.teamB}</b>`,
          venue: m.venueName || "-",
          canLive: involves,
          onLive: () => launchSeriesLiveMatch(ser.id, mi),
          onSim: () => quickSimSeriesMatch(ser.id, mi)
        });
      });
    });

    // 2. World Cup & ICC Tournaments
    const collectCup = (cupKey, cup) => {
      if (!cup || cup.stage === "COMPLETED") return;
      const hostVenues = state.stadiums.filter((s) => s.countryCode === cup.hostCode);
      const venues = hostVenues.length ? hostVenues : state.stadiums.slice(0, 5);
      const title = cupKey === "ODIWC" ? "ICC ODI World Cup" : (cup.title || cupKey);

      if (cup.stage === "GROUP_STAGE" || cup.stage === "GROUPS" || cup.stage === "SUPER_12" || cup.stage === "LEAGUE") {
        const stType = cup.stage === "SUPER_12" ? "SUPER12" : "GROUP";
        const gList = cup.stage === "SUPER_12" ? (cup.super12 || []) : (cup.groups || []);
        gList.forEach((g, gi) => {
          (g.fixtures || []).forEach((f, fi) => {
            if (f.played || (f.a !== uCode && f.b !== uCode)) return;
            const st = venues[fi % venues.length] || state.stadiums[0];
            const ctx = { cupKey, stageType: stType, groupIdx: gi, fixIdx: fi, stadiumId: st.id };
            items.push({
              cat: "CUPS",
              fmt: cup.format,
              comp: title,
              label: g.name,
              matchHtml: `${flagOf(f.a)} <b>${f.a}</b> vs ${flagOf(f.b)} <b>${f.b}</b>`,
              venue: `${st.name}, ${st.city}`,
              canLive: true,
              onLive: () => launchTournamentLiveMatch(ctx),
              onSim: () => quickSimTournamentMatch(ctx)
            });
          });
        });
      } else if (cup.knockouts) {
        const addKo = (lbl, rk, m, ki) => {
          if (!m || m.winner) return;
          const ctx = { cupKey, stageType: "KO", koRound: rk, koIdx: ki, stadiumId: m.stadiumId || venues[0].id };
          items.push({
            cat: "CUPS",
            fmt: cup.format,
            comp: title,
            label: lbl,
            matchHtml: `${flagOf(m.a)} <b>${m.a}</b> vs ${flagOf(m.b)} <b>${m.b}</b>`,
            venue: m.venue || "-",
            canLive: (m.a === uCode || m.b === uCode),
            onLive: () => launchTournamentLiveMatch(ctx),
            onSim: () => quickSimTournamentMatch(ctx)
          });
        };
        if (cup.stage === "QUARTER_FINALS") (cup.knockouts.qf || []).forEach((m, i) => addKo("QF" + (i + 1), "qf", m, i));
        if (cup.stage === "SEMI_FINALS") (cup.knockouts.sf || []).forEach((m, i) => addKo("SF" + (i + 1), "sf", m, i));
        if (cup.stage === "FINAL") {
          if (cup.knockouts.bronze) addKo("Bronze Medal", "bronze", cup.knockouts.bronze, 0);
          if (cup.knockouts.final) addKo("Grand Final", "final", cup.knockouts.final, 0);
        }
      }
    };
    collectCup("ODIWC", state.worldCup);
    if (state.tournaments) {
      ["T20WC", "WTC", "OLYMPICS", "ASSOCIATE", "CHAMPIONS"].forEach((ck) => collectCup(ck, state.tournaments[ck]));
    }

    // 3. ACL T10 League & Playoffs
    if (state.acl && Array.isArray(state.acl.schedule)) {
      const acl = state.acl;
      const tName = (id) => acl.teams.find((t) => t.id === id)?.name || id;
      const vName = (vid) => { const s = state.stadiums.find((x) => x.id === vid); return s ? (s.name + ", " + s.city) : "ABRISTAN"; };
      const addAclPO = (lbl, rk, m) => {
        if (!m || m.played) return;
        items.push({
          cat: "ACL", fmt: "T25", comp: "ICL 25-Over Playoffs", label: lbl,
          matchHtml: `<b>${tName(m.a)}</b> vs <b>${tName(m.b)}</b>`,
          venue: vName(m.venueId),
          canLive: (m.a === acl.userTeamId || m.b === acl.userTeamId),
          onLive: () => launchACLLiveMatch({ isPlayoff: true, roundKey: rk }),
          onSim: () => {
            const tA = acl.teams.find((x) => x.id === m.a), tB = acl.teams.find((x) => x.id === m.b);
            const st = state.stadiums.find((x) => x.id === m.venueId) || state.stadiums[0];
            const res = Engine.simulateMatch({ format: "T25", teamA: { code: tA.id, name: tA.name }, teamB: { code: tB.id, name: tB.name }, squadA: HQ.ACLModule.buildACLMatchSquad(tA, state), squadB: HQ.ACLModule.buildACLMatchSquad(tB, state), stadium: st, difficulty: state.matchDifficulty || "MEDIUM" });
            HQ.ACLModule.recordACLMatchResult(acl, m, res, true, rk, state);
            saveState(true); renderAll(); showToast(res.summary);
          }
        });
      };
      if (acl.playoffs) { addAclPO("Qualifier 1", "q1", acl.playoffs.q1); addAclPO("Eliminator", "elim", acl.playoffs.elim); addAclPO("Qualifier 2", "q2", acl.playoffs.q2); addAclPO("Grand Final", "final", acl.playoffs.final); }
      acl.schedule.forEach((m, idx) => {
        if (m.played || (m.a !== acl.userTeamId && m.b !== acl.userTeamId)) return;
        items.push({
          cat: "ACL", fmt: "T25", comp: "ICL 25-Over League", label: m.id + " · " + m.leg,
          matchHtml: `<b>${tName(m.a)}</b> vs <b>${tName(m.b)}</b>`,
          venue: vName(m.venueId),
          canLive: true,
          onLive: () => launchACLLiveMatch({ isPlayoff: false, matchIdx: idx }),
          onSim: () => {
            const tA = acl.teams.find((x) => x.id === m.a), tB = acl.teams.find((x) => x.id === m.b);
            const st = state.stadiums.find((x) => x.id === m.venueId) || state.stadiums[0];
            const res = Engine.simulateMatch({ format: "T25", teamA: { code: tA.id, name: tA.name }, teamB: { code: tB.id, name: tB.name }, squadA: HQ.ACLModule.buildACLMatchSquad(tA, state), squadB: HQ.ACLModule.buildACLMatchSquad(tB, state), stadium: st, difficulty: state.matchDifficulty || "MEDIUM" });
            HQ.ACLModule.recordACLMatchResult(acl, m, res, false, "", state);
            saveState(true); renderAll(); showToast(res.summary);
          }
        });
      });
    }

    // 4. Regional Domestic Trophy
    if (state.domesticCup) {
      const cup = state.domesticCup;
      const tName = (id) => cup.teams.find((t) => t.id === id)?.name || id;
      const allDom = [...(cup.schedule || []), ...(cup.finalMatch ? [cup.finalMatch] : [])];
      allDom.forEach((m, idx) => {
        if (m.played || (m.a !== cup.userTeamId && m.b !== cup.userTeamId)) return;
        const isFin = !!m.isFinal;
        items.push({
          cat: "DOMESTIC", fmt: cup.format, comp: cup.title, label: isFin ? "GRAND FINAL" : ("Match " + m.matchNo),
          matchHtml: `<b>${tName(m.a)}</b> vs <b>${tName(m.b)}</b>`,
          venue: m.venueName || "-",
          canLive: true,
          onLive: () => launchDomesticLiveMatch({ isFinal: isFin, matchIdx: idx }),
          onSim: () => {
            const tA = cup.teams.find((x) => x.id === m.a), tB = cup.teams.find((x) => x.id === m.b);
            const st = state.stadiums.find((x) => x.id === m.venueId) || state.stadiums[0];
            const res = Engine.simulateMatch({ format: cup.format, teamA: { code: tA.id, name: tA.name }, teamB: { code: tB.id, name: tB.name }, squadA: HQ.AcademyModule.buildDomesticSquad(tA, state), squadB: HQ.AcademyModule.buildDomesticSquad(tB, state), stadium: st, difficulty: state.matchDifficulty || "MEDIUM" });
            HQ.AcademyModule.recordDomesticMatchResult(state, m, res, isFin);
            saveState(true); renderAll(); showToast(res.summary);
          }
        });
      });
    }

    const filtered = filter === "ALL" ? items : items.filter((it) => it.cat === filter);
    const badge = document.getElementById("scheduleTotalBadge");
    if (badge) badge.textContent = `${filtered.length} Upcoming Match${filtered.length === 1 ? "" : "es"}`;

    const listEl = document.getElementById("scheduleTabList");
    if (!listEl) return;
    if (!filtered.length) {
      listEl.innerHTML = `<div class="muted" style="text-align:center;padding:18px;font-size:0.78rem;">Is filter me koi upcoming match nahi hai.<br/><br/>
        <button class="btn btn-gold btn-sm" id="btnSchedGoSeries" type="button">+ Create Series</button>
        <button class="btn btn-primary btn-sm" id="btnSchedGoCups" type="button">Open World Cups</button>
      </div>`;
      const b1 = document.getElementById("btnSchedGoSeries"); if (b1) b1.onclick = () => switchTab("tab-series");
      const b2 = document.getElementById("btnSchedGoCups"); if (b2) b2.onclick = () => switchTab("tab-worldcup");
      return;
    }

    listEl.innerHTML = `<div class="ser-fix-list">` + filtered.map((it, i) => `
      <div class="ser-fix-row next">
        <div style="min-width:0;flex:1;">
          <span class="fmt-pill-tag ${it.fmt}">${it.fmt}</span>
          <span class="gold" style="font-size:0.71rem;font-weight:800;">${it.comp} · ${it.label}</span>
          <div style="font-size:0.79rem;margin-top:2px;">${it.matchHtml}</div>
          <div class="muted" style="font-size:0.68rem;">${it.venue}</div>
        </div>
        <div style="display:flex;gap:4px;flex-shrink:0;">
          ${it.canLive ? `<button class="btn btn-gold btn-sm sched-tab-live" data-idx="${i}" type="button">Play Live</button>` : ""}
          <button class="btn btn-sm sched-tab-sim" data-idx="${i}" type="button">Quick Sim</button>
        </div>
      </div>`).join("") + `</div>`;

    listEl.querySelectorAll(".sched-tab-live").forEach((b) => {
      b.onclick = () => filtered[Number(b.dataset.idx)].onLive();
    });
    listEl.querySelectorAll(".sched-tab-sim").forEach((b) => {
      b.onclick = () => filtered[Number(b.dataset.idx)].onSim();
    });
  }

  function renderACLTab() {
    if (HQ.ACLModule) {
      HQ.ACLModule.render({ state, saveState, showToast, launchACLLiveMatch, renderAll });
    }
  }

  // ==================== TAB 6: DEDICATED INTERNATIONAL RANKINGS (FLAGS + BAT / BOWL / ALL-ROUNDER) ====================
  function renderRankingsTab() {
    document.querySelectorAll("#rankPills .pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.format === state.activeRankFormat);
    });
    const fmt = state.activeRankFormat;
    const flagOf = (cc) => (HQ.Flags ? HQ.Flags.flagImgHTML(cc, 18) : "");

    const eligForRank = HQ.getCountriesForFormat ? HQ.getCountriesForFormat(state.countries, fmt) : state.countries;
    const rtTitle = document.getElementById("rankTabTitle");
    if (rtTitle) rtTitle.textContent = `International Team Rankings (${eligForRank.length} ${fmt} Nations)`;
    const sorted = [...eligForRank].sort((a, b) => (b.ratings[fmt] || 0) - (a.ratings[fmt] || 0));
    document.getElementById("rankingsBody").innerHTML = sorted.map((c, i) => `
      <tr class="${c.code === "ABR" ? "host-row" : ""}">
        <td><b>${(c.ratings[fmt] || 0) === 0 ? "Unranked" : ("#" + (i + 1))}</b></td>
        <td>${flagOf(c.code)} <b class="${c.code === "ABR" ? "gold" : ""}">${c.name}</b> <span class="muted">(${c.code})</span></td>
        <td>${c.tier}</td>
        <td><b>${c.ratings[fmt] || 0}</b></td>
      </tr>
    `).join("");

    const allP = Object.values(state.playersByCountry).flat().map(normalizePlayer);
    const topBat = [...allP].filter((p) => (p.career[fmt].batRatingPts || 0) > 0 || p.countryCode === "ABR")
      .sort((a, b) => (b.career[fmt].batRatingPts || 0) - (a.career[fmt].batRatingPts || 0) || (b.career[fmt].runs - a.career[fmt].runs))
      .slice(0, 15);
    const topBowl = [...allP].filter((p) => Engine.isGenuineBowler(p) && ((p.career[fmt].bowlRatingPts || 0) > 0 || p.countryCode === "ABR"))
      .sort((a, b) => (b.career[fmt].bowlRatingPts || 0) - (a.career[fmt].bowlRatingPts || 0) || (b.career[fmt].wickets - a.career[fmt].wickets))
      .slice(0, 15);
    const topAR = [...allP].filter((p) => Engine.isGenuineBowler(p) && ((p.career[fmt].arRatingPts || 0) > 0 || (p.role || "").toLowerCase().includes("all")))
      .sort((a, b) => (b.career[fmt].arRatingPts || 0) - (a.career[fmt].arRatingPts || 0))
      .slice(0, 15);

    document.getElementById("topBatRankBody").innerHTML = topBat.map((p, i) => `
      <tr class="${p.countryCode === "ABR" ? "host-row" : ""}">
        <td>${(p.career[fmt].batRatingPts || 0) > 0 ? ("#" + (i + 1)) : "-"}</td>
        <td>${flagOf(p.countryCode)} <b>${p.fullName}</b></td>
        <td>${p.career[fmt].runs}</td>
        <td class="gold"><b>${p.career[fmt].batRatingPts || 0}</b></td>
      </tr>
    `).join("");

    document.getElementById("topBowlRankBody").innerHTML = topBowl.map((p, i) => `
      <tr class="${p.countryCode === "ABR" ? "host-row" : ""}">
        <td>${(p.career[fmt].bowlRatingPts || 0) > 0 ? ("#" + (i + 1)) : "-"}</td>
        <td>${flagOf(p.countryCode)} <b>${p.fullName}</b></td>
        <td>${p.career[fmt].wickets}</td>
        <td class="gold"><b>${p.career[fmt].bowlRatingPts || 0}</b></td>
      </tr>
    `).join("");

    const arBody = document.getElementById("topArRankBody");
    if (arBody) {
      arBody.innerHTML = topAR.map((p, i) => `
        <tr class="${p.countryCode === "ABR" ? "host-row" : ""}">
          <td>${(p.career[fmt].arRatingPts || 0) > 0 ? ("#" + (i + 1)) : "-"}</td>
          <td>${flagOf(p.countryCode)} <b>${p.fullName}</b></td>
          <td>${p.career[fmt].runs}/${p.career[fmt].wickets}</td>
          <td class="gold"><b>${p.career[fmt].arRatingPts || 0}</b></td>
        </tr>
      `).join("");
    }
  }

  // ==================== TAB 7: UNIVERSAL RECORD BOOK (TOURNAMENT-BY-TOURNAMENT + HOME/AWAY FILTERS) ====================
  function matchPassesGlobalFilters(m, compFilter, fmtFilter) {
    if (!m) return false;
    if (fmtFilter && fmtFilter !== "ALL" && m.format !== fmtFilter) return false;
    if (compFilter && compFilter !== "ALL") {
      if (compFilter.startsWith("SERNAME:")) {
        const want = compFilter.slice(8);
        if (m.compName !== want) return false;
      } else if (m.compKey !== compFilter) {
        return false;
      }
    }
    return true;
  }

  function renderRecordsTab() {
    document.querySelectorAll("#recSubPills .pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.sub === state.activeRecSubTab);
    });
    const box = document.getElementById("recordsContentBox");
    const flagOf = (cc) => (HQ.Flags ? HQ.Flags.flagImgHTML(cc, 16) : "");
    const compFilter = state.activeRecComp || "ALL";
    const venueSplit = state.activeRecVenueSplit || "ALL"; // "ALL" | "HOME" | "AWAY"
    const ledger = Array.isArray(state.matchLedger) ? state.matchLedger : [];
    const isFiltered = (compFilter !== "ALL" || venueSplit !== "ALL");

    // Gather unique named Series present in ledger for granular tournament-by-tournament filtering!
    const seriesNamesSet = new Set();
    ledger.forEach((m) => { if (m.compKey === "SERIES" && m.compName) seriesNamesSet.add(m.compName); });
    const compOptions = [
      ["ALL", "All Tournaments & Series (Full Career)"],
      ["ODIWC", "ICC ODI World Cup"],
      ["T20WC", "ICC T20 World Cup"],
      ["WTC", "World Test Championship (WTC)"],
      ["CHAMPIONS", "ICC Champions Trophy"],
      ["OLYMPICS", "Olympics Cricket Games"],
      ["ASSOCIATE", "Associate Nations Cup"],
      ["SERIES", "All Bilateral & Multi-Team Series"],
      ["QUICK", "Quick International Matches"],
      ["ACL", "ACL T10 League"],
      ...[...seriesNamesSet].map((sn) => ["SERNAME:" + sn, "Series: " + sn])
    ].map(([k, lbl]) => `<option value="${String(k).replace(/"/g, "&quot;")}" ${compFilter === k ? "selected" : ""}>${lbl}</option>`).join("");

    const globalFilterHTML = `
      <div class="rec-global-filters">
        <div class="field" style="margin:0;">
          <label>Tournament / Competition Filter (Har Tournament Alag Dekhein)</label>
          <select id="recCompSel">${compOptions}</select>
        </div>
        <div class="field" style="margin:0;">
          <label>Home / Away Venue Filter</label>
          <select id="recVenueSplitSel">
            <option value="ALL" ${venueSplit === "ALL" ? "selected" : ""}>All Venues (Home + Away)</option>
            <option value="HOME" ${venueSplit === "HOME" ? "selected" : ""}>Home Matches Only</option>
            <option value="AWAY" ${venueSplit === "AWAY" ? "selected" : ""}>Away / Foreign Matches Only</option>
          </select>
        </div>
      </div>
      ${isFiltered ? ("<div class=\"muted\" style=\"font-size:0.7rem;margin-bottom:8px;padding:5px 8px;background:rgba(234,179,8,0.10);border:1px solid rgba(234,179,8,0.35);border-radius:8px;\">Active Filter: <b class=\"gold\">" + (compFilter === "ALL" ? "All Tournaments" : compFilter.replace("SERNAME:", "")) + "</b> · <b class=\"blue\">" + (venueSplit === "ALL" ? "Home + Away" : (venueSplit + " Only")) + "</b> (Matches logged in ledger: <b>" + ledger.length + "</b>)</div>") : ""}
    `;

    const bindGlobalFilters = () => {
      const cs = document.getElementById("recCompSel");
      if (cs) cs.onchange = (e) => { state.activeRecComp = e.target.value; renderRecordsTab(); };
      const vs = document.getElementById("recVenueSplitSel");
      if (vs) vs.onchange = (e) => { state.activeRecVenueSplit = e.target.value; renderRecordsTab(); };
    };

    // -------------------- SUB-TAB 1: CAREER MODE (BAT / BOWL / FLD / WK) --------------------
    if (state.activeRecSubTab === "CAREER") {
      const fmt = state.activeRecFormat || "ODI";
      const cFilter = state.activeRecCountry || "ALL";
      const cat = state.activeCareerCat || "BAT";

      let rowsList = [];
      if (!isFiltered) {
        const list = (cFilter === "ALL" ? Object.values(state.playersByCountry).flat() : (state.playersByCountry[cFilter] || [])).map(normalizePlayer);
        rowsList = list.map((p) => {
          const s = p.career[fmt];
          return {
            fullName: p.fullName, countryCode: p.countryCode, isBowler: Engine.isGenuineBowler(p), isWK: Engine.isWicketkeeper(p),
            matches: Math.floor(s.matches || 0), innings: s.innings || 0, notOuts: s.notOuts || 0,
            runs: s.runs || 0, hs: s.hs || 0, ballsFaced: s.ballsFaced || 0, fours: s.fours || 0, sixes: s.sixes || 0,
            fifties: s.fifties || 0, hundreds: s.hundreds || 0,
            bowlBalls: s.bowlBalls || 0, maidens: s.maidens || 0, runsConceded: s.runsConceded || 0, wickets: s.wickets || 0,
            bestW: s.bestW || 0, bestR: s.bestR || 0, fourW: s.fourW || 0, fiveW: s.fiveW || 0,
            catches: s.catches || 0, runOuts: s.runOuts || 0, wkCatches: s.wkCatches || 0, stumpings: s.stumpings || 0
          };
        });
      } else {
        // Dynamically aggregate exact Tournament + Home/Away stats from state.matchLedger!
        const pMap = {};
        const getP = (id, name, cc) => {
          const k = (id || name) + "_" + cc;
          if (!pMap[k]) {
            pMap[k] = {
              fullName: name, countryCode: cc, isBowler: false, isWK: false, _mSet: new Set(),
              matches: 0, innings: 0, notOuts: 0, runs: 0, hs: 0, ballsFaced: 0, fours: 0, sixes: 0, fifties: 0, hundreds: 0,
              bowlBalls: 0, maidens: 0, runsConceded: 0, wickets: 0, bestW: 0, bestR: 0, fourW: 0, fiveW: 0,
              catches: 0, runOuts: 0, wkCatches: 0, stumpings: 0
            };
          }
          return pMap[k];
        };
        const venueOk = (teamCode, hostCountry) => {
          if (venueSplit === "ALL") return true;
          if (venueSplit === "HOME") return teamCode === hostCountry;
          return teamCode !== hostCountry;
        };

        ledger.forEach((m) => {
          if (!matchPassesGlobalFilters(m, compFilter, compFilter === "ACL" ? "ALL" : fmt)) return;
          (m.innings || []).forEach((inn) => {
            if ((cFilter === "ALL" || inn.teamCode === cFilter) && venueOk(inn.teamCode, m.hostCountry)) {
              (inn.batters || []).forEach((b) => {
                const rec = getP(b.id, b.name, inn.teamCode);
                rec._mSet.add(m.id);
                rec.innings += 1;
                if (!b.out) rec.notOuts += 1;
                rec.runs += (b.r || 0);
                rec.ballsFaced += (b.b || 0);
                rec.fours += (b.f || 0);
                rec.sixes += (b.s || 0);
                if ((b.r || 0) > rec.hs) rec.hs = b.r || 0;
                if ((b.r || 0) >= 100) rec.hundreds += 1;
                else if ((b.r || 0) >= 50) rec.fifties += 1;
              });
            }
            if ((cFilter === "ALL" || inn.bowlTeamCode === cFilter) && venueOk(inn.bowlTeamCode, m.hostCountry)) {
              (inn.bowlers || []).forEach((bw) => {
                const rec = getP(bw.id, bw.name, inn.bowlTeamCode);
                rec._mSet.add(m.id);
                rec.isBowler = true;
                rec.bowlBalls += (bw.bl || 0);
                rec.maidens += (bw.m || 0);
                rec.runsConceded += (bw.r || 0);
                rec.wickets += (bw.w || 0);
                if ((bw.w || 0) >= 5) rec.fiveW += 1;
                else if ((bw.w || 0) === 4) rec.fourW += 1;
                if ((bw.w || 0) > rec.bestW || ((bw.w || 0) === rec.bestW && (rec.bestR === 0 || (bw.r || 0) < rec.bestR))) {
                  rec.bestW = bw.w || 0; rec.bestR = bw.r || 0;
                }
              });
              (inn.fielders || []).forEach((fr) => {
                const rec = getP(fr.id, fr.name, inn.bowlTeamCode);
                rec._mSet.add(m.id);
                rec.catches += (fr.ct || 0);
                rec.runOuts += (fr.ro || 0);
                rec.wkCatches += (fr.wk || 0);
                rec.stumpings += (fr.st || 0);
                if ((fr.wk || 0) + (fr.st || 0) > 0) rec.isWK = true;
              });
            }
          });
        });
        rowsList = Object.values(pMap).map((r) => { r.matches = r._mSet.size; return r; });
      }

      let headHtml = "", rowsHtml = "";
      if (cat === "BAT") {
        const sorted = [...rowsList].sort((a, b) => b.runs - a.runs).slice(0, 60);
        headHtml = "<tr><th>Player</th><th>Team</th><th>M</th><th>Inn</th><th>NO</th><th>Runs</th><th>HS</th><th>Avg</th><th>SR</th><th>50/100</th><th>4s/6s</th></tr>";
        rowsHtml = sorted.length ? sorted.map((s) => {
          const outs = Math.max(0, s.innings - s.notOuts);
          const avg = outs > 0 ? (s.runs / outs).toFixed(2) : (s.runs > 0 ? s.runs.toFixed(2) : "0.00");
          const sr = s.ballsFaced > 0 ? ((s.runs / s.ballsFaced) * 100).toFixed(1) : "0.0";
          return `<tr class="${s.countryCode === getUserCode() ? "host-row" : ""}"><td><b>${s.fullName}</b></td><td>${flagOf(s.countryCode)} ${s.countryCode}</td><td>${s.matches}</td><td>${s.innings}</td><td>${s.notOuts}</td><td><b class="gold">${s.runs}</b></td><td>${s.hs}</td><td><b>${avg}</b></td><td>${sr}</td><td>${s.fifties}/${s.hundreds}</td><td>${s.fours}/${s.sixes}</td></tr>`;
        }).join("") : '<tr><td colspan="11" class="muted" style="text-align:center;padding:12px;">Is Tournament / Home-Away filter me abhi koi match stats nahi hain — matches play/sim karein!</td></tr>';
      } else if (cat === "BOWL") {
        const sorted = [...rowsList].filter((p) => p.isBowler || p.wickets > 0).sort((a, b) => b.wickets - a.wickets).slice(0, 60);
        headHtml = "<tr><th>Player</th><th>Team</th><th>M</th><th>Overs</th><th>Mdn</th><th>Runs</th><th>Wkts</th><th>Best</th><th>Avg</th><th>Econ</th><th>SR</th><th>4W/5W</th></tr>";
        rowsHtml = sorted.length ? sorted.map((s) => {
          const avg = s.wickets > 0 ? (s.runsConceded / s.wickets).toFixed(2) : "0.00";
          const econ = s.bowlBalls > 0 ? (s.runsConceded / (s.bowlBalls / 6)).toFixed(2) : "0.00";
          const sr = s.wickets > 0 ? (s.bowlBalls / s.wickets).toFixed(1) : "0.0";
          return `<tr class="${s.countryCode === getUserCode() ? "host-row" : ""}"><td><b>${s.fullName}</b></td><td>${flagOf(s.countryCode)} ${s.countryCode}</td><td>${s.matches}</td><td>${Engine.fmtOvers(s.bowlBalls)}</td><td>${s.maidens}</td><td>${s.runsConceded}</td><td><b class="gold">${s.wickets}</b></td><td>${s.bestW}/${s.bestR}</td><td><b>${avg}</b></td><td>${econ}</td><td>${sr}</td><td>${s.fourW}/${s.fiveW}</td></tr>`;
        }).join("") : '<tr><td colspan="12" class="muted" style="text-align:center;padding:12px;">Is filter me koi bowling stats nahi hain.</td></tr>';
      } else if (cat === "FLD") {
        const sorted = [...rowsList].sort((a, b) => (b.catches + b.runOuts * 2) - (a.catches + a.runOuts * 2)).slice(0, 60);
        headHtml = "<tr><th>Player</th><th>Team</th><th>Matches</th><th>Most Catches</th><th>Most Run Outs</th><th>Total Fielding</th></tr>";
        rowsHtml = sorted.length ? sorted.map((s) => `<tr class="${s.countryCode === getUserCode() ? "host-row" : ""}"><td><b>${s.fullName}</b></td><td>${flagOf(s.countryCode)} ${s.countryCode}</td><td>${s.matches}</td><td><b class="gold">${s.catches}</b></td><td><b class="green">${s.runOuts}</b></td><td><b>${s.catches + s.runOuts}</b></td></tr>`).join("") : '<tr><td colspan="6" class="muted" style="text-align:center;padding:12px;">Is filter me koi fielding stats nahi hain.</td></tr>';
      } else {
        const sorted = [...rowsList].filter((p) => p.isWK || p.wkCatches > 0 || p.stumpings > 0).sort((a, b) => (b.wkCatches + b.stumpings) - (a.wkCatches + a.stumpings)).slice(0, 40);
        headHtml = "<tr><th>Wicketkeeper</th><th>Team</th><th>Matches</th><th>WK Catches</th><th>Stumpings</th><th>Total Dismissals</th></tr>";
        rowsHtml = sorted.length ? sorted.map((s) => `<tr class="${s.countryCode === getUserCode() ? "host-row" : ""}"><td><b>${s.fullName}</b></td><td>${flagOf(s.countryCode)} ${s.countryCode}</td><td>${s.matches}</td><td><b class="gold">${s.wkCatches}</b></td><td><b class="blue">${s.stumpings}</b></td><td><b>${s.wkCatches + s.stumpings}</b></td></tr>`).join("") : '<tr><td colspan="6" class="muted" style="text-align:center;padding:12px;">Is filter me koi WK dismissals nahi hain.</td></tr>';
      }

      box.innerHTML = globalFilterHTML + `
        <div class="pill-row" id="careerCatPills" style="margin-bottom:8px;">
          <button class="pill ${cat === "BAT" ? "active" : ""}" data-cat="BAT" type="button">Batting Stats</button>
          <button class="pill ${cat === "BOWL" ? "active" : ""}" data-cat="BOWL" type="button">Bowling Stats</button>
          <button class="pill ${cat === "FLD" ? "active" : ""}" data-cat="FLD" type="button">Fielding (Catches &amp; Run Outs)</button>
          <button class="pill ${cat === "WK" ? "active" : ""}" data-cat="WK" type="button">Wicketkeeping (WK)</button>
        </div>
        <div class="form-grid">
          <div class="field">
            <label>Format</label>
            <select id="recFmtSel">
              <option value="TEST" ${fmt === "TEST" ? "selected" : ""}>TEST (15 Nations)</option>
              <option value="ODI" ${fmt === "ODI" ? "selected" : ""}>ODI (30 Nations)</option>
              <option value="T20I" ${fmt === "T20I" ? "selected" : ""}>T20I (50 Nations)</option>
            </select>
          </div>
          <div class="field">
            <label>Country</label>
            <select id="recCountrySel">
              <option value="ALL" ${cFilter === "ALL" ? "selected" : ""}>All ${state.countries.length} Countries</option>
              ${state.countries.map((c) => `<option value="${c.code}" ${cFilter === c.code ? "selected" : ""}>${c.name} (${c.code})</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="table-wrap"><table><thead>${headHtml}</thead><tbody>${rowsHtml}</tbody></table></div>
      `;
      bindGlobalFilters();
      box.querySelectorAll("#careerCatPills .pill").forEach((b) => {
        b.onclick = () => { state.activeCareerCat = b.dataset.cat; renderRecordsTab(); };
      });
      document.getElementById("recFmtSel").onchange = (e) => { state.activeRecFormat = e.target.value; renderRecordsTab(); };
      document.getElementById("recCountrySel").onchange = (e) => { state.activeRecCountry = e.target.value; renderRecordsTab(); };
      return;
    }

    // -------------------- SUB-TAB 2: TEAM RECORDS (FILTERABLE BY TOURNAMENT & HOME/AWAY!) --------------------
    if (state.activeRecSubTab === "TEAMREC") {
      const fmt = state.activeTeamRecFmt || "ODI";
      const cc = state.activeTeamRecCountry || getUserCode();
      const cObj = state.countries.find((c) => c.code === cc) || state.countries[0];
      let tr;

      if (!isFiltered) {
        tr = ensureTeamRecordObj(cObj, fmt);
      } else {
        tr = {
          highestTotal: "0/0", highestTotalVal: 0, highestTotalOpp: "-",
          lowestTotal: "-", lowestTotalVal: 9999, lowestTotalOpp: "-",
          highestChase: "-", highestChaseVal: 0, highestChaseOpp: "-",
          lowestDefend: "-", lowestDefendVal: 9999, lowestDefendOpp: "-",
          highPowerplay: 0, highMiddle: 0, highDeath: 0,
          homeWins: 0, awayWins: 0,
          hugeRunWin: "-", hugeRunWinVal: 0, hugeWktWin: "-", hugeWktWinVal: 0,
          hugeBallsSpare: "-", hugeBallsSpareVal: 0, lowestMarginWin: "-", lowestMarginWinVal: 9999,
          partnerships: { 1:{runs:0,pair:"-",opp:"-"},2:{runs:0,pair:"-",opp:"-"},3:{runs:0,pair:"-",opp:"-"},4:{runs:0,pair:"-",opp:"-"},5:{runs:0,pair:"-",opp:"-"},6:{runs:0,pair:"-",opp:"-"},7:{runs:0,pair:"-",opp:"-"},8:{runs:0,pair:"-",opp:"-"},9:{runs:0,pair:"-",opp:"-"},10:{runs:0,pair:"-",opp:"-"} }
        };
        ledger.forEach((m) => {
          if (!matchPassesGlobalFilters(m, compFilter, compFilter === "ACL" ? "ALL" : fmt)) return;
          if (m.teamA !== cc && m.teamB !== cc) return;
          const isHome = m.hostCountry === cc;
          if (venueSplit === "HOME" && !isHome) return;
          if (venueSplit === "AWAY" && isHome) return;

          (m.innings || []).forEach((inn) => {
            if (inn.teamCode !== cc) return;
            const opp = inn.bowlTeamCode || (m.teamA === cc ? m.teamB : m.teamA);
            if (inn.runs > tr.highestTotalVal) { tr.highestTotalVal = inn.runs; tr.highestTotal = `${inn.runs}/${inn.wickets}${inn.declared ? "d" : ""}`; tr.highestTotalOpp = opp; }
            if (inn.wickets >= 10 && inn.runs < tr.lowestTotalVal) { tr.lowestTotalVal = inn.runs; tr.lowestTotal = `${inn.runs}/${inn.wickets}`; tr.lowestTotalOpp = opp; }
            const pr = inn.phaseRuns || {};
            if ((pr.pp || 0) > tr.highPowerplay) tr.highPowerplay = pr.pp;
            if ((pr.mid || 0) > tr.highMiddle) tr.highMiddle = pr.mid;
            if ((pr.death || 0) > tr.highDeath) tr.highDeath = pr.death;
            (inn.partnerships || []).forEach((ps) => {
              const wk = String(ps.w);
              if (tr.partnerships[wk] && ps.r > tr.partnerships[wk].runs) tr.partnerships[wk] = { runs: ps.r, pair: ps.p, opp };
            });
          });
          if (m.winnerCode === cc) {
            if (isHome) tr.homeWins++; else tr.awayWins++;
            const lastI = m.innings[m.innings.length - 1];
            const prevI = m.innings.length >= 2 ? m.innings[m.innings.length - 2] : null;
            if (lastI && lastI.teamCode === cc && lastI.target !== null && lastI.runs >= lastI.target) {
              if (lastI.runs > tr.highestChaseVal) { tr.highestChaseVal = lastI.runs; tr.highestChase = `${lastI.runs}/${lastI.wickets}`; tr.highestChaseOpp = lastI.bowlTeamCode; }
              const wm = 10 - lastI.wickets;
              if (wm > tr.hugeWktWinVal) { tr.hugeWktWinVal = wm; tr.hugeWktWin = `${wm} wkts vs ${lastI.bowlTeamCode}`; }
              if (wm < tr.lowestMarginWinVal) { tr.lowestMarginWinVal = wm; tr.lowestMarginWin = `${wm} wkt${wm > 1 ? "s" : ""} vs ${lastI.bowlTeamCode}`; }
              if (m.format !== "TEST") {
                const bs = Math.max(0, (lastI.maxBalls || 0) - (lastI.balls || 0));
                if (bs > tr.hugeBallsSpareVal) { tr.hugeBallsSpareVal = bs; tr.hugeBallsSpare = `${bs} balls vs ${lastI.bowlTeamCode}`; }
              }
            } else if (lastI && prevI) {
              const defT = m.format === "TEST" ? (lastI.target ? lastI.target - 1 : prevI.runs) : prevI.runs;
              if (defT > 0 && defT < tr.lowestDefendVal) { tr.lowestDefendVal = defT; tr.lowestDefend = String(defT); tr.lowestDefendOpp = lastI.teamCode; }
              const rm = Math.max(1, defT - lastI.runs);
              if (rm > tr.hugeRunWinVal) { tr.hugeRunWinVal = rm; tr.hugeRunWin = `${rm} runs vs ${lastI.teamCode}`; }
              if (rm < tr.lowestMarginWinVal) { tr.lowestMarginWinVal = rm; tr.lowestMarginWin = `${rm} run${rm > 1 ? "s" : ""} vs ${lastI.teamCode}`; }
            }
          }
        });
      }
      const pOrd = (w) => w === 1 ? "1st" : w === 2 ? "2nd" : w === 3 ? "3rd" : (w + "th");

      box.innerHTML = globalFilterHTML + `
        <div class="form-grid">
          <div class="field">
            <label>Team</label>
            <select id="trecCountrySel">
              ${state.countries.map((c) => `<option value="${c.code}" ${cc === c.code ? "selected" : ""}>${c.name} (${c.code})</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label>Format</label>
            <select id="trecFmtSel">
              <option value="TEST" ${fmt === "TEST" ? "selected" : ""}>TEST Team Records</option>
              <option value="ODI" ${fmt === "ODI" ? "selected" : ""}>ODI Team Records</option>
              <option value="T20I" ${fmt === "T20I" ? "selected" : ""}>T20I Team Records</option>
            </select>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
          ${flagOf(cObj.code)} <b style="font-size:0.95rem;">${cObj.name} — ${fmt} Team Records</b>
        </div>
        <div class="trec-grid">
          <div class="trec-box"><div class="trec-lbl">Highest Score</div><div class="trec-val">${tr.highestTotal}</div><div class="trec-sub">vs ${tr.highestTotalOpp}</div></div>
          <div class="trec-box"><div class="trec-lbl">Lowest Score</div><div class="trec-val">${tr.lowestTotal}</div><div class="trec-sub">vs ${tr.lowestTotalOpp}</div></div>
          <div class="trec-box"><div class="trec-lbl">Highest Run Chase</div><div class="trec-val">${tr.highestChase}</div><div class="trec-sub">vs ${tr.highestChaseOpp}</div></div>
          <div class="trec-box"><div class="trec-lbl">Lowest Score Defended</div><div class="trec-val">${tr.lowestDefend}</div><div class="trec-sub">vs ${tr.lowestDefendOpp}</div></div>
          <div class="trec-box"><div class="trec-lbl">Highest Powerplay</div><div class="trec-val">${tr.highPowerplay}</div><div class="trec-sub">${fmt === "TEST" ? "Session 1" : fmt === "T20I" ? "Ov 1-6" : "Ov 1-10"}</div></div>
          <div class="trec-box"><div class="trec-lbl">Highest Middle Overs</div><div class="trec-val">${tr.highMiddle}</div><div class="trec-sub">${fmt === "TEST" ? "Session 2" : fmt === "T20I" ? "Ov 7-15" : "Ov 11-40"}</div></div>
          <div class="trec-box"><div class="trec-lbl">Highest Death Overs</div><div class="trec-val">${tr.highDeath}</div><div class="trec-sub">${fmt === "TEST" ? "Session 3" : fmt === "T20I" ? "Ov 16-20" : "Ov 41-50"}</div></div>
          <div class="trec-box"><div class="trec-lbl">Most Wins (Home)</div><div class="trec-val green">${tr.homeWins}</div><div class="trec-sub">Home Venues</div></div>
          <div class="trec-box"><div class="trec-lbl">Most Wins (Away)</div><div class="trec-val blue">${tr.awayWins}</div><div class="trec-sub">Foreign Tours</div></div>
          <div class="trec-box"><div class="trec-lbl">Huge Win (By Runs)</div><div class="trec-val">${tr.hugeRunWin}</div><div class="trec-sub">Biggest Run Margin</div></div>
          <div class="trec-box"><div class="trec-lbl">Huge Win (By Wickets)</div><div class="trec-val">${tr.hugeWktWin}</div><div class="trec-sub">Biggest Wkt Margin</div></div>
          <div class="trec-box"><div class="trec-lbl">Huge Win (Balls Spare)</div><div class="trec-val">${tr.hugeBallsSpare}</div><div class="trec-sub">Fastest Chase</div></div>
          <div class="trec-box"><div class="trec-lbl">Lowest Margin Win</div><div class="trec-val">${tr.lowestMarginWin}</div><div class="trec-sub">Closest Victory</div></div>
        </div>
        <div class="section-title" style="margin-top:8px;"><span>Highest Partnership by Wicket (1st – 10th Wicket)</span></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Wicket</th><th>Runs</th><th>Partners</th><th>Opposition</th></tr></thead>
            <tbody>
              ${[1,2,3,4,5,6,7,8,9,10].map((w) => {
                const ps = (tr.partnerships && tr.partnerships[String(w)]) || { runs: 0, pair: "-", opp: "-" };
                return `<tr><td><b>${pOrd(w)} Wicket</b></td><td><b class="gold">${ps.runs}</b></td><td>${ps.pair}</td><td class="muted">${ps.opp}</td></tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      `;
      bindGlobalFilters();
      document.getElementById("trecCountrySel").onchange = (e) => { state.activeTeamRecCountry = e.target.value; renderRecordsTab(); };
      document.getElementById("trecFmtSel").onchange = (e) => { state.activeTeamRecFmt = e.target.value; renderRecordsTab(); };
      return;
    }

    // -------------------- SUB-TAB 3: HEAD-TO-HEAD (FILTERABLE!) --------------------
    if (state.activeRecSubTab === "H2H") {
      let entries = [];
      if (!isFiltered) {
        entries = Object.values(state.h2h);
      } else {
        const uCode = getUserCode();
        const hMap = {};
        ledger.forEach((m) => {
          if (!matchPassesGlobalFilters(m, compFilter, "ALL")) return;
          if (venueSplit === "HOME" && m.hostCountry !== uCode) return;
          if (venueSplit === "AWAY" && m.hostCountry === uCode) return;
          const [k1, k2] = [m.teamA, m.teamB].sort();
          const hk = `${k1}_${k2}_${m.format}`;
          if (!hMap[hk]) hMap[hk] = { team1: k1, team2: k2, format: m.format, p: 0, w1: 0, w2: 0, d: 0 };
          hMap[hk].p++;
          if (!m.winnerCode) hMap[hk].d++;
          else if (m.winnerCode === k1) hMap[hk].w1++;
          else hMap[hk].w2++;
        });
        entries = Object.values(hMap);
      }
      box.innerHTML = globalFilterHTML + `<div class="table-wrap"><table><thead><tr><th>Format</th><th>Matchup</th><th>Played</th><th>Team 1 Wins</th><th>Team 2 Wins</th><th>Draw/Tie</th></tr></thead><tbody>${entries.length ? entries.map((h) => `<tr><td><b>${h.format}</b></td><td>${flagOf(h.team1)} ${h.team1} vs ${flagOf(h.team2)} ${h.team2}</td><td>${h.p}</td><td>${h.team1}: <b>${h.w1}</b></td><td>${h.team2}: <b>${h.w2}</b></td><td>${h.d}</td></tr>`).join("") : `<tr><td colspan="6" class="muted">Is Tournament / Home-Away filter me koi Head-to-Head record nahi hai.</td></tr>`}</tbody></table></div>`;
      bindGlobalFilters();
      return;
    }

    // -------------------- SUB-TAB 4: STADIUM RECORDS (FILTERABLE!) --------------------
    if (state.activeRecSubTab === "STADIUMS") {
      const uCode = getUserCode();
      let list = [];
      if (!isFiltered) {
        list = [...state.stadiums].sort((a, b) => b.records.matches - a.records.matches).slice(0, 50);
      } else {
        const sMap = {};
        ledger.forEach((m) => {
          if (!matchPassesGlobalFilters(m, compFilter, "ALL")) return;
          if (venueSplit === "HOME" && m.hostCountry !== uCode) return;
          if (venueSplit === "AWAY" && m.hostCountry === uCode) return;
          const sid = m.stadiumId || m.stadiumName;
          if (!sMap[sid]) sMap[sid] = { name: m.stadiumName, city: m.stadiumCity, countryCode: m.hostCountry, records: { matches: 0, highestTotal: "0/0", highestTeam: "-", topScorer: "-" }, _hi: 0, _tb: 0 };
          const sr = sMap[sid];
          sr.records.matches++;
          (m.innings || []).forEach((inn) => {
            if (inn.runs > sr._hi) { sr._hi = inn.runs; sr.records.highestTotal = `${inn.runs}/${inn.wickets}`; sr.records.highestTeam = inn.teamCode; }
            (inn.batters || []).forEach((b) => { if (b.r > sr._tb) { sr._tb = b.r; sr.records.topScorer = `${b.name} (${b.r})`; } });
          });
        });
        list = Object.values(sMap).sort((a, b) => b.records.matches - a.records.matches);
      }
      box.innerHTML = globalFilterHTML + `<div class="table-wrap"><table><thead><tr><th>Stadium</th><th>City</th><th>Country</th><th>Matches</th><th>Highest Total</th><th>Top Scorer</th></tr></thead><tbody>${list.length ? list.map((s) => `<tr><td><b>${s.name}</b></td><td>${s.city}</td><td>${flagOf(s.countryCode)} ${s.countryCode}</td><td>${s.records.matches}</td><td>${s.records.highestTotal} (${s.records.highestTeam})</td><td>${s.records.topScorer}</td></tr>`).join("") : `<tr><td colspan="6" class="muted">Is filter me koi stadium records nahi hain.</td></tr>`}</tbody></table></div>`;
      bindGlobalFilters();
      return;
    }

    // -------------------- SUB-TAB 5: MATCH HISTORY (FILTERABLE!) --------------------
    const uCode = getUserCode();
    const filteredHist = (state.history || []).filter((h) => {
      if (compFilter !== "ALL") {
        if (compFilter.startsWith("SERNAME:")) {
          if (h.compName !== compFilter.slice(8)) return false;
        } else if ((h.compKey || "QUICK") !== compFilter) {
          return false;
        }
      }
      if (venueSplit !== "ALL") {
        let hc = h.hostCountry || "";
        if (!hc && h.venue) {
          const foundSt = state.stadiums.find((s) => h.venue.includes(s.name));
          if (foundSt) hc = foundSt.countryCode;
        }
        if (venueSplit === "HOME" && hc !== uCode) return false;
        if (venueSplit === "AWAY" && hc === uCode) return false;
      }
      return true;
    });
    box.innerHTML = globalFilterHTML + `<div class="table-wrap"><table><thead><tr><th>Format</th><th>Tournament</th><th>Match</th><th>Venue</th><th>Result</th></tr></thead><tbody>${filteredHist.length ? filteredHist.map((h) => `<tr><td><b>${h.format}</b></td><td class="muted">${h.compName || "International"}</td><td>${h.match}</td><td>${h.venue}</td><td>${h.result}</td></tr>`).join("") : `<tr><td colspan="5" class="muted">Is Tournament / Home-Away filter me koi match history nahi hai.</td></tr>`}</tbody></table></div>`;
    bindGlobalFilters();
  }

  // ==================== TAB 8: CLEAN SQUAD LIST (PERMANENT LOCKED BATTING ORDER + TEAM NET PRACTICE — ZERO PHOTOS) ====================
  function autoSortSquadOrder(cc, fmt) {
    const list = (state.playersByCountry[cc] || []).map(normalizePlayer);
    const xi = Engine.sortBattingOrder(list.filter((p) => p.formats[fmt] && p.xiByFormat[fmt]));
    const bench = Engine.sortBattingOrder(list.filter((p) => !p.formats[fmt] || !p.xiByFormat[fmt]));
    xi.forEach((p, i) => { p.orderByFormat[fmt] = i + 1; });
    bench.forEach((p, i) => { p.orderByFormat[fmt] = 12 + i; });
    state.playersByCountry[cc] = [...xi, ...bench];
  }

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

    if (!state.activeSquadFormat || state.activeSquadFormat === "ALL") state.activeSquadFormat = "ODI";
    if (!state.activeSquadXIView) state.activeSquadXIView = "XI";

    const fmt = state.activeSquadFormat;
    document.querySelectorAll("#squadFormatPills .pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.format === fmt);
    });
    document.querySelectorAll("#squadXITabs .squad-xi-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.xiview === state.activeSquadXIView);
    });

    const cc = state.activeSquadCountry;
    const allList = (state.playersByCountry[cc] || []).map(normalizePlayer);
    const countryName = state.countries.find((c) => c.code === cc)?.name || cc;

    const fmtList = allList.filter((p) => p.formats[fmt]);
    const sortByOrder = (arr) => [...arr].sort((a, b) => {
      const oa = (a.orderByFormat && typeof a.orderByFormat[fmt] === "number") ? a.orderByFormat[fmt] : 999;
      const ob = (b.orderByFormat && typeof b.orderByFormat[fmt] === "number") ? b.orderByFormat[fmt] : 999;
      return oa - ob || Engine.batRoleRank(a) - Engine.batRoleRank(b) || (b.batSkill - a.batSkill);
    });

    const xiList = sortByOrder(fmtList.filter((p) => p.xiByFormat[fmt]));
    const benchList = sortByOrder(fmtList.filter((p) => !p.xiByFormat[fmt]));

    document.getElementById("tabBtnPlayingXI").textContent = `Playing XI (${xiList.length}/11 · ${fmt})`;
    document.getElementById("tabBtnBench").textContent = `Out of XI / Bench (${benchList.length})`;
    const uncapCnt = (state.academyPool || []).filter((x) => !x.promotedToNational).length;
    const uncapTabBtn = document.getElementById("tabBtnUncapped");
    if (uncapTabBtn) uncapTabBtn.textContent = `Uncapped Squad (${uncapCnt})`;
    document.getElementById("squadCountText").innerHTML =
      `${HQ.Flags ? HQ.Flags.flagImgHTML(cc, 16) : ""} <b>${countryName}</b> · ${fmt} XI: <b class="green">${xiList.length}/11</b> · Bench: <b class="gold">${benchList.length}</b> · Total: <b>${allList.length}</b>`;

    const container = document.getElementById("squadSectionsContainer");
    container.innerHTML = "";

    if (state.activeSquadXIView === "NETS") {
      if (HQ.TrainingNets) {
        HQ.TrainingNets.render({ container, state, saveState, showToast, onAfterUpdate: () => updateHeader() });
      }
      return;
    }
    if (state.activeSquadXIView === "UNCAPPED") {
      if (HQ.TrainingNets) HQ.TrainingNets.stopLoop();
      if (HQ.AcademyModule && HQ.AcademyModule.renderUncappedSquad) {
        HQ.AcademyModule.renderUncappedSquad({ container, state, saveState, showToast, normalizePlayer, renderAll });
      }
      return;
    }
    if (state.activeSquadXIView === "ACADEMY") {
      if (HQ.TrainingNets) HQ.TrainingNets.stopLoop();
      if (HQ.AcademyModule) {
        HQ.AcademyModule.render({ container, state, saveState, showToast, normalizePlayer, launchDomesticLiveMatch, renderAll });
      }
      return;
    }
    if (HQ.TrainingNets) HQ.TrainingNets.stopLoop();

    const showXI = state.activeSquadXIView === "XI";
    const viewList = showXI ? xiList : benchList;

    if (!viewList.length) {
      const gW = state.activeGender === "WOMEN"; container.innerHTML = `<div class="card" style="text-align:center;padding:20px;"><b class="gold">${gW && cc === "ABR" ? "ABRISTAN Women Squad Khali Hai — Apna Girls Squad Banayein!" : (showXI ? "Playing XI khali hai." : "Bench khali hai.")}</b><div class="muted" style="margin:6px 0 12px;">${gW && cc === "ABR" ? "Niche button dabakar apni girls team ke players add karein (saare features same rahenge!)." : "Bench se players add karein ya naya player banayein."}</div><button class="btn btn-gold btn-sm" id="btnEmptyCreatePlayer" type="button">+ Create New ${gW ? "Women " : ""}Player</button></div>`; const ecBtn = document.getElementById("btnEmptyCreatePlayer"); if (ecBtn) ecBtn.onclick = () => openCreatePlayerModal(cc, fmt);
      return;
    }

    const rowsHtml = viewList.map((p, idx) => {
      const isCap = p.captainByFormat[fmt], isVC = p.vcByFormat[fmt];
      const tag = isCap ? ' <span class="gold">[C]</span>' : isVC ? ' <span class="blue">[VC]</span>' : "";
      const isBwl = Engine.isGenuineBowler(p);
      const confV = typeof p.confidence === "number" ? p.confidence : 70;
      const formV = typeof p.formScore === "number" ? p.formScore : 60;
      return `<tr>
        <td><span class="sq-ord-badge ${showXI ? "" : "bench"}">${showXI ? (idx + 1) : (idx + 12)}</span></td>
        <td class="sq-open-profile" data-pid="${p.id}" style="cursor:pointer;">
          <b>${p.fullName}</b>${tag} <span class="muted" style="font-size:0.68rem;">#${p.jerseyNumber || "-"}</span>
          <div class="muted" style="font-size:0.66rem;">${p.role} · ${p.battingHand || "RHB"} · ${isBwl ? p.bowlingStyle : "Non-Bowler"}</div>
        </td>
        <td><b class="gold">${p.batSkill}</b> / ${isBwl ? (`<b class="green">${p.bowlSkill}</b>`) : '<span class="muted">NB</span>'}</td>
        <td>
          <span class="form-badge ${(p.form || "NORMAL").replace(" ", "_")}">${p.form || "NORMAL"}</span>
          <div class="muted" style="font-size:0.63rem;">Conf ${confV}% · Form ${formV}% · <span class="gold">Strk ${p.goodBatStreak || 0}/3${isBwl ? ("·" + (p.goodBowlStreak || 0) + "/3") : ""}</span></div>
        </td>
        <td>
          <div class="sq-act-grp">
            ${showXI ? `<button class="lc-mini-btn sq-up" data-idx="${idx}" type="button" ${idx === 0 ? "disabled" : ""} title="Move Up">▲</button><button class="lc-mini-btn sq-dn" data-idx="${idx}" type="button" ${idx === viewList.length - 1 ? "disabled" : ""} title="Move Down">▼</button>` : ""}
            <button class="lc-mini-btn ${showXI ? "danger" : "on"} sq-swap" data-pid="${p.id}" type="button">${showXI ? "Bench" : "+ XI"}</button>
            <button class="lc-mini-btn sq-edit" data-pid="${p.id}" type="button">Edit</button>
          </div>
        </td>
      </tr>`;
    }).join("");

    container.innerHTML = `<div class="card" style="padding:10px;">
      <div class="table-wrap">
        <table class="sq-list-table">
          <thead><tr><th>#</th><th>Player &amp; Role</th><th>BAT/BWL</th><th>Conf &amp; Form</th><th>Order / Action</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    </div>`;

    // Wire ▲ / ▼ permanent batting order buttons!
    container.querySelectorAll(".sq-up").forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.idx);
        if (i <= 0) return;
        const arr = [...xiList];
        const tmp = arr[i - 1]; arr[i - 1] = arr[i]; arr[i] = tmp;
        arr.forEach((pl, k) => { pl.orderByFormat[fmt] = k + 1; });
        saveState(true); renderPlayersTab();
        showToast("Batting order locked!");
      };
    });
    container.querySelectorAll(".sq-dn").forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.idx);
        if (i >= xiList.length - 1) return;
        const arr = [...xiList];
        const tmp = arr[i + 1]; arr[i + 1] = arr[i]; arr[i] = tmp;
        arr.forEach((pl, k) => { pl.orderByFormat[fmt] = k + 1; });
        saveState(true); renderPlayersTab();
        showToast("Batting order locked!");
      };
    });
    container.querySelectorAll(".sq-swap").forEach((b) => {
      b.onclick = () => {
        const pl = allList.find((x) => x.id === b.dataset.pid);
        if (!pl) return;
        if (showXI) {
          pl.xiByFormat[fmt] = false;
          pl.inXI = pl.xiByFormat.ODI || pl.xiByFormat.TEST || pl.xiByFormat.T20I;
          pl.orderByFormat[fmt] = 20;
          // Re-index remaining XI cleanly
          xiList.filter((x) => x.id !== pl.id).forEach((x, k) => { x.orderByFormat[fmt] = k + 1; });
          saveState(true); renderPlayersTab();
          showToast(`${pl.fullName} -> Bench`);
        } else {
          if (xiList.length >= 11) return showToast(`${fmt} Playing XI full (11/11)! Pehle 1 player ko Bench bhejein.`);
          pl.xiByFormat[fmt] = true;
          pl.inXI = true;
          pl.orderByFormat[fmt] = xiList.length + 1;
          saveState(true); renderPlayersTab();
          showToast(`${pl.fullName} -> Playing XI (#${xiList.length + 1})`);
        }
      };
    });
    container.querySelectorAll(".sq-open-profile, .sq-edit").forEach((el) => {
      el.onclick = () => openPlayerModal(cc, el.dataset.pid, fmt);
    });
  }

  // ==================== CLEAN PLAYER PROFILE MODAL (NO PHOTO UPLOADS!) ====================
  function syncDraftFlagsFromUI() {
    if (!modalDraftFlags) return;
    modalDraftFlags.xiByFormat[modalActiveFormat] = document.getElementById("pInXI").checked;
    modalDraftFlags.captainByFormat[modalActiveFormat] = document.getElementById("pIsCaptain").checked;
    modalDraftFlags.vcByFormat[modalActiveFormat] = document.getElementById("pIsVC").checked;
  }

  function applyDraftFlagsToUI() {
    if (!modalDraftFlags) return;
    document.querySelectorAll("#modalFormatPills .pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.format === modalActiveFormat);
    });
    document.getElementById("modalRoleFmtLabel").textContent = modalActiveFormat;
    document.getElementById("pInXI").checked = !!modalDraftFlags.xiByFormat[modalActiveFormat];
    document.getElementById("pIsCaptain").checked = !!modalDraftFlags.captainByFormat[modalActiveFormat];
    document.getElementById("pIsVC").checked = !!modalDraftFlags.vcByFormat[modalActiveFormat];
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
    document.getElementById("shotMapSvgBox").innerHTML = buildBattingShotMapSVG(hand, modalDraftShotSkills);

    const listEl = document.getElementById("shotSkillsList");
    listEl.innerHTML = map.shots.map((s) => {
      const val = modalDraftShotSkills[String(s.num)] || 70;
      return `<div class="skill-slider-row"><label>#${s.num} ${s.name}</label><input type="range" min="20" max="98" value="${val}" data-shot="${s.num}" /><span class="val-pill">${val}</span></div>`;
    }).join("");
    listEl.querySelectorAll("input[type='range']").forEach((inp) => {
      inp.oninput = (e) => {
        const k = e.target.dataset.shot, v = Number(e.target.value);
        modalDraftShotSkills[k] = v;
        e.target.nextElementSibling.textContent = v;
        document.getElementById("shotMapSvgBox").innerHTML = buildBattingShotMapSVG(hand, modalDraftShotSkills);
      };
    });
  }

  function renderModalBowlMap() {
    const styleName = document.getElementById("pBowlingStyle").value || "None (Non-Bowler)";
    document.getElementById("bowlMapStyleSelect").value = styleName;
    const grp = HQ.getBowlingGroup(styleName);
    const cat = HQ.BOWLING_VARIATION_CATALOG[grp];
    document.getElementById("bowlMapHeading").textContent = `${styleName} — Skill Map`;
    document.getElementById("bowlMapSubtitle").textContent = cat ? cat.subtitle : "Non-bowler — Bowling locked in matches & nets";
    document.getElementById("bowlMapSvgBox").innerHTML = buildBowlingSkillMapSVG(styleName, modalDraftBowlVars);

    const listEl = document.getElementById("bowlSkillsList");
    if (!cat) {
      listEl.innerHTML = `<div class="muted" style="padding:10px;line-height:1.5;"><b>Non-Bowler:</b> Yeh player match me bowling nahi kar sakta. Agar bowler banana ho toh upar dropdown se bowling style choose karein.</div>`;
      return;
    }
    listEl.innerHTML = cat.variations.map((v) => {
      const val = modalDraftBowlVars[String(v.num)] || 70;
      return `<div class="skill-slider-row"><label>#${v.num} ${v.name}</label><input type="range" min="20" max="98" value="${val}" data-bvar="${v.num}" /><span class="val-pill">${val}</span></div>`;
    }).join("");
    listEl.querySelectorAll("input[type='range']").forEach((inp) => {
      inp.oninput = (e) => {
        const k = e.target.dataset.bvar, v = Number(e.target.value);
        modalDraftBowlVars[k] = v;
        e.target.nextElementSibling.textContent = v;
        document.getElementById("bowlMapSvgBox").innerHTML = buildBowlingSkillMapSVG(styleName, modalDraftBowlVars);
      };
    });
  }

  function openCreatePlayerModal(countryCode, preferredFormat) {
    modalMode = "CREATE";
    editingPlayerRef = { countryCode, id: null };
    modalActiveFormat = (preferredFormat && preferredFormat !== "ALL") ? preferredFormat : (state.activeSquadFormat || "ODI");
    const existing = (state.playersByCountry[countryCode] || []).map(normalizePlayer);
    const nextNum = Math.min(99, existing.length + 1);

    document.getElementById("pFmtTEST").checked = true;
    document.getElementById("pFmtODI").checked  = true;
    document.getElementById("pFmtT20I").checked = true;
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
    document.getElementById("pBowlingStyle").value = "None (Non-Bowler)";
    document.getElementById("pBatSkill").value = 80;
    document.getElementById("pBowlSkill").value = 25;
    modalDraftShotSkills = makeDefaultShots(80);
    modalDraftBowlVars = {};
    setModalSubtab("pane-profile");
    document.getElementById("pCareerSummary").innerHTML = `<span class="gold">Lightweight Profile · Zero photo upload required.</span>`;
    document.getElementById("btnSavePlayer").textContent = "Create Player";
    document.getElementById("btnDeletePlayer").style.display = "none";
    applyDraftFlagsToUI();
    document.getElementById("playerModal").classList.add("open");
  }

  function openPlayerModal(countryCode, id, preferredFormat) {
    modalMode = "EDIT";
    editingPlayerRef = { countryCode, id };
    const p = (state.playersByCountry[countryCode] || []).map(normalizePlayer).find((x) => x.id === id);
    if (!p) return;

    modalActiveFormat = (preferredFormat && preferredFormat !== "ALL") ? preferredFormat : "ODI";
    modalDraftFlags = { xiByFormat: { ...p.xiByFormat }, captainByFormat: { ...p.captainByFormat }, vcByFormat: { ...p.vcByFormat } };

    document.getElementById("modalTitle").textContent = `${p.fullName} (${countryCode})`;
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
      <b>TEST:</b> ${p.career.TEST.runs}R / ${p.career.TEST.wickets}W / ${p.career.TEST.catches}Ct ·
      <b>ODI:</b> ${p.career.ODI.runs}R / ${p.career.ODI.wickets}W / ${p.career.ODI.catches}Ct ·
      <b>T20I:</b> ${p.career.T20I.runs}R / ${p.career.T20I.wickets}W / ${p.career.T20I.catches}Ct
    `;
    applyDraftFlagsToUI();
    document.getElementById("playerModal").classList.add("open");
  }

  // ==================== TAB 9: ONLY 7 LIGHTWEIGHT UPLOADS (1 FLAG, 1 BAT, 1 BALL, 1 HELMET + 3 JERSEYS) ====================
  async function renderKitsTab() {
    const gGrid = document.getElementById("globalAssetsGrid");
    gGrid.innerHTML = "";
    for (const slot of HQ.GLOBAL_SLOTS) {
      const key = DB.globalKey(slot.key);
      const img = await DB.get(key);
      const inId = `glob_${slot.key}`;
      const card = document.createElement("div");
      card.className = "asset-card";
      card.innerHTML = `
        <div class="asset-label"><span>${slot.label}</span><span class="${img ? "green" : "gold"}" style="font-size:0.65rem;">${img ? "Saved" : "1 Slot"}</span></div>
        <div class="asset-preview">${img ? `<img src="${img}" alt="${slot.label}" />` : (slot.key === "flag" && HQ.Flags ? `<img src="${HQ.Flags.getFlagUrl("ABR")}" alt="Default Flag" style="opacity:0.85;" />` : `<div class="placeholder">Upload ${slot.label}</div>`)}</div>
        <div class="asset-actions">
          <label class="file-label" for="${inId}">${img ? "Change" : "Upload"}</label>
          <input type="file" id="${inId}" accept="image/*" />
          ${img ? `<button class="btn btn-danger btn-sm" data-del="${key}" type="button">X</button>` : ""}
        </div>
      `;
      card.querySelector(`#${inId}`).onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        await DB.save(key, await DB.readFile(f));
        showToast(`${slot.label} saved!`);
        renderKitsTab(); updateHeader(true);
      };
      const del = card.querySelector("[data-del]");
      if (del) del.onclick = async () => { await DB.remove(key); renderKitsTab(); updateHeader(true); };
      gGrid.appendChild(card);
    }

    const fGrid = document.getElementById("formatAssetsGrid");
    fGrid.innerHTML = "";
    for (const slot of (HQ.JERSEY_SLOTS || [])) {
      const key = DB.jerseyKey(slot.format);
      const img = await DB.get(key);
      const inId = `jrs_${slot.format}`;
      const card = document.createElement("div");
      card.className = "asset-card";
      card.innerHTML = `
        <div class="asset-label"><span>${slot.label}</span><span class="gold" style="font-size:0.65rem;">${slot.format}</span></div>
        <div class="asset-preview">${img ? `<img src="${img}" alt="${slot.label}" />` : `<div class="placeholder">Upload ${slot.label}</div>`}</div>
        <div class="asset-actions">
          <label class="file-label" for="${inId}">${img ? "Change" : "Upload"}</label>
          <input type="file" id="${inId}" accept="image/*" />
          ${img ? `<button class="btn btn-danger btn-sm" data-del="${key}" type="button">X</button>` : ""}
        </div>
      `;
      card.querySelector(`#${inId}`).onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        await DB.save(key, await DB.readFile(f));
        showToast(`${slot.label} saved!`);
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
    btn.onclick = () => switchTab(btn.dataset.tab);
  });

  document.getElementById("matchFormat").onchange = renderMatchCentreTab;
  document.getElementById("matchHostCountry").onchange = renderMatchCentreTab;
  document.querySelectorAll("#tournamentHubPills .pill").forEach((b) => {
    b.onclick = () => { state.activeTournamentTab = b.dataset.cup; saveState(); renderWorldCupTab(); };
  });
  document.getElementById("btnAutoSortOrder").onclick = () => {
    const cc = state.activeSquadCountry;
    const fmt = state.activeSquadFormat || "ODI";
    autoSortSquadOrder(cc, fmt);
    saveState(true);
    renderPlayersTab();
    showToast(`${fmt} Playing XI batting order (Batters -> WK -> AR -> Bowlers) locked!`);
  };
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
      const cnt = HQ.TournamentsSeries.simOtherMatchesOnly(list, wc.format, venues, state, getPlayingXI, recordInternationalResult, { compKey: "ODIWC", compName: "ICC ODI World Cup" });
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

  document.querySelectorAll("#scheduleFilterPills .pill").forEach((b) => {
    b.onclick = () => { state.activeScheduleFilter = b.dataset.sf; renderScheduleTab(); };
  });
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
          // lightweight mode: no per-player photos to remove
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
          // lightweight mode: no per-player photos to remove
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
    const modal = document.getElementById("renameVenueModal");
    const mode = modal.dataset.mode || "STADIUM";
    const tid = modal.dataset.targetId || renamingStadiumId;
    const n = document.getElementById("renameVenueNameInput").value.trim();
    const c = document.getElementById("renameVenueCityInput").value.trim();
    if (mode === "ACL_COACH_RENAME" && HQ.ACLModule && HQ.ACLModule.renameAclTeamStaff) {
      const parts = String(tid || "").split("|");
      if (parts.length === 2 && HQ.ACLModule.renameAclTeamStaff(state.acl, parts[0], parts[1], n)) {
        saveState(true);
        renderACLTab();
        showToast("ACL Staff renamed to " + n + "!");
      }
    } else if (mode === "COACH_RENAME" && HQ.ContractsModule && HQ.ContractsModule.renameCoach) {
      if (HQ.ContractsModule.renameCoach(state, tid, n)) {
        saveState(true);
        renderAll();
        showToast("Coach renamed to " + n + "!");
      }
    } else if (mode === "ACADEMY_PLAYER" && HQ.AcademyModule && HQ.AcademyModule.renameAcademyPlayer) {
      if (HQ.AcademyModule.renameAcademyPlayer(state, tid, n, c)) {
        saveState(true);
        renderAll();
        showToast("Uncapped / Academy Player renamed to " + n + "!");
      }
    } else if (mode === "ACL_TEAM" && HQ.ACLModule) {
      if (HQ.ACLModule.syncTeamRename(state.acl, tid, n)) {
        const tm = state.acl.teams.find((x) => x.id === tid);
        if (tm && c) tm.city = c;
        saveState(true);
        renderACLTab();
        showToast("ACL Team renamed!");
      }
    } else {
      const st = state.stadiums.find((s) => s.id === tid);
      if (st) {
        if (n) st.name = n;
        if (c) st.city = c;
        saveState(true);
        renderAll();
        showToast("Stadium & City renamed!");
      }
    }
    renamingStadiumId = null;
    modal.classList.remove("open");
  };

  document.querySelectorAll("#modalSubtabs .modal-subtab-btn").forEach((b) => {
    b.onclick = () => setModalSubtab(b.dataset.pane);
  });
  document.getElementById("btnHandRHB").onclick = () => { document.getElementById("pBattingHand").value = "RHB"; renderModalShotMap(); };
  document.getElementById("btnHandLHB").onclick = () => { document.getElementById("pBattingHand").value = "LHB"; renderModalShotMap(); };
  document.getElementById("pBattingHand").onchange = () => { if (document.getElementById("pane-shotmap").classList.contains("active")) renderModalShotMap(); };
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

  document.querySelectorAll("#modalFormatPills .pill").forEach((b) => {
    b.onclick = () => {
      syncDraftFlagsFromUI();
      modalActiveFormat = b.dataset.format;
      applyDraftFlagsToUI();
    };
  });

  document.getElementById("btnCloseModal").onclick = () => {
    modalDraftFlags = null;
    document.getElementById("playerModal").classList.remove("open");
  };

  document.getElementById("btnSavePlayer").onclick = () => {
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
    if (!formats.TEST && !formats.ODI && !formats.T20I) return showToast("Kam se kam ek format select karein!");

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
    const bowlSkill = Math.min(99, Math.max(20, Number(document.getElementById("pBowlSkill").value) || 25));
    const grpCheck = HQ.getBowlingGroup(bowlingStyle);
    const savedShotSkills = { ...modalDraftShotSkills };
    const savedBowlVars = grpCheck === "NONE" ? {} : { ...modalDraftBowlVars };

    const xiByFormat = { TEST: formats.TEST && !!modalDraftFlags.xiByFormat.TEST, ODI: formats.ODI && !!modalDraftFlags.xiByFormat.ODI, T20I: formats.T20I && !!modalDraftFlags.xiByFormat.T20I };
    const captainByFormat = { TEST: formats.TEST && !!modalDraftFlags.captainByFormat.TEST, ODI: formats.ODI && !!modalDraftFlags.captainByFormat.ODI, T20I: formats.T20I && !!modalDraftFlags.captainByFormat.T20I };
    const vcByFormat = { TEST: formats.TEST && !!modalDraftFlags.vcByFormat.TEST, ODI: formats.ODI && !!modalDraftFlags.vcByFormat.ODI, T20I: formats.T20I && !!modalDraftFlags.vcByFormat.T20I };

    ["TEST", "ODI", "T20I"].forEach((f) => {
      if (captainByFormat[f]) list.forEach((x) => { x.captainByFormat[f] = false; });
      if (vcByFormat[f]) list.forEach((x) => { x.vcByFormat[f] = false; });
    });

    if (modalMode === "CREATE") {
      const nid = cc + "_" + String(Date.now()).slice(-6);
      list.push(normalizePlayer({
        id: nid, countryCode: cc, fullName, age, jerseyName, jerseyNumber, role, city, region,
        battingHand, bowlingStyle, batSkill, bowlSkill,
        shotSkills: savedShotSkills, bowlVariations: savedBowlVars,
        formats, xiByFormat, captainByFormat, vcByFormat,
        orderByFormat: { TEST: list.length + 1, ODI: list.length + 1, T20I: list.length + 1 },
        inXI: xiByFormat.ODI || xiByFormat.TEST || xiByFormat.T20I,
        isCaptain: captainByFormat.ODI || captainByFormat.TEST || captainByFormat.T20I,
        isVC: vcByFormat.ODI || vcByFormat.TEST || vcByFormat.T20I
      }));
      saveState(true);
      document.getElementById("playerModal").classList.remove("open");
      renderAll();
      showToast(`${fullName} squad me add ho gaya!`);
    } else {
      const idx = list.findIndex((x) => x.id === editingPlayerRef.id);
      if (idx === -1) return;
      list[idx] = normalizePlayer({
        ...list[idx], fullName, age, jerseyName, jerseyNumber, role, city, region,
        battingHand, bowlingStyle, batSkill, bowlSkill,
        shotSkills: savedShotSkills, bowlVariations: savedBowlVars,
        formats, xiByFormat, captainByFormat, vcByFormat,
        inXI: xiByFormat.ODI || xiByFormat.TEST || xiByFormat.T20I,
        isCaptain: captainByFormat.ODI || captainByFormat.TEST || captainByFormat.T20I,
        isVC: vcByFormat.ODI || vcByFormat.TEST || vcByFormat.T20I
      });
      saveState(true);
      document.getElementById("playerModal").classList.remove("open");
      renderAll();
      showToast("Player profile updated!");
    }
  };

  document.getElementById("btnDeletePlayer").onclick = () => {
    if (!editingPlayerRef || modalMode === "CREATE") return;
    const targetId = editingPlayerRef.id, cc = editingPlayerRef.countryCode;
    state.playersByCountry[cc] = (state.playersByCountry[cc] || []).filter((x) => x.id !== targetId);
    saveState(true);
    document.getElementById("playerModal").classList.remove("open");
    renderAll();
    showToast("Player deleted!");
  };

  document.getElementById("btnExportBackup").onclick = async () => {
    const assets = DB.getAllLightAssets ? await DB.getAllLightAssets() : await DB.getAll();
    const blob = new Blob([JSON.stringify({ version: "1.01.23", state, assets })], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "abristan_cricket_hq_v1.01.23_backup.json"; a.click();
    showToast("Lightweight v1.01.23 backup downloaded!");
  };
  document.getElementById("importBackupInput").onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    const data = JSON.parse(await f.text());
    if (data.state) { state = applyRosterSync(normalizeStatePlayers({ ...getDefaultState(), ...data.state }), false); storageHydrated = true; saveState(true); }
    if (data.assets) { for (const [k, v] of Object.entries(data.assets)) await DB.save(k, v); }
    updateHeader(true); renderAll(); showToast("Backup restored!");
  };


  function openHistoryDetailModal(matchObj) {
    const modal = document.getElementById("historyDetailModal");
    const titleEl = document.getElementById("histModalTitle");
    const tabsEl = document.getElementById("histModalTabs");
    const bodyEl = document.getElementById("histModalBody");
    if (!modal || !matchObj) return;
    titleEl.textContent = `${matchObj.teamA.code} vs ${matchObj.teamB.code} (${matchObj.format}) · ${matchObj.date}`;
    let activeKey = "SUMMARY";
    const ordLbl = (i) => i === 0 ? "1st Inn" : i === 1 ? "2nd Inn" : i === 2 ? "3rd Inn" : "4th Inn";

    function paint() {
      const innBtns = (matchObj.innings || []).map((inn, idx) =>
        `<button class="pill ${activeKey === ("INN_" + idx) ? "active" : ""}" data-hk="INN_${idx}" type="button">${ordLbl(idx)} (${inn.teamCode})</button>`
      ).join("");
      tabsEl.innerHTML = `<button class="pill ${activeKey === "SUMMARY" ? "active" : ""}" data-hk="SUMMARY" type="button">Summary &amp; POTM</button>` + innBtns;
      tabsEl.querySelectorAll(".pill").forEach((b) => {
        b.onclick = () => { activeKey = b.dataset.hk; paint(); };
      });
      const bc = HQ.BroadcastUI;
      if (activeKey === "SUMMARY" && bc) {
        bodyEl.innerHTML = bc.buildMatchSummaryHTML(matchObj);
      } else if (bc) {
        const idx = Number(activeKey.split("_")[1]) || 0;
        const inn = matchObj.innings[idx];
        if (inn) {
          bodyEl.innerHTML = `<div class="inn-bold-banner"><div><b style="color:#fff;">${inn.team.toUpperCase()}</b></div><div class="inn-bold-score">${inn.runs}/${inn.wickets}${inn.declared ? "d" : ""} <span style="font-size:0.75rem;color:#cbd5e1;">(${inn.oversText} ov)</span></div></div>`
            + bc.buildBattingScorecardHTML(inn, matchObj, idx + 1)
            + bc.buildBowlingScorecardHTML(inn, matchObj, idx + 1);
        }
      }
    }
    paint();
    document.getElementById("btnCloseHistModal").onclick = () => modal.classList.remove("open");
    modal.classList.add("open");
  }

  function renderDedicatedHistoryTab() {
    const listEl = document.getElementById("dedicatedHistoryList");
    const badgeEl = document.getElementById("historyCountBadge");
    if (!listEl) return;
    const saved = Array.isArray(state.savedMatchHistory) ? state.savedMatchHistory : [];
    if (badgeEl) badgeEl.textContent = `${saved.length} Saved Matches`;
    if (!saved.length) {
      listEl.innerHTML = `<div class="muted" style="text-align:center;padding:16px;">Abhi koi completed match archive nahi hua hai. Jaise hi aap koi match complete karenge, uski Summary, Scorecard aur POTM yahan permanently save ho jayegi!</div>`;
      return;
    }
    listEl.innerHTML = saved.map((m, idx) => `
      <div class="hist-card" data-hidx="${idx}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <span><span class="fmt-pill-tag ${m.format}">${m.format}</span> <b>${m.teamA.name} vs ${m.teamB.name}</b></span>
          <span class="muted" style="font-size:0.68rem;">${m.date} · ${m.matchLabel}</span>
        </div>
        <div class="green" style="font-size:0.78rem;font-weight:800;margin-top:4px;">${m.summary}</div>
        <div class="muted" style="font-size:0.7rem;margin-top:3px;">Venue: ${m.stadium ? (m.stadium.name + ", " + m.stadium.city) : "-"} · POTM: <b class="gold">${m.motm}</b></div>
      </div>
    `).join("");
    listEl.querySelectorAll(".hist-card").forEach((c) => {
      c.onclick = () => openHistoryDetailModal(saved[Number(c.dataset.hidx)]);
    });
  }

  function renderMilestonesTab() {
    if (HQ.Milestones) {
      HQ.Milestones.render({
        container: document.getElementById("milestonesContainer"),
        state,
        getUserCode
      });
    }
  }

  async function executeCareerReset({ factoryMode, resetSkillsToDefault, keepCustomData }) {
    if (HQ.LiveMatchUI) HQ.LiveMatchUI.closeArena();
    const curG = state.activeGender === "WOMEN" ? "WOMEN" : "MEN";

    if (factoryMode) {
      // Wipe Men + Women universes & safety backups completely (7 uploaded kits/flag remain safe in IndexedDB!)
      try {
        localStorage.removeItem(STATE_KEY);
        localStorage.removeItem(SAFETY_BAK_KEY);
        localStorage.removeItem(LIVE_RESUME_KEY);
        localStorage.removeItem(UNIV_KEY_PREFIX + "MEN");
        localStorage.removeItem(UNIV_KEY_PREFIX + "WOMEN");
      } catch {}
      if (DB && typeof DB.remove === "function") {
        try {
          await DB.remove("app_state_master");
          await DB.remove("app_state_safety_bak");
          await DB.remove("live_match_resume");
          await DB.remove("universe_MEN");
          await DB.remove("universe_WOMEN");
        } catch {}
      }
      state = normalizeStatePlayers(getDefaultState());
      if (HQ.TournamentsSeries) HQ.TournamentsSeries.ensureV14State(state);
      if (HQ.ACLModule) HQ.ACLModule.ensureSixTeamACL(state);
    } else {
      // Reset current universe (MEN or WOMEN) cleanly from 0!
      const freshBase = curG === "WOMEN" ? createFreshWomensUniverse() : getDefaultState();
      const oldStadiumsById = {};
      (state.stadiums || []).forEach((s) => { oldStadiumsById[s.id] = s; });

      // Preserve custom renamed stadium/city names if requested, while zeroing all stadium match records!
      if (keepCustomData && Array.isArray(freshBase.stadiums)) {
        freshBase.stadiums.forEach((s) => {
          const prev = oldStadiumsById[s.id];
          if (prev) { s.name = prev.name; s.city = prev.city; }
          s.records = { matches: 0, highestTotal: "0/0", highestTeam: "-", topScorer: "-" };
        });
      }

      // Preserve user's custom ABRISTAN players & locked batting order if requested, while resetting career stats & streaks to 0!
      if (keepCustomData && state.playersByCountry && Array.isArray(state.playersByCountry["ABR"])) {
        const defAbrMap = {};
        (HQ.DEFAULT_PLAYERS_BY_COUNTRY["ABR"] || []).forEach((dp) => {
          defAbrMap[dp.id] = dp;
          if (dp.fullName) defAbrMap[dp.fullName.trim().toLowerCase()] = dp;
        });

        freshBase.playersByCountry["ABR"] = state.playersByCountry["ABR"].map((oldP) => {
          const copy = clone(oldP);
          copy.career = null;
          copy.confidence = 70;
          copy.formScore = 60;
          copy.form = "NORMAL";
          copy.fatigue = 0;
          copy.trainingSessions = 0;
          copy.goodBatStreak = 0;
          copy.goodBowlStreak = 0;
          copy.skillUpsEarned = 0;
          if (resetSkillsToDefault && curG === "MEN") {
            const defP = defAbrMap[copy.id] || defAbrMap[(copy.fullName || "").trim().toLowerCase()];
            if (defP) {
              copy.batSkill = defP.batSkill;
              copy.bowlSkill = defP.bowlSkill;
              copy.shotSkills = clone(defP.shotSkills || makeDefaultShots(defP.batSkill));
              copy.bowlVariations = clone(defP.bowlVariations || makeDefaultBowlVars(copy.bowlingStyle, defP.bowlSkill));
            }
          }
          return normalizePlayer(copy);
        });
      }

      // Wipe saved keys & safety backups for this universe so reload NEVER brings old career back!
      try {
        localStorage.removeItem(STATE_KEY);
        localStorage.removeItem(SAFETY_BAK_KEY);
        localStorage.removeItem(LIVE_RESUME_KEY);
        localStorage.removeItem(UNIV_KEY_PREFIX + curG);
      } catch {}
      if (DB && typeof DB.remove === "function") {
        try {
          await DB.remove("app_state_master");
          await DB.remove("app_state_safety_bak");
          await DB.remove("live_match_resume");
          await DB.remove("universe_" + curG);
        } catch {}
      }

      if (curG === "WOMEN") {
        const nextSt = normalizeStatePlayers(getDefaultState());
        UNIVERSE_FIELDS.forEach((k) => { if (freshBase[k] !== undefined) nextSt[k] = clone(freshBase[k]); });
        nextSt.activeGender = "WOMEN";
        state = nextSt;
      } else {
        state = normalizeStatePlayers(freshBase);
      }
      if (HQ.TournamentsSeries) HQ.TournamentsSeries.ensureV14State(state);
      if (HQ.ACLModule) HQ.ACLModule.ensureSixTeamACL(state);
    }

    ["matchOpponent", "squadCountrySelect", "venueCountrySelect", "wcHostSelect", "wcExcludeSelect", "hqCountryControlSelect"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = "";
    });
    storageHydrated = true;
    flushSaveStateNow();
    renderAll();
    showToast(factoryMode ? "Full Factory Reset Done! Sab kuch bilkul fresh hai." : "Career Reset Complete! Naya career 0 se shuru karein!");
  }

  document.getElementById("btnSwitchMens").onclick = () => switchGenderUniverse("MEN");
  document.getElementById("btnSwitchWomens").onclick = () => switchGenderUniverse("WOMEN");
  document.getElementById("hqCountryControlSelect").onchange = (e) => switchControlledCountry(e.target.value);
  document.getElementById("btnSwitchQuickAbr").onclick = () => switchControlledCountry("ABR");

  document.getElementById("btnOpenCareerReset").onclick = () => {
    const gTxt = state.activeGender === "WOMEN" ? "Women's Cricket" : "Men's Cricket";
    const descEl = document.getElementById("careerResetDesc");
    if (descEl) descEl.textContent = "Aapka " + gTxt + " career (saare matches, career stats, rankings, trophies, series, tournaments aur fund) 0 se bilkul naya shuru ho jayega.";
    document.getElementById("careerResetModal").classList.add("open");
  };
  document.getElementById("btnCareerResetCancel").onclick = () => {
    document.getElementById("careerResetModal").classList.remove("open");
  };
  document.getElementById("btnConfirmCareerReset").onclick = async () => {
    const resetSkills = document.getElementById("chkResetSkillsDefault").checked;
    const keepCustom = document.getElementById("chkKeepCustomData").checked;
    document.getElementById("careerResetModal").classList.remove("open");
    await executeCareerReset({ factoryMode: false, resetSkillsToDefault: resetSkills, keepCustomData: keepCustom });
  };
  document.getElementById("btnConfirmFactoryReset").onclick = () => {
    document.getElementById("careerResetModal").classList.remove("open");
    openConfirmDialog(
      "Full Factory Reset (Men + Women)?",
      "Isse Men's aur Women's dono universes ke saare career stats, custom edits, series aur trophies wipe hokar game bilkul factory fresh ho jayega. (Uploaded 7 kits/flag safe rahenge).",
      "Yes, Full Reset",
      "btn-danger",
      async () => {
        await executeCareerReset({ factoryMode: true, resetSkillsToDefault: true, keepCustomData: false });
      }
    );
  };

  function safeRun(fn) {
    try { fn(); } catch (e) { console.error(e); }
  }

  function renderAll() {
    if (HQ.TournamentsSeries) HQ.TournamentsSeries.ensureV14State(state);
    safeRun(updateHeader);
    ["tab-hq","tab-match","tab-schedule","tab-series","tab-worldcup","tab-acl","tab-rankings","tab-records","tab-milestones","tab-players","tab-kits","tab-stadiums","tab-history"].forEach((id) => dirtyTabs.add(id));
    renderSingleTab(activeTabId || "tab-hq");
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
      state = applyRosterSync(normalizeStatePlayers({ ...getDefaultState(), ...res.state }), false);
      storageHydrated = true;
      saveState(true);
      renderAll();
      statusEl.textContent = "Restored from GitHub Cloud (" + res.savedAt + ", " + res.assetsCount + " media files)";
      showToast("Cloud Data & Photos Restored!");
    } else {
      statusEl.textContent = res.error || "Restore failed";
      showToast(res.error || "Restore failed");
    }
  };

  // ==================== LIFECYCLE AUTO-SAVE & SMART BACK BUTTON LOCK ====================
  window.addEventListener("pagehide", () => { saveState(true); });
  window.addEventListener("beforeunload", () => { saveState(true); });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") saveState(true);
  });

  // Seed history state so phone Back button closes open modals/arena instead of losing place
  try { window.history.replaceState({ abristanRoot: true }, ""); } catch {}
  try { window.history.pushState({ abristanGuard: true }, ""); } catch {}

  let lastBackHintTs = 0;
  window.addEventListener("popstate", () => {
    saveState(true);
    // 1. Check Full-Screen Landscape Match Arena first
    if (HQ.LiveMatchUI && HQ.LiveMatchUI.isArenaOpen && HQ.LiveMatchUI.isArenaOpen()) {
      const action = HQ.LiveMatchUI.handleBackPress();
      try { window.history.pushState({ abristanGuard: true }, ""); } catch {}
      if (action === "rerender" || action === "closed") renderLiveMatch();
      return;
    }
    // 2. Check any open in-app modal
    const openModalIds = ["aclPlayerActionModal", "historyDetailModal", "careerResetModal", "cloudSyncModal", "playerModal", "confirmModal", "renameVenueModal"];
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
  (async () => {
    // 1. Hydrate from IndexedDB FIRST before purging or rendering so saved data is guaranteed safe!
    await hydrateFromIndexedDB();
    if (DB && typeof DB.purgeLegacyHeavyAssets === "function") {
      try { await DB.purgeLegacyHeavyAssets(); } catch {}
    }
    const savedFlag = await DB.get(DB.globalKey("flag"));
    if (HQ.Flags) HQ.Flags.setUploadedAbrFlag(savedFlag || null);
    renderAll();
    updateSaveBadge(true);
  })();
})();
