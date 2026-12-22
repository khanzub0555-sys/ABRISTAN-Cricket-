// File: tournaments_series.js (v1.01.16 — HQ Board Office, 5-Tournament Hub, Series & Foreign Tour Offer Pact Studio)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  const HQ = window.AbristanHQ;

  const SPONSORS = [
    { name: "M-SAFE Electric", fee: 18, tag: "Official Title Sponsor" },
    { name: "MUSK Enterprises", fee: 22, tag: "Premier Industrial Partner" },
    { name: "Abristan Airways", fee: 20, tag: "Official Aviation Partner" },
    { name: "Samayun Telecom", fee: 16, tag: "5G Broadcast Partner" },
    { name: "Royal Bank of Abristan", fee: 25, tag: "Platinum Finance Partner" },
    { name: "Al-Noor Energy", fee: 19, tag: "Clean Energy Partner" },
    { name: "Zanooriz Maritime Ports", fee: 17, tag: "Coastal Trade Partner" },
    { name: "Custom Sponsor", fee: 15, tag: "Custom Partner" }
  ];

  function createDefaultBuilder(state) {
    const abrVenues = (state.stadiums || []).filter((s) => s.countryCode === "ABR");
    const v1 = abrVenues[0] ? abrVenues[0].id : (state.stadiums[0] ? state.stadiums[0].id : "");
    const v2 = abrVenues[1] ? abrVenues[1].id : v1;
    const defaultOpp = (state.countries || []).find((c) => c.code === "IND") ? "IND" : ((state.countries || []).find((c) => c.code !== "ABR")?.code || "PAK");
    return {
      mode: "HOST",             // "HOST" (in ABRISTAN) | "OFFER" (Offer Tour to another country)
      hostCountry: "ABR",
      seriesName: "M-SAFE Freedom Trophy",
      sponsor: "M-SAFE Electric",
      customSponsor: "",
      opponents: [defaultOpp],  // 1 = Bilateral, 2+ = Multi-Team Tri-Series / Cup
      format: "ODI",
      prize1: 25,
      prize2: 10,
      pactOpen: false,
      matches: [
        { teamA: "ABR", teamB: defaultOpp, venueId: v1 },
        { teamA: "ABR", teamB: defaultOpp, venueId: v2 }
      ]
    };
  }

  function generateAIOffers(state) {
    const rivals = (state.countries || []).filter((c) => c.code !== "ABR");
    const shuffled = [...rivals].sort(() => Math.random() - 0.5).slice(0, 3);
    const fmts = ["T20I", "ODI", "TEST"];
    return shuffled.map((opp, idx) => {
      const fmt = fmts[idx % fmts.length];
      const isAway = idx !== 1;
      const hostCode = isAway ? opp.code : "ABR";
      const matchCnt = fmt === "TEST" ? 3 : (fmt === "ODI" ? 3 : 5);
      const sp = SPONSORS[(idx * 2 + 1) % (SPONSORS.length - 1)];
      const p1 = fmt === "TEST" ? 30 : 20;
      const p2 = fmt === "TEST" ? 12 : 8;
      const hostVenues = state.stadiums.filter((s) => s.countryCode === hostCode);
      const matches = [];
      for (let m = 0; m < matchCnt; m++) {
        const st = hostVenues[m % Math.max(1, hostVenues.length)] || state.stadiums[0];
        matches.push({
          matchNo: m + 1, teamA: "ABR", teamB: opp.code,
          venueId: st.id, venueName: st.name + ", " + st.city,
          played: false, summary: "", winnerCode: null
        });
      }
      return {
        id: "OFFER_" + Date.now() + "_" + idx,
        fromBoard: opp.name + " Cricket Board",
        fromCode: opp.code,
        mode: isAway ? "OFFER" : "HOST",
        hostCountry: hostCode,
        seriesName: (isAway ? ("ABRISTAN Tour of " + opp.name) : (opp.name + " Tour of ABRISTAN")) + " (" + fmt + ")",
        sponsor: sp.name,
        sponsorFee: sp.fee,
        opponents: [opp.code],
        format: fmt,
        prize1: p1,
        prize2: p2,
        matches
      };
    });
  }

  function makeGroupObj(name, teamObjs) {
    const table = teamObjs.map((t) => ({
      code: t.code, name: t.name, isUser: t.code === "ABR",
      p: 0, w: 0, l: 0, pts: 0, rf: 0, of: 0, ra: 0, oa: 0, nrr: 0
    }));
    const fixtures = [];
    for (let i = 0; i < teamObjs.length; i++) {
      for (let j = i + 1; j < teamObjs.length; j++) {
        fixtures.push({ a: teamObjs[i].code, b: teamObjs[j].code, played: false, summary: "", winner: null });
      }
    }
    return { name, table, fixtures };
  }

  function createCupState(type, countries, hostCode, options) {
    const opts = options || {};
    const safeHost = countries.some((c) => c.code === hostCode) ? hostCode : "ABR";

    if (type === "T20WC") {
      const ex = opts.excludedCode && opts.excludedCode !== safeHost ? opts.excludedCode : (countries.find((c) => c.code !== safeHost && c.code !== "ABR")?.code || "HKG");
      const wc = HQ.MatchEngine.createWorldCupState(countries, safeHost, ex, "T20I");
      wc.cupType = "T20WC";
      wc.title = "ICC T20 World Cup (24 Teams)";
      wc.prize1 = 60; wc.prize2 = 25;
      return wc;
    }

    if (type === "OLYMPICS") {
      const sorted = [...countries].sort((a, b) => b.ratings.T20I - a.ratings.T20I);
      const abr = countries.find((c) => c.code === "ABR");
      const hostObj = countries.find((c) => c.code === safeHost);
      const pool = [];
      [abr, hostObj, ...sorted].forEach((c) => {
        if (c && pool.length < 12 && !pool.some((x) => x.code === c.code)) pool.push(c);
      });
      const gA = pool.filter((_, i) => i % 2 === 0);
      const gB = pool.filter((_, i) => i % 2 === 1);
      return {
        cupType: "OLYMPICS", title: "Olympics Cricket Games (T20I)",
        format: "T20I", hostCode: safeHost, stage: "GROUPS",
        groups: [makeGroupObj("Olympic Pool A", gA), makeGroupObj("Olympic Pool B", gB)],
        knockouts: { sf: [], bronze: null, final: null },
        medals: { gold: null, silver: null, bronze: null },
        champion: null, prize1: 45, prize2: 20, prize3: 10
      };
    }

    if (type === "ASSOCIATE") {
      const fmt = opts.format === "T20I" ? "T20I" : "ODI";
      const sortedAsc = [...countries].sort((a, b) => a.ratings[fmt] - b.ratings[fmt]);
      const abr = countries.find((c) => c.code === "ABR");
      const pool = [];
      [abr, ...sortedAsc].forEach((c) => {
        if (c && pool.length < 12 && !pool.some((x) => x.code === c.code)) pool.push(c);
      });
      const gA = pool.filter((_, i) => i % 2 === 0);
      const gB = pool.filter((_, i) => i % 2 === 1);
      return {
        cupType: "ASSOCIATE", title: "Associate Nations Cup (" + fmt + ")",
        format: fmt, hostCode: safeHost, stage: "GROUPS",
        groups: [makeGroupObj("Associate Group A", gA), makeGroupObj("Associate Group B", gB)],
        knockouts: { sf: [], final: null },
        champion: null, runnerUp: null, prize1: 30, prize2: 12
      };
    }

    const includeAbr = opts.includeAbr !== false;
    const sortedOdi = [...countries].sort((a, b) => b.ratings.ODI - a.ratings.ODI);
    const pool = [];
    if (includeAbr) {
      const abr = countries.find((c) => c.code === "ABR");
      if (abr) pool.push(abr);
    }
    sortedOdi.forEach((c) => {
      if (pool.length < 8 && !pool.some((x) => x.code === c.code)) pool.push(c);
    });
    const gA = pool.filter((_, i) => i % 2 === 0);
    const gB = pool.filter((_, i) => i % 2 === 1);
    return {
      cupType: "CHAMPIONS", title: "ICC Champions Trophy (Top 8 ODI)",
      format: "ODI", hostCode: safeHost, includeAbr, stage: "GROUPS",
      groups: [makeGroupObj("Group A (4 Teams)", gA), makeGroupObj("Group B (4 Teams)", gB)],
      knockouts: { sf: [], final: null },
      champion: null, runnerUp: null, prize1: 50, prize2: 20
    };
  }

  function ensureV14State(state) {
    if (!state.activeTournamentTab) state.activeTournamentTab = "ODIWC";
    if (!Array.isArray(state.trophies)) state.trophies = [];
    if (!Array.isArray(state.financeLog)) {
      state.financeLog = [{ date: new Date().toLocaleDateString(), label: "ABRISTAN Cricket Board Opening Reserve", amount: 555 }];
    }
    if (!Array.isArray(state.incomingOffers) || !state.incomingOffers.length) {
      state.incomingOffers = generateAIOffers(state);
    }
    if (!Array.isArray(state.seriesList)) state.seriesList = [];
    if (!state.seriesBuilder) state.seriesBuilder = createDefaultBuilder(state);
    if (!state.tournaments) {
      state.tournaments = {
        T20WC: createCupState("T20WC", state.countries, "ABR", {}),
        OLYMPICS: createCupState("OLYMPICS", state.countries, "ABR", {}),
        ASSOCIATE: createCupState("ASSOCIATE", state.countries, "ABR", { format: "ODI" }),
        CHAMPIONS: createCupState("CHAMPIONS", state.countries, "ABR", { includeAbr: true })
      };
    }
    if (!Array.isArray(state.seriesAwards)) state.seriesAwards = [];
  }

  function addFinanceEntry(state, label, deltaMillions) {
    const val = Number(deltaMillions) || 0;
    state.fundMillions = Math.max(0, Math.round((Number(state.fundMillions) || 0) + val));
    if (!Array.isArray(state.financeLog)) state.financeLog = [];
    state.financeLog.unshift({
      date: new Date().toLocaleDateString(),
      label,
      amount: val
    });
    if (state.financeLog.length > 30) state.financeLog.length = 30;
  }

  function awardTrophy(state, { title, category, format, medal, winnerCode, winnerName, prizeMillions, details }) {
    if (!Array.isArray(state.trophies)) state.trophies = [];
    state.trophies.unshift({
      id: "TR_" + Date.now() + "_" + Math.floor(Math.random() * 999),
      date: new Date().toLocaleDateString(),
      title, category, format,
      medal: medal || "TROPHY",
      winnerCode, winnerName,
      isAbristan: winnerCode === "ABR",
      details: details || ""
    });
    if (winnerCode === "ABR" && prizeMillions > 0) {
      addFinanceEntry(state, title + " Prize Money", prizeMillions);
    }
  }

  function computeSeriesStandings(ser, countries) {
    const teams = ["ABR", ...(ser.opponents || [])];
    const map = {};
    teams.forEach((code) => {
      const c = countries.find((x) => x.code === code);
      map[code] = { code, name: c ? c.name : code, p: 0, w: 0, l: 0, d: 0, pts: 0, rf: 0, of: 0, ra: 0, oa: 0, nrr: 0 };
    });
    (ser.matches || []).forEach((m) => {
      if (!m.played || m.isFinal) return;
      const a = map[m.teamA], b = map[m.teamB];
      if (!a || !b) return;
      a.p++; b.p++;
      if (!m.winnerCode) { a.d++; b.d++; a.pts += 1; b.pts += 1; }
      else if (m.winnerCode === m.teamA) { a.w++; b.l++; a.pts += 2; }
      else { b.w++; a.l++; b.pts += 2; }
      if (m.stats) {
        a.rf += m.stats.rfA || 0; a.of += m.stats.ofA || 0; a.ra += m.stats.rfB || 0; a.oa += m.stats.ofB || 0;
        b.rf += m.stats.rfB || 0; b.of += m.stats.ofB || 0; b.ra += m.stats.rfA || 0; b.oa += m.stats.ofA || 0;
      }
    });
    return Object.values(map).map((r) => {
      r.nrr = (r.of > 0 && r.oa > 0) ? Number(((r.rf / r.of) - (r.ra / r.oa)).toFixed(2)) : 0;
      return r;
    }).sort((a, b) => b.pts - a.pts || b.w - a.w || b.nrr - a.nrr);
  }

  function applyMatchResultToSeries(state, seriesId, matchIndex, res) {
    const ser = (state.seriesList || []).find((s) => s.id === seriesId);
    if (!ser || !ser.matches[matchIndex]) return null;
    const m = ser.matches[matchIndex];
    m.played = true;
    m.summary = res.summary;
    m.winnerCode = res.winner ? res.winner.code : null;
    const i1 = res.innings[0], i2 = res.innings[1];
    if (i1 && i2) {
      const i1IsA = i1.teamCode === m.teamA;
      m.stats = {
        rfA: i1IsA ? i1.runs : i2.runs,
        ofA: Math.max(1, (i1IsA ? i1.balls : i2.balls) / 6),
        rfB: i1IsA ? i2.runs : i1.runs,
        ofB: Math.max(1, (i1IsA ? i2.balls : i1.balls) / 6)
      };
    }

    if (!ser.playerPoints) ser.playerPoints = {};
    res.innings.forEach((inn) => {
      inn.batters.forEach((b) => {
        if (b.runs > 0) {
          if (!ser.playerPoints[b.name]) ser.playerPoints[b.name] = { name: b.name, runs: 0, wickets: 0, pts: 0 };
          ser.playerPoints[b.name].runs += b.runs;
          ser.playerPoints[b.name].pts += b.runs;
        }
      });
      inn.bowlers.forEach((bw) => {
        if (bw.wickets > 0) {
          if (!ser.playerPoints[bw.name]) ser.playerPoints[bw.name] = { name: bw.name, runs: 0, wickets: 0, pts: 0 };
          ser.playerPoints[bw.name].wickets += bw.wickets;
          ser.playerPoints[bw.name].pts += bw.wickets * 25;
        }
      });
    });

    const isMulti = (ser.opponents || []).length >= 2;
    const allLeaguePlayed = ser.matches.filter((x) => !x.isFinal).every((x) => x.played);
    const hasFinal = ser.matches.some((x) => x.isFinal);

    if (isMulti && allLeaguePlayed && !hasFinal) {
      const table = computeSeriesStandings(ser, state.countries);
      const top1 = table[0], top2 = table[1];
      const finalVenue = ser.matches[ser.matches.length - 1];
      ser.matches.push({
        matchNo: ser.matches.length + 1,
        isFinal: true,
        teamA: top1.code,
        teamB: top2.code,
        venueId: finalVenue.venueId,
        venueName: finalVenue.venueName,
        played: false,
        summary: "",
        winnerCode: null
      });
      return { finalCreated: true, seriesCompleted: false };
    }

    const allDone = ser.matches.every((x) => x.played);
    if (allDone && !ser.completed) {
      ser.completed = true;
      const table = computeSeriesStandings(ser, state.countries);
      let champCode = null, runnerCode = null;

      if (isMulti) {
        const fin = ser.matches.find((x) => x.isFinal);
        champCode = (fin && fin.winnerCode) ? fin.winnerCode : table[0].code;
        runnerCode = (fin && fin.teamA === champCode) ? fin.teamB : (fin ? fin.teamA : table[1].code);
      } else {
        const abrW = table.find((t) => t.code === "ABR")?.w || 0;
        const oppCode = ser.opponents[0];
        const oppW = table.find((t) => t.code === oppCode)?.w || 0;
        if (abrW > oppW) { champCode = "ABR"; runnerCode = oppCode; }
        else if (oppW > abrW) { champCode = oppCode; runnerCode = "ABR"; }
        else { champCode = null; runnerCode = null; }
      }

      const cName = (code) => state.countries.find((c) => c.code === code)?.name || code;
      ser.winnerCode = champCode;
      ser.winnerName = champCode ? cName(champCode) : "Series Drawn";
      ser.runnerUpCode = runnerCode;
      ser.runnerUpName = runnerCode ? cName(runnerCode) : "-";

      const topPots = Object.values(ser.playerPoints || {}).sort((a, b) => b.pts - a.pts)[0];
      ser.pots = topPots ? (topPots.name + " (" + topPots.runs + "R, " + topPots.wickets + "W)") : "-";

      if (!Array.isArray(state.seriesAwards)) state.seriesAwards = [];
      state.seriesAwards.unshift({
        date: new Date().toLocaleDateString(),
        seriesName: ser.seriesName,
        format: ser.format,
        winner: ser.winnerName,
        pots: ser.pots
      });

      if (champCode === "ABR") {
        awardTrophy(state, {
          title: ser.seriesName,
          category: isMulti ? "Multi-Nation Series" : "Bilateral Series",
          format: ser.format,
          medal: "TROPHY",
          winnerCode: "ABR",
          winnerName: "ABRISTAN",
          prizeMillions: ser.prize1,
          details: "Sponsor: " + ser.sponsor + " · POTS: " + ser.pots
        });
      } else if (runnerCode === "ABR" && ser.prize2 > 0) {
        addFinanceEntry(state, ser.seriesName + " Runner-up Prize", ser.prize2);
      } else if (!champCode) {
        addFinanceEntry(state, ser.seriesName + " Shared Prize", Math.round((ser.prize1 + ser.prize2) / 2));
      }
      return { finalCreated: false, seriesCompleted: true, winnerName: ser.winnerName, pots: ser.pots };
    }

    return { finalCreated: false, seriesCompleted: false };
  }

  // ==================== RENDER TAB 1: DEDICATED HQ (BOARD OFFICE) ====================
  function renderHQOffice({ state, getRank, saveState, renderAll, switchTab, showToast }) {
    ensureV14State(state);

    document.getElementById("kpiTestRank").textContent = "#" + getRank("ABR", "TEST");
    document.getElementById("kpiOdiRank").textContent = "#" + getRank("ABR", "ODI");
    document.getElementById("kpiT20Rank").textContent = "#" + getRank("ABR", "T20I");
    document.getElementById("kpiTotalMatches").textContent = String(state.history.length);
    const kpiTroph = document.getElementById("kpiTrophies");
    if (kpiTroph) kpiTroph.textContent = String(state.trophies.filter((t) => t.isAbristan).length);
    const kpiFund = document.getElementById("kpiFundVal");
    if (kpiFund) kpiFund.textContent = state.fundMillions + "M";

    const actBox = document.getElementById("hqActiveSeriesBox");
    const activeSeries = (state.seriesList || []).filter((s) => !s.completed);
    if (actBox) {
      if (!activeSeries.length) {
        actBox.innerHTML = "<div class=\"muted\" style=\"font-size:0.78rem;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;\">"
          + "<span>Koi active signed series nahi hai. Niche AI Tour Offer accept karein ya Series tab me naya pact sign karein.</span>"
          + "<div style=\"display:flex;gap:6px;flex-wrap:wrap;\"><button class=\"btn btn-primary btn-sm\" id=\"btnHqGoNets\" type=\"button\">Net Practice</button><button class=\"btn btn-gold btn-sm\" id=\"btnHqGoSeries\" type=\"button\">+ Create Series / Tour Offer</button></div></div>";
        const gBtn = document.getElementById("btnHqGoSeries");
        if (gBtn) gBtn.onclick = () => switchTab("tab-series");
        const nBtn = document.getElementById("btnHqGoNets");
        if (nBtn) nBtn.onclick = () => { if (HQ.TrainingNets) HQ.TrainingNets.selectFullTeam(); state.activeSquadXIView = "NETS"; saveState(true); switchTab("tab-players"); renderAll(); };
      } else {
        actBox.innerHTML = activeSeries.map((ser) => {
          const played = ser.matches.filter((m) => m.played).length;
          const total = ser.matches.length;
          const table = computeSeriesStandings(ser, state.countries);
          const scoreLine = (ser.opponents.length === 1)
            ? ("ABR " + (table.find((x) => x.code === "ABR")?.w || 0) + " - " + (table.find((x) => x.code === ser.opponents[0])?.w || 0) + " " + ser.opponents[0])
            : ("Leader: " + table[0].code + " (" + table[0].pts + " pts)");
          return "<div class=\"hq-series-row\">"
            + "<div><span class=\"fmt-pill-tag " + ser.format + "\">" + ser.format + "</span> <b>" + ser.seriesName + "</b>"
            + "<div class=\"muted\" style=\"font-size:0.71rem;margin-top:2px;\">Sponsor: " + ser.sponsor + " · Matches: <b>" + played + "/" + total + "</b> · <span class=\"gold\">" + scoreLine + "</span></div></div>"
            + "<button class=\"btn btn-gold btn-sm hq-open-ser\" type=\"button\">Open Series</button></div>";
        }).join("");
        actBox.querySelectorAll(".hq-open-ser").forEach((b) => { b.onclick = () => switchTab("tab-series"); });
      }
    }

    const inboxBox = document.getElementById("hqOffersInbox");
    if (inboxBox) {
      if (!state.incomingOffers.length) {
        inboxBox.innerHTML = "<div class=\"muted\" style=\"font-size:0.78rem;\">Sabhi offers process ho gaye. Naye foreign board offers ke liye <b>Refresh Offers</b> dabayein.</div>";
      } else {
        inboxBox.innerHTML = "<div class=\"offers-grid\">" + state.incomingOffers.map((of) => {
          const hostName = state.countries.find((c) => c.code === of.hostCountry)?.name || of.hostCountry;
          return "<div class=\"offer-card\">"
            + "<div style=\"display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;\">"
            + "<span class=\"fmt-pill-tag " + of.format + "\">" + of.format + " · " + of.matches.length + " Matches</span>"
            + "<span class=\"green\" style=\"font-size:0.7rem;font-weight:800;\">+" + of.sponsorFee + "M Fee</span></div>"
            + "<b style=\"font-size:0.84rem;display:block;\">" + of.seriesName + "</b>"
            + "<div class=\"muted\" style=\"font-size:0.71rem;margin:4px 0 8px;line-height:1.45;\">"
            + "From: <b>" + of.fromBoard + "</b><br/>"
            + "Host: <b>" + hostName + "</b> · Sponsor: <b>" + of.sponsor + "</b><br/>"
            + "1st Prize: <b class=\"gold\">" + of.prize1 + "M</b> · 2nd Prize: <b>" + of.prize2 + "M Dinar</b></div>"
            + "<div style=\"display:flex;gap:6px;\">"
            + "<button class=\"btn btn-gold btn-sm offer-accept\" data-oid=\"" + of.id + "\" type=\"button\" style=\"flex:1;\">Accept &amp; Sign Pact</button>"
            + "<button class=\"btn btn-danger btn-sm offer-reject\" data-oid=\"" + of.id + "\" type=\"button\">Reject</button>"
            + "</div></div>";
        }).join("") + "</div>";

        inboxBox.querySelectorAll(".offer-accept").forEach((btn) => {
          btn.onclick = () => {
            const idx = state.incomingOffers.findIndex((o) => o.id === btn.dataset.oid);
            if (idx === -1) return;
            const of = state.incomingOffers.splice(idx, 1)[0];
            const newSeries = {
              id: "SER_" + Date.now(),
              mode: of.mode,
              hostCountry: of.hostCountry,
              seriesName: of.seriesName,
              sponsor: of.sponsor,
              sponsorFee: of.sponsorFee,
              opponents: [...of.opponents],
              format: of.format,
              prize1: of.prize1,
              prize2: of.prize2,
              matches: of.matches,
              signedAt: new Date().toLocaleString(),
              completed: false,
              playerPoints: {}
            };
            state.seriesList.unshift(newSeries);
            addFinanceEntry(state, "Pact Signed: " + of.seriesName + " (" + of.sponsor + ")", of.sponsorFee);
            saveState();
            renderAll();
            showToast("Pact Signed! +" + of.sponsorFee + "M Dinar credited. Series ready!");
            switchTab("tab-series");
          };
        });

        inboxBox.querySelectorAll(".offer-reject").forEach((btn) => {
          btn.onclick = () => {
            state.incomingOffers = state.incomingOffers.filter((o) => o.id !== btn.dataset.oid);
            saveState();
            renderAll();
            showToast("Tour offer rejected.");
          };
        });
      }
    }

    const btnRefOffers = document.getElementById("btnRefreshOffers");
    if (btnRefOffers) {
      btnRefOffers.onclick = () => {
        state.incomingOffers = generateAIOffers(state);
        saveState();
        renderAll();
        showToast("3 Naye International Board Tour Offers aaye hain!");
      };
    }

    const trophBox = document.getElementById("hqTrophyCabinet");
    if (trophBox) {
      const abrTrophies = state.trophies.filter((t) => t.isAbristan);
      if (!abrTrophies.length) {
        trophBox.innerHTML = "<div class=\"muted\" style=\"font-size:0.78rem;text-align:center;padding:12px;\">Abhi Trophy Cabinet khali hai — Series, World Cup, Champions Trophy, Associate Cup ya Olympics Medal jeet kar yahan sajayein!</div>";
      } else {
        trophBox.innerHTML = "<div class=\"trophy-grid\">" + abrTrophies.map((t) => {
          const badge = t.medal === "GOLD" ? "GOLD MEDAL" : t.medal === "SILVER" ? "SILVER MEDAL" : t.medal === "BRONZE" ? "BRONZE MEDAL" : "CHAMPION";
          const cls = t.medal === "GOLD" ? "gold-m" : t.medal === "SILVER" ? "silver-m" : t.medal === "BRONZE" ? "bronze-m" : "gold-m";
          return "<div class=\"trophy-card " + cls + "\">"
            + "<div class=\"trophy-badge\">" + badge + "</div>"
            + "<b style=\"font-size:0.8rem;\">" + t.title + "</b>"
            + "<div class=\"muted\" style=\"font-size:0.68rem;margin-top:3px;\">" + t.category + " · " + t.format + " · " + t.date + "</div>"
            + (t.details ? "<div class=\"muted\" style=\"font-size:0.66rem;margin-top:2px;\">" + t.details + "</div>" : "")
            + "</div>";
        }).join("") + "</div>";
      }
    }

    const finBody = document.getElementById("hqFinanceBody");
    if (finBody) {
      finBody.innerHTML = (state.financeLog || []).slice(0, 10).map((f) => {
        const cls = f.amount >= 0 ? "green" : "red";
        const sign = f.amount >= 0 ? "+" : "";
        return "<tr><td class=\"muted\">" + f.date + "</td><td>" + f.label + "</td><td class=\"" + cls + "\"><b>" + sign + f.amount + "M Dinar</b></td></tr>";
      }).join("");
    }
  }

  // ==================== RENDER TAB 3: SERIES & FOREIGN COUNTRY TOUR OFFER STUDIO ====================
  function renderSeriesTab({ state, saveState, renderAll, launchSeriesLiveMatch, quickSimSeriesMatch, showToast }) {
    ensureV14State(state);
    const b = state.seriesBuilder;
    const container = document.getElementById("seriesStudioContainer");
    if (!container) return;

    const hostCountryCode = b.mode === "HOST" ? "ABR" : (b.hostCountry === "ABR" ? (b.opponents[0] || "IND") : b.hostCountry);
    b.hostCountry = hostCountryCode;
    const hostVenues = state.stadiums.filter((s) => s.countryCode === hostCountryCode);
    const fallbackVenues = hostVenues.length ? hostVenues : state.stadiums.slice(0, 5);

    const validVenueIds = new Set(fallbackVenues.map((v) => v.id));
    b.matches.forEach((m, idx) => {
      if (!validVenueIds.has(m.venueId)) {
        m.venueId = fallbackVenues[idx % fallbackVenues.length].id;
      }
    });

    const teamsPool = ["ABR", ...b.opponents];
    const isMultiTeam = b.opponents.length >= 2;
    const sponsorObj = SPONSORS.find((s) => s.name === b.sponsor) || SPONSORS[0];
    const finalSponsorName = b.sponsor === "Custom Sponsor" ? (b.customSponsor.trim() || "Official Board Sponsor") : b.sponsor;
    const hostName = state.countries.find((c) => c.code === hostCountryCode)?.name || hostCountryCode;

    const foreignOptions = state.countries.filter((c) => c.code !== "ABR").map((c) => {
      return "<option value=\"" + c.code + "\">" + c.name + " (" + c.code + ")</option>";
    }).join("");

    const hostCountryOptions = state.countries.filter((c) => c.code !== "ABR").map((c) => {
      return "<option value=\"" + c.code + "\"" + (c.code === hostCountryCode ? " selected" : "") + ">" + c.name + " (" + state.stadiums.filter((s) => s.countryCode === c.code).length + " Venues)</option>";
    }).join("");

    const sponsorOptions = SPONSORS.map((sp) => {
      return "<option value=\"" + sp.name + "\"" + (b.sponsor === sp.name ? " selected" : "") + ">" + sp.name + " (+" + sp.fee + "M Fee)</option>";
    }).join("");

    const oppChips = b.opponents.map((code) => {
      const nm = state.countries.find((c) => c.code === code)?.name || code;
      return "<span class=\"team-chip\"><b>" + nm + " (" + code + ")</b>"
        + (b.opponents.length > 1 ? " <button class=\"chip-x\" data-remopp=\"" + code + "\" type=\"button\">×</button>" : "")
        + "</span>";
    }).join("");

    const matchRowsHtml = b.matches.map((m, idx) => {
      const venOpts = fallbackVenues.map((v) => {
        return "<option value=\"" + v.id + "\"" + (v.id === m.venueId ? " selected" : "") + ">" + v.name + " — " + v.city + "</option>";
      }).join("");

      let fixtureCell = "";
      if (isMultiTeam) {
        const tOptsA = teamsPool.map((tc) => "<option value=\"" + tc + "\"" + (m.teamA === tc ? " selected" : "") + ">" + tc + "</option>").join("");
        const tOptsB = teamsPool.map((tc) => "<option value=\"" + tc + "\"" + (m.teamB === tc ? " selected" : "") + ">" + tc + "</option>").join("");
        fixtureCell = "<div class=\"ser-pair-sel\"><select class=\"ser-ta\" data-idx=\"" + idx + "\">" + tOptsA + "</select>"
          + "<span class=\"muted\">vs</span><select class=\"ser-tb\" data-idx=\"" + idx + "\">" + tOptsB + "</select></div>";
      } else {
        fixtureCell = "<span class=\"ser-match-teams\"><b>ABR</b> vs <b>" + (b.opponents[0] || "IND") + "</b></span>";
      }

      return "<div class=\"ser-match-row\">"
        + "<span class=\"ser-mnum\">M" + (idx + 1) + "</span>"
        + fixtureCell
        + "<select class=\"ser-venue-sel\" data-idx=\"" + idx + "\">" + venOpts + "</select>"
        + "<div class=\"ser-m-btns\">"
        + "<button class=\"btn btn-gold btn-sm ser-add-after\" data-idx=\"" + idx + "\" type=\"button\" title=\"Add Next Match\">+</button>"
        + (b.matches.length > 2 ? "<button class=\"btn btn-danger btn-sm ser-rem-row\" data-idx=\"" + idx + "\" type=\"button\" title=\"Remove Match\">-</button>" : "")
        + "</div></div>";
    }).join("");

    let pactCardHtml = "";
    if (b.pactOpen) {
      const oppNames = b.opponents.map((code) => state.countries.find((c) => c.code === code)?.name || code).join(", ");
      const venueSummary = b.matches.map((m, i) => {
        const v = state.stadiums.find((s) => s.id === m.venueId);
        return "M" + (i + 1) + ": " + (isMultiTeam ? (m.teamA + " vs " + m.teamB) : ("ABR vs " + b.opponents[0])) + " @ " + (v ? v.name : "TBD");
      }).join(" · ");

      pactCardHtml = "<div class=\"pact-card\">"
        + "<div class=\"pact-seal\">OFFICIAL BOARD PACT / MoU</div>"
        + "<h3 style=\"margin:6px 0 4px;color:#fef08a;\">" + (b.seriesName.trim() || "Official International Series") + "</h3>"
        + "<div class=\"pact-grid\">"
        + "<div><span class=\"muted\">Series Type:</span> <b>" + (isMultiTeam ? ("Multi-Team Cup (" + teamsPool.length + " Nations + Final)") : "Bilateral Series") + "</b></div>"
        + "<div><span class=\"muted\">Host Country:</span> <b>" + hostName + "</b> (" + (b.mode === "HOST" ? "Home Host" : "Foreign Tour Offer") + ")</div>"
        + "<div><span class=\"muted\">Participating Boards:</span> <b>ABRISTAN, " + oppNames + "</b></div>"
        + "<div><span class=\"muted\">Format &amp; Matches:</span> <b class=\"gold\">" + b.format + " · " + b.matches.length + " Matches</b></div>"
        + "<div><span class=\"muted\">Title Sponsor:</span> <b class=\"green\">" + finalSponsorName + " (+" + sponsorObj.fee + "M Dinar Fee)</b></div>"
        + "<div><span class=\"muted\">Official Prize Pool:</span> <b class=\"gold\">1st: " + b.prize1 + "M · 2nd: " + b.prize2 + "M Dinar</b></div>"
        + "</div>"
        + "<div class=\"muted\" style=\"font-size:0.7rem;margin:8px 0;line-height:1.45;\"><b>Confirmed Schedule:</b> " + venueSummary + "</div>"
        + "<div class=\"pact-sign-row\">"
        + "<div class=\"pact-sig\"><i>Abristan Cricket Board (ACB)</i><span>Authorized Signatory</span></div>"
        + "<div class=\"pact-sig\"><i>" + (b.mode === "HOST" ? "Visiting Board(s)" : (hostName + " Board")) + "</i><span>Accepted &amp; Approved</span></div>"
        + "</div>"
        + "<div style=\"display:flex;gap:8px;justify-content:flex-end;margin-top:10px;flex-wrap:wrap;\">"
        + "<button class=\"btn btn-sm\" id=\"btnCancelPact\" type=\"button\">Edit Details</button>"
        + "<button class=\"btn btn-gold\" id=\"btnSignPactFinal\" type=\"button\">Sign Pact &amp; Launch Series</button>"
        + "</div></div>";
    }

    const seriesCardsHtml = state.seriesList.length
      ? state.seriesList.map((ser) => {
          const table = computeSeriesStandings(ser, state.countries);
          const isM = ser.opponents.length >= 2;
          const nextIdx = ser.matches.findIndex((m) => !m.played);
          const headerScore = isM
            ? (ser.completed ? ("CHAMPION: " + ser.winnerName) : ("Multi-Team · Leader: " + table[0].code + " (" + table[0].pts + " pts)"))
            : (ser.completed ? ("RESULT: " + ser.winnerName) : ("ABR " + (table.find((x) => x.code === "ABR")?.w || 0) + " - " + (table.find((x) => x.code === ser.opponents[0])?.w || 0) + " " + ser.opponents[0]));

          const pointsTableHtml = isM
            ? "<div class=\"table-wrap\" style=\"margin:8px 0;\"><table><thead><tr><th>Team</th><th>P</th><th>W</th><th>L</th><th>D</th><th>Pts</th><th>NRR</th></tr></thead><tbody>"
              + table.map((r) => "<tr" + (r.code === "ABR" ? " class=\"user-row\"" : "") + "><td><b>" + r.name + "</b></td><td>" + r.p + "</td><td>" + r.w + "</td><td>" + r.l + "</td><td>" + r.d + "</td><td><b class=\"gold\">" + r.pts + "</b></td><td>" + r.nrr.toFixed(2) + "</td></tr>").join("")
              + "</tbody></table></div>"
            : "";

          const fixturesHtml = ser.matches.map((m, mi) => {
            const isNext = mi === nextIdx;
            const involvAbr = (m.teamA === "ABR" || m.teamB === "ABR");
            return "<div class=\"ser-fix-row " + (m.played ? "done" : (isNext ? "next" : "")) + "\">"
              + "<div style=\"min-width:0;\">"
              + "<span class=\"gold\" style=\"font-weight:800;font-size:0.74rem;\">" + (m.isFinal ? "GRAND FINAL" : ("Match " + m.matchNo)) + "</span> · "
              + "<b>" + m.teamA + " vs " + m.teamB + "</b>"
              + "<div class=\"muted\" style=\"font-size:0.69rem;\">" + m.venueName + (m.played ? (" · <b class=\"green\">" + m.summary + "</b>") : "") + "</div>"
              + "</div>"
              + (!m.played
                  ? "<div style=\"display:flex;gap:5px;flex-shrink:0;\">"
                    + (involvAbr ? "<button class=\"btn btn-gold btn-sm ser-play-live\" data-sid=\"" + ser.id + "\" data-midx=\"" + mi + "\" type=\"button\">Play Live</button>" : "")
                    + "<button class=\"btn btn-sm ser-quick-sim\" data-sid=\"" + ser.id + "\" data-midx=\"" + mi + "\" type=\"button\">Quick Sim</button>"
                    + "</div>"
                  : "<span class=\"green\" style=\"font-size:0.7rem;font-weight:800;\">Done</span>")
              + "</div>";
          }).join("");

          return "<div class=\"card ser-active-card\">"
            + "<div class=\"section-title\">"
            + "<span><span class=\"fmt-pill-tag " + ser.format + "\">" + ser.format + "</span> " + ser.seriesName + "</span>"
            + "<span class=\"gold\" style=\"font-size:0.76rem;\">" + headerScore + "</span></div>"
            + "<div class=\"muted\" style=\"font-size:0.73rem;margin-bottom:8px;\">"
            + "Sponsor: <b>" + ser.sponsor + "</b> · Host: <b>" + (state.countries.find((c) => c.code === ser.hostCountry)?.name || ser.hostCountry) + "</b>"
            + " · Prize: <b class=\"gold\">1st " + ser.prize1 + "M / 2nd " + ser.prize2 + "M Dinar</b>"
            + (ser.completed ? (" · POTS: <b class=\"green\">" + ser.pots + "</b>") : "")
            + "</div>"
            + pointsTableHtml
            + "<div class=\"ser-fix-list\">" + fixturesHtml + "</div>"
            + (ser.completed ? "<div style=\"text-align:right;margin-top:8px;\"><button class=\"btn btn-danger btn-sm ser-del-done\" data-sid=\"" + ser.id + "\" type=\"button\">Remove from List</button></div>" : "")
            + "</div>";
        }).join("")
      : "<div class=\"card muted\" style=\"text-align:center;padding:16px;\">Abhi koi signed series nahi hai. Upar form bhar kar <b>Review &amp; Sign Pact</b> karein!</div>";

    container.innerHTML = "<div class=\"card\">"
      + "<div class=\"section-title\"><span>Series Creation &amp; Foreign Country Tour Offer Studio</span>"
      + "<span class=\"gold\" style=\"font-size:0.72rem;\">" + (isMultiTeam ? ("Multi-Team (" + teamsPool.length + " Nations)") : "Bilateral Series") + "</span></div>"

      + "<div class=\"pill-row\" id=\"serModePills\">"
      + "<button class=\"pill " + (b.mode === "HOST" ? "active" : "") + "\" data-mode=\"HOST\" type=\"button\">Host Series in ABRISTAN</button>"
      + "<button class=\"pill " + (b.mode === "OFFER" ? "active" : "") + "\" data-mode=\"OFFER\" type=\"button\">Offer Tour to Another Country</button>"
      + "</div>"

      + "<div class=\"form-grid\">"
      + "<div class=\"field\"><label>Series Name</label><input type=\"text\" id=\"serNameInput\" value=\"" + b.seriesName.replace(/"/g, "&quot;") + "\" placeholder=\"e.g. M-SAFE Freedom Trophy\" /></div>"
      + "<div class=\"field\"><label>Sponsor (Dropdown)</label><select id=\"serSponsorSelect\">" + sponsorOptions + "</select></div>"
      + (b.sponsor === "Custom Sponsor" ? "<div class=\"field\"><label>Custom Sponsor Name</label><input type=\"text\" id=\"serCustomSponsorInput\" value=\"" + (b.customSponsor || "").replace(/"/g, "&quot;") + "\" placeholder=\"Enter sponsor name\" /></div>" : "")
      + (b.mode === "OFFER" ? "<div class=\"field\"><label>Offer Tour to Host Country</label><select id=\"serHostSelect\">" + hostCountryOptions + "</select></div>" : "")
      + "<div class=\"field\"><label>Format</label><select id=\"serFormatSelect\">"
      + "<option value=\"T20I\"" + (b.format === "T20I" ? " selected" : "") + ">T20I (20 Overs)</option>"
      + "<option value=\"ODI\"" + (b.format === "ODI" ? " selected" : "") + ">ODI (50 Overs)</option>"
      + "<option value=\"TEST\"" + (b.format === "TEST" ? " selected" : "") + ">TEST (5 Days · 450 Overs)</option>"
      + "</select></div></div>"

      + "<div class=\"field\" style=\"margin-top:4px;\"><label>Opponent Team(s) — Select 1 for Bilateral, 2+ for Multi-Team Series</label>"
      + "<div style=\"display:flex;gap:6px;flex-wrap:wrap;\">"
      + "<select id=\"serAddTeamSelect\" style=\"flex:1;min-width:170px;\">" + foreignOptions + "</select>"
      + "<button class=\"btn btn-primary btn-sm\" id=\"btnSerAddTeam\" type=\"button\">+ Add Team</button>"
      + "</div>"
      + "<div class=\"team-chips-wrap\"><span class=\"team-chip abr\"><b>ABRISTAN (ABR)</b></span>" + oppChips + "</div></div>"

      + "<div class=\"section-title\" style=\"margin-top:10px;margin-bottom:6px;\">"
      + "<span>Match Schedule &amp; Per-Match Venues (" + b.matches.length + " Matches · Min 2 to Unlimited)</span>"
      + "<span class=\"muted\" style=\"font-size:0.7rem;\">Host Venues: " + hostName + "</span></div>"
      + "<div class=\"ser-matches-builder\">" + matchRowsHtml + "</div>"

      + "<div class=\"row-2\" style=\"margin-top:10px;\">"
      + "<div class=\"field\"><label>1st Prize — Winner (M Dinar)</label><input type=\"number\" id=\"serPrize1\" min=\"1\" max=\"500\" value=\"" + b.prize1 + "\" /></div>"
      + "<div class=\"field\"><label>2nd Prize — Runner-Up (M Dinar)</label><input type=\"number\" id=\"serPrize2\" min=\"0\" max=\"250\" value=\"" + b.prize2 + "\" /></div>"
      + "</div>"

      + (!b.pactOpen ? "<button class=\"btn btn-gold\" id=\"btnReviewPact\" type=\"button\" style=\"width:100%;margin-top:6px;\">Review &amp; Sign Official Series Pact</button>" : "")
      + pactCardHtml
      + "</div>"
      + seriesCardsHtml;

    const rerender = () => renderSeriesTab({ state, saveState, renderAll, launchSeriesLiveMatch, quickSimSeriesMatch, showToast });

    container.querySelectorAll("#serModePills .pill").forEach((btn) => {
      btn.onclick = () => {
        b.mode = btn.dataset.mode;
        b.hostCountry = b.mode === "HOST" ? "ABR" : (b.opponents[0] || "IND");
        b.pactOpen = false;
        saveState(); rerender();
      };
    });
    const nameIn = document.getElementById("serNameInput");
    if (nameIn) nameIn.oninput = (e) => { b.seriesName = e.target.value; };
    const spSel = document.getElementById("serSponsorSelect");
    if (spSel) spSel.onchange = (e) => { b.sponsor = e.target.value; saveState(); rerender(); };
    const cspIn = document.getElementById("serCustomSponsorInput");
    if (cspIn) cspIn.oninput = (e) => { b.customSponsor = e.target.value; };
    const hostSel = document.getElementById("serHostSelect");
    if (hostSel) hostSel.onchange = (e) => {
      b.hostCountry = e.target.value;
      if (!b.opponents.includes(b.hostCountry)) b.opponents[0] = b.hostCountry;
      b.pactOpen = false;
      saveState(); rerender();
    };
    const fmtSel = document.getElementById("serFormatSelect");
    if (fmtSel) fmtSel.onchange = (e) => { b.format = e.target.value; saveState(); rerender(); };

    document.getElementById("btnSerAddTeam").onclick = () => {
      const code = document.getElementById("serAddTeamSelect").value;
      if (!code || code === "ABR") return;
      if (b.opponents.includes(code)) return showToast("Team pehle se added hai!");
      b.opponents.push(code);
      const allT = ["ABR", ...b.opponents];
      b.matches.forEach((m, i) => {
        m.teamA = allT[i % allT.length];
        m.teamB = allT[(i + 1) % allT.length];
      });
      b.pactOpen = false;
      saveState(); rerender();
      showToast(code + " series me add ho gaya! (Multi-Team Mode)");
    };

    container.querySelectorAll(".chip-x").forEach((x) => {
      x.onclick = () => {
        if (b.opponents.length <= 1) return;
        b.opponents = b.opponents.filter((c) => c !== x.dataset.remopp);
        b.matches.forEach((m) => { m.teamA = "ABR"; m.teamB = b.opponents[0]; });
        b.pactOpen = false;
        saveState(); rerender();
      };
    });

    container.querySelectorAll(".ser-venue-sel").forEach((sel) => {
      sel.onchange = (e) => { b.matches[Number(sel.dataset.idx)].venueId = e.target.value; saveState(); };
    });
    container.querySelectorAll(".ser-ta").forEach((sel) => {
      sel.onchange = (e) => { b.matches[Number(sel.dataset.idx)].teamA = e.target.value; saveState(); };
    });
    container.querySelectorAll(".ser-tb").forEach((sel) => {
      sel.onchange = (e) => { b.matches[Number(sel.dataset.idx)].teamB = e.target.value; saveState(); };
    });

    container.querySelectorAll(".ser-add-after").forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.idx);
        const nextV = fallbackVenues[(b.matches.length) % fallbackVenues.length].id;
        const allT = ["ABR", ...b.opponents];
        const tA = isMultiTeam ? allT[(idx + 1) % allT.length] : "ABR";
        const tB = isMultiTeam ? allT[(idx + 2) % allT.length] : b.opponents[0];
        b.matches.splice(idx + 1, 0, { teamA: tA, teamB: tB, venueId: nextV });
        b.pactOpen = false;
        saveState(); rerender();
      };
    });

    container.querySelectorAll(".ser-rem-row").forEach((btn) => {
      btn.onclick = () => {
        if (b.matches.length <= 2) return showToast("Minimum 2 matches zaroori hain!");
        b.matches.splice(Number(btn.dataset.idx), 1);
        b.pactOpen = false;
        saveState(); rerender();
      };
    });

    const p1In = document.getElementById("serPrize1");
    if (p1In) p1In.onchange = (e) => { b.prize1 = Math.max(1, Number(e.target.value) || 20); saveState(); };
    const p2In = document.getElementById("serPrize2");
    if (p2In) p2In.onchange = (e) => { b.prize2 = Math.max(0, Number(e.target.value) || 8); saveState(); };

    const btnRev = document.getElementById("btnReviewPact");
    if (btnRev) {
      btnRev.onclick = () => {
        if (!b.seriesName.trim()) b.seriesName = (b.mode === "HOST" ? "ABRISTAN Home Series" : ("ABRISTAN Tour of " + hostName));
        if (isMultiTeam) {
          const invalidSelf = b.matches.some((m) => m.teamA === m.teamB);
          if (invalidSelf) return showToast("Har match me 2 alag teams select karein!");
        }
        b.pactOpen = true;
        saveState(); rerender();
      };
    }

    const btnCanPact = document.getElementById("btnCancelPact");
    if (btnCanPact) btnCanPact.onclick = () => { b.pactOpen = false; saveState(); rerender(); };

    const btnSign = document.getElementById("btnSignPactFinal");
    if (btnSign) {
      btnSign.onclick = () => {
        const signedSeries = {
          id: "SER_" + Date.now(),
          mode: b.mode,
          hostCountry: hostCountryCode,
          seriesName: b.seriesName.trim() || "Official Series",
          sponsor: finalSponsorName,
          sponsorFee: sponsorObj.fee,
          opponents: [...b.opponents],
          format: b.format,
          prize1: Number(b.prize1) || 20,
          prize2: Number(b.prize2) || 8,
          signedAt: new Date().toLocaleString(),
          completed: false,
          playerPoints: {},
          matches: b.matches.map((m, i) => {
            const st = state.stadiums.find((s) => s.id === m.venueId) || fallbackVenues[0];
            return {
              matchNo: i + 1,
              teamA: isMultiTeam ? m.teamA : "ABR",
              teamB: isMultiTeam ? m.teamB : b.opponents[0],
              venueId: st.id,
              venueName: st.name + ", " + st.city,
              played: false, summary: "", winnerCode: null
            };
          })
        };
        state.seriesList.unshift(signedSeries);
        addFinanceEntry(state, "Series Pact Signed: " + signedSeries.seriesName + " (" + finalSponsorName + ")", sponsorObj.fee);
        b.pactOpen = false;
        saveState();
        renderAll();
        showToast("Official Pact Signed! +" + sponsorObj.fee + "M Sponsor Fee credited!");
      };
    }

    container.querySelectorAll(".ser-play-live").forEach((btn) => {
      btn.onclick = () => launchSeriesLiveMatch(btn.dataset.sid, Number(btn.dataset.midx));
    });
    container.querySelectorAll(".ser-quick-sim").forEach((btn) => {
      btn.onclick = () => quickSimSeriesMatch(btn.dataset.sid, Number(btn.dataset.midx));
    });
    container.querySelectorAll(".ser-del-done").forEach((btn) => {
      btn.onclick = () => {
        state.seriesList = state.seriesList.filter((s) => s.id !== btn.dataset.sid);
        saveState(); renderAll();
        showToast("Completed series archived.");
      };
    });
  }

  function simCupGroupFixtures(groups, format, hostVenues, state, getPlayingXI, recordInternationalResult) {
    groups.forEach((g) => {
      g.fixtures.forEach((f, idx) => {
        if (f.played) return;
        const st = hostVenues[idx % Math.max(1, hostVenues.length)] || state.stadiums[0];
        const res = HQ.MatchEngine.simulateMatch({
          format,
          teamA: state.countries.find((c) => c.code === f.a),
          teamB: state.countries.find((c) => c.code === f.b),
          squadA: getPlayingXI(f.a, format),
          squadB: getPlayingXI(f.b, format),
          stadium: st
        });
        recordInternationalResult(res);
        f.played = true;
        f.summary = res.summary;
        f.winner = res.winner ? res.winner.code : null;

        const rA = g.table.find((x) => x.code === f.a);
        const rB = g.table.find((x) => x.code === f.b);
        if (rA && rB) {
          rA.p++; rB.p++;
          const i1 = res.innings[0], i2 = res.innings[1];
          const aInn = i1.teamCode === f.a ? i1 : i2;
          const bInn = i1.teamCode === f.b ? i1 : i2;
          rA.rf += aInn.runs; rA.of += Math.max(1, aInn.balls / 6); rA.ra += bInn.runs; rA.oa += Math.max(1, bInn.balls / 6);
          rB.rf += bInn.runs; rB.of += Math.max(1, bInn.balls / 6); rB.ra += aInn.runs; rB.oa += Math.max(1, aInn.balls / 6);
          if (f.winner === f.a) { rA.w++; rA.pts += 2; rB.l++; }
          else { rB.w++; rB.pts += 2; rA.l++; }
          rA.nrr = Number(((rA.rf / rA.of) - (rA.ra / rA.oa)).toFixed(2));
          rB.nrr = Number(((rB.rf / rB.of) - (rB.ra / rB.oa)).toFixed(2));
        }
      });
    });
  }

  function advanceExtraCup(cupKey, state, getPlayingXI, recordInternationalResult, showToast) {
    const cup = state.tournaments[cupKey];
    if (!cup) return;
    const hostVenues = state.stadiums.filter((s) => s.countryCode === cup.hostCode);
    const venues = hostVenues.length ? hostVenues : state.stadiums.slice(0, 5);

    if (cupKey === "T20WC") {
      if (cup.stage === "GROUP_STAGE") {
        simCupGroupFixtures(cup.groups, "T20I", venues, state, getPlayingXI, recordInternationalResult);
        const q12 = [];
        cup.groups.forEach((g) => {
          const s = [...g.table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
          q12.push(s[0], s[1], s[2]);
        });
        cup.super12 = ["Super 12 — Group 1", "Super 12 — Group 2", "Super 12 — Group 3", "Super 12 — Group 4"].map((name, idx) => {
          const members = [q12[idx], q12[idx + 4], q12[idx + 8]];
          return makeGroupObj(name, members);
        });
        cup.stage = "SUPER_12";
        showToast("T20 WC Groups done! Top 12 reach Super 12.");
      } else if (cup.stage === "SUPER_12") {
        simCupGroupFixtures(cup.super12, "T20I", venues, state, getPlayingXI, recordInternationalResult);
        const top2 = cup.super12.map((g) => [...g.table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr).slice(0, 2));
        const pairs = [[top2[0][0].code, top2[1][1].code], [top2[1][0].code, top2[0][1].code], [top2[2][0].code, top2[3][1].code], [top2[3][0].code, top2[2][1].code]];
        cup.knockouts.qf = pairs.map(([a, b], i) => {
          const st = venues[(i + 1) % venues.length];
          return { a, b, stadiumId: st.id, venue: st.name + ", " + st.city, winner: null };
        });
        cup.stage = "QUARTER_FINALS";
        showToast("T20 WC Super 12 done! Quarter-Finals ready.");
      } else if (cup.stage === "QUARTER_FINALS") {
        const w = cup.knockouts.qf.map((m) => {
          if (m.winner) return m.winner;
          const st = state.stadiums.find((s) => s.id === m.stadiumId) || venues[0];
          const res = HQ.MatchEngine.simulateMatch({ format: "T20I", teamA: state.countries.find((c) => c.code === m.a), teamB: state.countries.find((c) => c.code === m.b), squadA: getPlayingXI(m.a, "T20I"), squadB: getPlayingXI(m.b, "T20I"), stadium: st });
          recordInternationalResult(res);
          m.winner = res.winner.code;
          return res.winner.code;
        });
        cup.knockouts.sf = [
          { a: w[0], b: w[2], stadiumId: venues[0].id, venue: venues[0].name + ", " + venues[0].city, winner: null },
          { a: w[1], b: w[3], stadiumId: venues[1 % venues.length].id, venue: venues[1 % venues.length].name + ", " + venues[1 % venues.length].city, winner: null }
        ];
        cup.stage = "SEMI_FINALS";
        showToast("T20 WC Semi-Finals set!");
      } else if (cup.stage === "SEMI_FINALS") {
        const w = cup.knockouts.sf.map((m) => {
          if (m.winner) return m.winner;
          const st = state.stadiums.find((s) => s.id === m.stadiumId) || venues[0];
          const res = HQ.MatchEngine.simulateMatch({ format: "T20I", teamA: state.countries.find((c) => c.code === m.a), teamB: state.countries.find((c) => c.code === m.b), squadA: getPlayingXI(m.a, "T20I"), squadB: getPlayingXI(m.b, "T20I"), stadium: st });
          recordInternationalResult(res);
          m.winner = res.winner.code;
          return res.winner.code;
        });
        cup.knockouts.final = { a: w[0], b: w[1], stadiumId: venues[0].id, venue: venues[0].name + ", " + venues[0].city, winner: null };
        cup.stage = "FINAL";
        showToast("T20 WC Final: " + w[0] + " vs " + w[1] + "!");
      } else if (cup.stage === "FINAL") {
        const f = cup.knockouts.final;
        if (f.winner) { cup.stage = "COMPLETED"; return; }
        const st = state.stadiums.find((s) => s.id === f.stadiumId) || venues[0];
        const res = HQ.MatchEngine.simulateMatch({ format: "T20I", teamA: state.countries.find((c) => c.code === f.a), teamB: state.countries.find((c) => c.code === f.b), squadA: getPlayingXI(f.a, "T20I"), squadB: getPlayingXI(f.b, "T20I"), stadium: st });
        recordInternationalResult(res);
        f.winner = res.winner.code;
        cup.champion = res.winner.name;
        cup.stage = "COMPLETED";
        awardTrophy(state, { title: "ICC T20 World Cup", category: "World Cup", format: "T20I", medal: "TROPHY", winnerCode: res.winner.code, winnerName: res.winner.name, prizeMillions: cup.prize1 || 60, details: "Host: " + cup.hostCode });
        showToast("T20 WORLD CUP CHAMPION: " + res.winner.name + "!");
      }
      return;
    }

    if (cup.stage === "GROUPS") {
      simCupGroupFixtures(cup.groups, cup.format, venues, state, getPlayingXI, recordInternationalResult);
      const topA = [...cup.groups[0].table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
      const topB = [...cup.groups[1].table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
      cup.knockouts.sf = [
        { a: topA[0].code, b: topB[1].code, stadiumId: venues[0].id, venue: venues[0].name + ", " + venues[0].city, winner: null, loser: null },
        { a: topB[0].code, b: topA[1].code, stadiumId: venues[1 % venues.length].id, venue: venues[1 % venues.length].name + ", " + venues[1 % venues.length].city, winner: null, loser: null }
      ];
      cup.stage = "SEMI_FINALS";
      showToast(cup.title + " Semi-Finals set!");
    } else if (cup.stage === "SEMI_FINALS") {
      const winners = [], losers = [];
      cup.knockouts.sf.forEach((m) => {
        if (m.winner) { winners.push(m.winner); losers.push(m.loser || (m.winner === m.a ? m.b : m.a)); return; }
        const st = state.stadiums.find((s) => s.id === m.stadiumId) || venues[0];
        const res = HQ.MatchEngine.simulateMatch({ format: cup.format, teamA: state.countries.find((c) => c.code === m.a), teamB: state.countries.find((c) => c.code === m.b), squadA: getPlayingXI(m.a, cup.format), squadB: getPlayingXI(m.b, cup.format), stadium: st });
        recordInternationalResult(res);
        m.winner = res.winner.code;
        m.loser = res.winner.code === m.a ? m.b : m.a;
        winners.push(m.winner);
        losers.push(m.loser);
      });
      if (cupKey === "OLYMPICS") {
        cup.knockouts.bronze = { a: losers[0], b: losers[1], stadiumId: venues[1 % venues.length].id, venue: venues[1 % venues.length].name + ", " + venues[1 % venues.length].city, winner: null };
      }
      cup.knockouts.final = { a: winners[0], b: winners[1], stadiumId: venues[0].id, venue: venues[0].name + ", " + venues[0].city, winner: null };
      cup.stage = "FINAL";
      showToast(cup.title + " Final: " + winners[0] + " vs " + winners[1] + "!");
    } else if (cup.stage === "FINAL") {
      if (cupKey === "OLYMPICS" && cup.knockouts.bronze && !cup.knockouts.bronze.winner) {
        const bm = cup.knockouts.bronze;
        const bst = state.stadiums.find((s) => s.id === bm.stadiumId) || venues[0];
        const bRes = HQ.MatchEngine.simulateMatch({ format: "T20I", teamA: state.countries.find((c) => c.code === bm.a), teamB: state.countries.find((c) => c.code === bm.b), squadA: getPlayingXI(bm.a, "T20I"), squadB: getPlayingXI(bm.b, "T20I"), stadium: bst });
        recordInternationalResult(bRes);
        bm.winner = bRes.winner.code;
        cup.medals.bronze = bRes.winner.name;
        if (bRes.winner.code === "ABR") {
          awardTrophy(state, { title: "Olympics Cricket Games", category: "Olympics", format: "T20I", medal: "BRONZE", winnerCode: "ABR", winnerName: "ABRISTAN", prizeMillions: cup.prize3 || 10, details: "Bronze Medal Winner" });
        }
      }

      const f = cup.knockouts.final;
      if (f.winner) { cup.stage = "COMPLETED"; return; }
      const st = state.stadiums.find((s) => s.id === f.stadiumId) || venues[0];
      const res = HQ.MatchEngine.simulateMatch({ format: cup.format, teamA: state.countries.find((c) => c.code === f.a), teamB: state.countries.find((c) => c.code === f.b), squadA: getPlayingXI(f.a, cup.format), squadB: getPlayingXI(f.b, cup.format), stadium: st });
      recordInternationalResult(res);
      f.winner = res.winner.code;
      const runnerCode = res.winner.code === f.a ? f.b : f.a;
      const runnerName = state.countries.find((c) => c.code === runnerCode)?.name || runnerCode;
      cup.champion = res.winner.name;
      cup.runnerUp = runnerName;
      cup.stage = "COMPLETED";

      if (cupKey === "OLYMPICS") {
        cup.medals.gold = res.winner.name;
        cup.medals.silver = runnerName;
        if (res.winner.code === "ABR") {
          awardTrophy(state, { title: "Olympics Cricket Games", category: "Olympics", format: "T20I", medal: "GOLD", winnerCode: "ABR", winnerName: "ABRISTAN", prizeMillions: cup.prize1 || 45, details: "Gold Medal Winner" });
        } else if (runnerCode === "ABR") {
          awardTrophy(state, { title: "Olympics Cricket Games", category: "Olympics", format: "T20I", medal: "SILVER", winnerCode: "ABR", winnerName: "ABRISTAN", prizeMillions: cup.prize2 || 20, details: "Silver Medal Winner" });
        }
        showToast("OLYMPICS GOLD: " + res.winner.name + " · SILVER: " + runnerName + " · BRONZE: " + cup.medals.bronze);
      } else {
        awardTrophy(state, { title: cup.title, category: "Tournament", format: cup.format, medal: "TROPHY", winnerCode: res.winner.code, winnerName: res.winner.name, prizeMillions: cup.prize1 || 35, details: "Runner-up: " + runnerName });
        if (runnerCode === "ABR" && cup.prize2) addFinanceEntry(state, cup.title + " Runner-up Prize", cup.prize2);
        showToast(cup.title + " CHAMPION: " + res.winner.name + "!");
      }
    }
  }

  function updateGroupRowStats(g, f, res) {
    const rA = g.table.find((x) => x.code === f.a);
    const rB = g.table.find((x) => x.code === f.b);
    if (!rA || !rB) return;
    rA.p++; rB.p++;
    const i1 = res.innings[0], i2 = res.innings[1];
    const aInn = i1.teamCode === f.a ? i1 : i2;
    const bInn = i1.teamCode === f.b ? i1 : i2;
    rA.rf += aInn.runs; rA.of += Math.max(1, aInn.balls / 6); rA.ra += bInn.runs; rA.oa += Math.max(1, bInn.balls / 6);
    rB.rf += bInn.runs; rB.of += Math.max(1, bInn.balls / 6); rB.ra += aInn.runs; rB.oa += Math.max(1, aInn.balls / 6);
    if (res.winner && res.winner.code === f.a) { rA.w++; rA.pts += 2; rB.l++; }
    else { rB.w++; rB.pts += 2; rA.l++; }
    rA.nrr = Number(((rA.rf / rA.of) - (rA.ra / rA.oa)).toFixed(2));
    rB.nrr = Number(((rB.rf / rB.of) - (rB.ra / rB.oa)).toFixed(2));
  }

  function applyMatchResultToTournament(state, ctx, res) {
    if (!ctx) return null;
    const isODIWC = ctx.cupKey === "ODIWC";
    const cup = isODIWC ? state.worldCup : (state.tournaments && state.tournaments[ctx.cupKey]);
    if (!cup) return null;

    if (ctx.stageType === "GROUP" || ctx.stageType === "SUPER12") {
      const list = ctx.stageType === "SUPER12" ? cup.super12 : cup.groups;
      const g = list && list[ctx.groupIdx];
      const f = g && g.fixtures && g.fixtures[ctx.fixIdx];
      if (f && !f.played) {
        f.played = true;
        f.summary = res.summary;
        f.winner = res.winner ? res.winner.code : null;
        updateGroupRowStats(g, f, res);
      }
      return { stageReady: list.every((gr) => gr.fixtures.every((fx) => fx.played)) };
    }

    if (ctx.stageType === "KO") {
      const rnd = ctx.koRound;
      let m = null;
      if (rnd === "qf") m = cup.knockouts.qf && cup.knockouts.qf[ctx.koIdx];
      else if (rnd === "sf") m = cup.knockouts.sf && cup.knockouts.sf[ctx.koIdx];
      else if (rnd === "bronze") m = cup.knockouts.bronze;
      else if (rnd === "final") m = cup.knockouts.final;
      if (!m || m.winner) return null;

      m.winner = res.winner ? res.winner.code : m.a;
      m.summary = res.summary;
      if (rnd === "sf") m.loser = m.winner === m.a ? m.b : m.a;

      if (rnd === "bronze" && ctx.cupKey === "OLYMPICS") {
        cup.medals.bronze = res.winner.name;
        if (res.winner.code === "ABR") {
          awardTrophy(state, { title: "Olympics Cricket Games", category: "Olympics", format: "T20I", medal: "BRONZE", winnerCode: "ABR", winnerName: "ABRISTAN", prizeMillions: cup.prize3 || 10, details: "Bronze Medal Winner" });
        }
      }

      if (rnd === "final") {
        const runnerCode = m.winner === m.a ? m.b : m.a;
        const runnerName = state.countries.find((c) => c.code === runnerCode)?.name || runnerCode;
        cup.champion = res.winner.name;
        cup.runnerUp = runnerName;
        cup.stage = "COMPLETED";
        if (ctx.cupKey === "OLYMPICS") {
          cup.medals.gold = res.winner.name;
          cup.medals.silver = runnerName;
          if (res.winner.code === "ABR") {
            awardTrophy(state, { title: "Olympics Cricket Games", category: "Olympics", format: "T20I", medal: "GOLD", winnerCode: "ABR", winnerName: "ABRISTAN", prizeMillions: cup.prize1 || 45, details: "Gold Medal Winner" });
          } else if (runnerCode === "ABR") {
            awardTrophy(state, { title: "Olympics Cricket Games", category: "Olympics", format: "T20I", medal: "SILVER", winnerCode: "ABR", winnerName: "ABRISTAN", prizeMillions: cup.prize2 || 20, details: "Silver Medal Winner" });
          }
        } else {
          const tTitle = isODIWC ? ("ICC " + cup.format + " World Cup") : (cup.title || ctx.cupKey);
          awardTrophy(state, {
            title: tTitle, category: isODIWC ? "World Cup" : "Tournament", format: cup.format,
            medal: "TROPHY", winnerCode: m.winner, winnerName: res.winner.name,
            prizeMillions: isODIWC ? 80 : (cup.prize1 || 35), details: "Runner-up: " + runnerName
          });
          if (runnerCode === "ABR" && (cup.prize2 || 0) > 0) {
            addFinanceEntry(state, tTitle + " Runner-up Prize", cup.prize2);
          }
        }
        return { champion: res.winner.name };
      }
      return { koUpdated: true };
    }
    return null;
  }

  function simOtherMatchesOnly(groups, format, hostVenues, state, getPlayingXI, recordInternationalResult) {
    let cnt = 0;
    groups.forEach((g) => {
      g.fixtures.forEach((f, idx) => {
        if (f.played || f.a === "ABR" || f.b === "ABR") return;
        const st = hostVenues[idx % Math.max(1, hostVenues.length)] || state.stadiums[0];
        const res = HQ.MatchEngine.simulateMatch({
          format,
          teamA: state.countries.find((c) => c.code === f.a),
          teamB: state.countries.find((c) => c.code === f.b),
          squadA: getPlayingXI(f.a, format),
          squadB: getPlayingXI(f.b, format),
          stadium: st
        });
        recordInternationalResult(res);
        f.played = true;
        f.summary = res.summary;
        f.winner = res.winner ? res.winner.code : null;
        updateGroupRowStats(g, f, res);
        cnt++;
      });
    });
    return cnt;
  }

  function promoteStageIfAllPlayed(cupKey, cup, venues, state, showToast) {
    if (cupKey === "T20WC") {
      if (cup.stage === "GROUP_STAGE" && cup.groups.every((g) => g.fixtures.every((f) => f.played))) {
        const q12 = [];
        cup.groups.forEach((g) => {
          const s = [...g.table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
          q12.push(s[0], s[1], s[2]);
        });
        cup.super12 = ["Super 12 — Group 1", "Super 12 — Group 2", "Super 12 — Group 3", "Super 12 — Group 4"].map((name, idx) => makeGroupObj(name, [q12[idx], q12[idx + 4], q12[idx + 8]]));
        cup.stage = "SUPER_12";
        showToast("Group Stage complete! Top 12 reach Super 12.");
        return true;
      }
      if (cup.stage === "SUPER_12" && cup.super12.every((g) => g.fixtures.every((f) => f.played))) {
        const top2 = cup.super12.map((g) => [...g.table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr).slice(0, 2));
        const pairs = [[top2[0][0].code, top2[1][1].code], [top2[1][0].code, top2[0][1].code], [top2[2][0].code, top2[3][1].code], [top2[3][0].code, top2[2][1].code]];
        cup.knockouts.qf = pairs.map(([a, b], i) => {
          const st = venues[(i + 1) % venues.length];
          return { a, b, stadiumId: st.id, venue: st.name + ", " + st.city, winner: null };
        });
        cup.stage = "QUARTER_FINALS";
        showToast("Super 12 complete! Quarter-Finals unlocked.");
        return true;
      }
      if (cup.stage === "QUARTER_FINALS" && cup.knockouts.qf.every((m) => !!m.winner)) {
        const w = cup.knockouts.qf.map((m) => m.winner);
        cup.knockouts.sf = [
          { a: w[0], b: w[2], stadiumId: venues[0].id, venue: venues[0].name + ", " + venues[0].city, winner: null },
          { a: w[1], b: w[3], stadiumId: venues[1 % venues.length].id, venue: venues[1 % venues.length].name + ", " + venues[1 % venues.length].city, winner: null }
        ];
        cup.stage = "SEMI_FINALS";
        showToast("Quarter-Finals complete! Semi-Finals set.");
        return true;
      }
      if (cup.stage === "SEMI_FINALS" && cup.knockouts.sf.every((m) => !!m.winner)) {
        const w = cup.knockouts.sf.map((m) => m.winner);
        cup.knockouts.final = { a: w[0], b: w[1], stadiumId: venues[0].id, venue: venues[0].name + ", " + venues[0].city, winner: null };
        cup.stage = "FINAL";
        showToast("Grand Final unlocked: " + w[0] + " vs " + w[1] + "!");
        return true;
      }
      return false;
    }

    if (cup.stage === "GROUPS" && cup.groups.every((g) => g.fixtures.every((f) => f.played))) {
      const topA = [...cup.groups[0].table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
      const topB = [...cup.groups[1].table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
      cup.knockouts.sf = [
        { a: topA[0].code, b: topB[1].code, stadiumId: venues[0].id, venue: venues[0].name + ", " + venues[0].city, winner: null, loser: null },
        { a: topB[0].code, b: topA[1].code, stadiumId: venues[1 % venues.length].id, venue: venues[1 % venues.length].name + ", " + venues[1 % venues.length].city, winner: null, loser: null }
      ];
      cup.stage = "SEMI_FINALS";
      showToast(cup.title + " Semi-Finals unlocked!");
      return true;
    }
    if (cup.stage === "SEMI_FINALS" && cup.knockouts.sf.every((m) => !!m.winner)) {
      const w = cup.knockouts.sf.map((m) => m.winner);
      const l = cup.knockouts.sf.map((m) => m.loser || (m.winner === m.a ? m.b : m.a));
      if (cupKey === "OLYMPICS") {
        cup.knockouts.bronze = { a: l[0], b: l[1], stadiumId: venues[1 % venues.length].id, venue: venues[1 % venues.length].name + ", " + venues[1 % venues.length].city, winner: null };
      }
      cup.knockouts.final = { a: w[0], b: w[1], stadiumId: venues[0].id, venue: venues[0].name + ", " + venues[0].city, winner: null };
      cup.stage = "FINAL";
      showToast(cup.title + " Final unlocked!");
      return true;
    }
    return false;
  }

  function buildAbrFixtureRowsHTML({ cupKey, cup, venues, state }) {
    const stageType = (cup.stage === "SUPER_12") ? "SUPER12" : ((cup.stage === "GROUP_STAGE" || cup.stage === "GROUPS") ? "GROUP" : "KO");
    if (stageType === "GROUP" || stageType === "SUPER12") {
      const list = stageType === "SUPER12" ? cup.super12 : cup.groups;
      const rows = [];
      let pendingAbr = 0;
      let pendingAI = 0;
      list.forEach((g, gIdx) => {
        g.fixtures.forEach((f, fIdx) => {
          const isAbr = (f.a === "ABR" || f.b === "ABR");
          if (!f.played && isAbr) pendingAbr++;
          if (!f.played && !isAbr) pendingAI++;
          if (!isAbr) return;
          const st = venues[fIdx % Math.max(1, venues.length)] || state.stadiums[0];
          rows.push(
            "<div class=\"ser-fix-row " + (f.played ? "done" : "next") + "\">"
            + "<div><span class=\"gold\" style=\"font-size:0.71rem;font-weight:800;\">" + g.name + "</span> · <b>" + f.a + " vs " + f.b + "</b>"
            + "<div class=\"muted\" style=\"font-size:0.68rem;\">" + st.name + ", " + st.city + (f.played ? (" · <b class=\"green\">" + (f.summary || ("Winner: " + f.winner)) + "</b>") : "") + "</div></div>"
            + (!f.played
                ? "<div style=\"display:flex;gap:5px;flex-shrink:0;\">"
                  + "<button class=\"btn btn-gold btn-sm t-play-live\" data-ck=\"" + cupKey + "\" data-st=\"" + stageType + "\" data-gi=\"" + gIdx + "\" data-fi=\"" + fIdx + "\" data-sid=\"" + st.id + "\" type=\"button\">Play Live</button>"
                  + "<button class=\"btn btn-sm t-quick-sim\" data-ck=\"" + cupKey + "\" data-st=\"" + stageType + "\" data-gi=\"" + gIdx + "\" data-fi=\"" + fIdx + "\" data-sid=\"" + st.id + "\" type=\"button\">Quick Sim</button>"
                  + "</div>"
                : "<span class=\"green\" style=\"font-size:0.7rem;font-weight:800;\">Done</span>")
            + "</div>"
          );
        });
      });
      const note = rows.length
        ? rows.join("")
        : "<div class=\"muted\" style=\"font-size:0.76rem;\">Is stage me ABRISTAN ka koi match nahi hai (ya qualify nahi hua).</div>";
      return "<div class=\"card\"><div class=\"section-title\"><span>ABRISTAN Live Fixtures (" + cup.stage + ")</span>"
        + "<span class=\"muted\" style=\"font-size:0.7rem;\">ABR Pending: <b>" + pendingAbr + "</b> · AI Pending: <b>" + pendingAI + "</b></span></div>"
        + "<div class=\"ser-fix-list\">" + note + "</div></div>";
    }

    // Knockouts
    const koRows = [];
    const addKo = (label, roundKey, m, idx) => {
      if (!m) return;
      const isAbr = (m.a === "ABR" || m.b === "ABR");
      koRows.push(
        "<div class=\"ser-fix-row " + (m.winner ? "done" : (isAbr ? "next" : "")) + "\">"
        + "<div><span class=\"gold\" style=\"font-size:0.72rem;font-weight:800;\">" + label + "</span> · <b>" + m.a + " vs " + m.b + "</b>"
        + "<div class=\"muted\" style=\"font-size:0.68rem;\">" + m.venue + (m.winner ? (" · <b class=\"green\">Winner: " + m.winner + "</b>") : "") + "</div></div>"
        + (!m.winner
            ? "<div style=\"display:flex;gap:5px;flex-shrink:0;\">"
              + (isAbr ? "<button class=\"btn btn-gold btn-sm t-play-live\" data-ck=\"" + cupKey + "\" data-st=\"KO\" data-kr=\"" + roundKey + "\" data-ki=\"" + idx + "\" data-sid=\"" + (m.stadiumId || venues[0].id) + "\" type=\"button\">Play Live</button>" : "")
              + "<button class=\"btn btn-sm t-quick-sim\" data-ck=\"" + cupKey + "\" data-st=\"KO\" data-kr=\"" + roundKey + "\" data-ki=\"" + idx + "\" data-sid=\"" + (m.stadiumId || venues[0].id) + "\" type=\"button\">Quick Sim</button>"
              + "</div>"
            : "<span class=\"green\" style=\"font-size:0.7rem;font-weight:800;\">Done</span>")
        + "</div>"
      );
    };

    if (cup.stage === "QUARTER_FINALS") (cup.knockouts.qf || []).forEach((m, i) => addKo("QF" + (i + 1), "qf", m, i));
    else if (cup.stage === "SEMI_FINALS") (cup.knockouts.sf || []).forEach((m, i) => addKo("SF" + (i + 1), "sf", m, i));
    else if (cup.stage === "FINAL") {
      if (cup.knockouts.bronze) addKo("BRONZE MEDAL", "bronze", cup.knockouts.bronze, 0);
      if (cup.knockouts.final) addKo(cupKey === "OLYMPICS" ? "GOLD MEDAL FINAL" : "GRAND FINAL", "final", cup.knockouts.final, 0);
    }

    if (!koRows.length) return "";
    return "<div class=\"card\"><div class=\"section-title\"><span>Knockout Fixtures (Play Live ya Quick Sim)</span></div>"
      + "<div class=\"ser-fix-list\">" + koRows.join("") + "</div></div>";
  }

  function renderExtraTournamentPanel({ state, cupKey, getPlayingXI, recordInternationalResult, saveState, renderAll, launchTournamentLiveMatch, quickSimTournamentMatch, showToast }) {
    ensureV14State(state);
    const box = document.getElementById("extraTournamentBox");
    if (!box) return;
    const cup = state.tournaments[cupKey];
    if (!cup) return;

    const hostVenues = state.stadiums.filter((s) => s.countryCode === cup.hostCode);
    const venues = hostVenues.length ? hostVenues : state.stadiums.slice(0, 5);
    const hostOpts = state.countries.map((c) => "<option value=\"" + c.code + "\"" + (c.code === cup.hostCode ? " selected" : "") + ">" + c.name + "</option>").join("");

    let extraOptionHtml = "";
    if (cupKey === "ASSOCIATE") {
      extraOptionHtml = "<div class=\"field\"><label>Cup Format</label><select id=\"extCupFmt\">"
        + "<option value=\"ODI\"" + (cup.format === "ODI" ? " selected" : "") + ">ODI (50 Overs)</option>"
        + "<option value=\"T20I\"" + (cup.format === "T20I" ? " selected" : "") + ">T20I (20 Overs)</option></select></div>";
    } else if (cupKey === "CHAMPIONS") {
      extraOptionHtml = "<div class=\"field\"><label>ABRISTAN Entry</label><select id=\"extCupAbr\">"
        + "<option value=\"YES\"" + (cup.includeAbr !== false ? " selected" : "") + ">Include ABRISTAN (Host/Wildcard)</option>"
        + "<option value=\"NO\"" + (cup.includeAbr === false ? " selected" : "") + ">Strict Top 8 ODI Only</option></select></div>";
    }

    const renderGroupCards = (groups, qualCount) => "<div class=\"wc-groups\">" + groups.map((g) => {
      const sorted = [...g.table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
      return "<div class=\"wc-group\"><h4>" + g.name + "</h4><div class=\"table-wrap\"><table><thead><tr><th>Team</th><th>P</th><th>W</th><th>Pts</th><th>NRR</th></tr></thead><tbody>"
        + sorted.map((t, i) => "<tr class=\"" + (t.isUser ? "user-row" : (i < qualCount ? "qual-row" : "")) + "\"><td>" + (HQ.Flags ? HQ.Flags.flagImgHTML(t.code, 16) : "") + " <b>" + t.code + "</b></td><td>" + t.p + "</td><td>" + t.w + "</td><td><b>" + t.pts + "</b></td><td>" + t.nrr.toFixed(2) + "</td></tr>").join("")
        + "</tbody></table></div></div>";
    }).join("") + "</div>";

    const fixturesCardHtml = cup.stage !== "COMPLETED" ? buildAbrFixtureRowsHTML({ cupKey, cup, venues, state }) : "";

    let koSummaryHtml = "";
    if (cupKey === "T20WC") {
      if (cup.super12 && cup.super12.length) koSummaryHtml += "<div class=\"card\"><div class=\"section-title\"><span>Super 12 Standings (Top 2 per Group -> QF)</span></div>" + renderGroupCards(cup.super12, 2) + "</div>";
      if (cup.knockouts.final && cup.knockouts.final.winner) {
        koSummaryHtml += "<div class=\"card\" style=\"text-align:center;\"><b class=\"gold\">CHAMPION: " + cup.champion + "</b></div>";
      }
    } else if (cup.stage === "COMPLETED") {
      koSummaryHtml = "<div class=\"card\" style=\"text-align:center;\"><b class=\"gold\">"
        + (cupKey === "OLYMPICS"
            ? ("GOLD: " + cup.medals.gold + " · SILVER: " + cup.medals.silver + " · BRONZE: " + cup.medals.bronze)
            : ("CHAMPION: " + cup.champion + " (Runner-Up: " + (cup.runnerUp || "-") + ")"))
        + "</b></div>";
    }

    const isGroupPhase = (cup.stage === "GROUP_STAGE" || cup.stage === "GROUPS" || cup.stage === "SUPER_12");
    const activeGroupList = cup.stage === "SUPER_12" ? cup.super12 : cup.groups;
    const allStageDone = isGroupPhase
      ? activeGroupList.every((g) => g.fixtures.every((f) => f.played))
      : (cup.stage === "QUARTER_FINALS" ? cup.knockouts.qf.every((m) => !!m.winner)
         : cup.stage === "SEMI_FINALS" ? cup.knockouts.sf.every((m) => !!m.winner) : false);

    const qualPerGroup = cupKey === "T20WC" ? 3 : 2;
    const prizeNote = cupKey === "OLYMPICS"
      ? ("Gold: " + cup.prize1 + "M · Silver: " + cup.prize2 + "M · Bronze: " + cup.prize3 + "M Dinar")
      : ("1st Prize: " + cup.prize1 + "M · 2nd Prize: " + cup.prize2 + "M Dinar");

    box.innerHTML = "<div class=\"card\">"
      + "<div class=\"section-title\"><span>" + cup.title + "</span><span class=\"gold\" style=\"font-size:0.74rem;\">Stage: " + cup.stage + " · " + prizeNote + "</span></div>"
      + "<div class=\"form-grid\">"
      + "<div class=\"field\"><label>Host Country</label><select id=\"extCupHost\">" + hostOpts + "</select></div>"
      + extraOptionHtml + "</div>"
      + "<div style=\"display:flex;gap:7px;flex-wrap:wrap;\">"
      + (allStageDone && cup.stage !== "FINAL" && cup.stage !== "COMPLETED"
          ? "<button class=\"btn btn-green\" id=\"btnPromoteExtraCup\" type=\"button\">Advance to Next Stage</button>" : "")
      + (isGroupPhase ? "<button class=\"btn btn-primary btn-sm\" id=\"btnSimAiOnlyExtra\" type=\"button\">Sim AI Matches Only</button>" : "")
      + "<button class=\"btn btn-gold btn-sm\" id=\"btnAdvanceExtraCup\" type=\"button\"" + (cup.stage === "COMPLETED" ? " disabled" : "") + ">" + (cup.stage === "COMPLETED" ? "Completed" : "Sim Entire Stage") + "</button>"
      + "<button class=\"btn btn-sm\" id=\"btnResetExtraCup\" type=\"button\">New Edition / Redraw</button>"
      + "</div></div>"
      + fixturesCardHtml
      + "<div class=\"card\"><div class=\"section-title\"><span>Group Stage Standings (Top " + qualPerGroup + " Qualify)</span></div>" + renderGroupCards(cup.groups, qualPerGroup) + "</div>"
      + koSummaryHtml;

    const rebuild = () => {
      const hCode = document.getElementById("extCupHost").value;
      const fmtEl = document.getElementById("extCupFmt");
      const abrEl = document.getElementById("extCupAbr");
      state.tournaments[cupKey] = createCupState(cupKey, state.countries, hCode, {
        format: fmtEl ? fmtEl.value : undefined,
        includeAbr: abrEl ? (abrEl.value === "YES") : true
      });
      saveState(); renderAll();
      showToast("New " + state.tournaments[cupKey].title + " drawn!");
    };

    document.getElementById("extCupHost").onchange = rebuild;
    const fEl = document.getElementById("extCupFmt");
    if (fEl) fEl.onchange = rebuild;
    const aEl = document.getElementById("extCupAbr");
    if (aEl) aEl.onchange = rebuild;
    document.getElementById("btnResetExtraCup").onclick = rebuild;

    const btnProm = document.getElementById("btnPromoteExtraCup");
    if (btnProm) {
      btnProm.onclick = () => {
        promoteStageIfAllPlayed(cupKey, cup, venues, state, showToast);
        saveState(); renderAll();
      };
    }

    const btnSimAI = document.getElementById("btnSimAiOnlyExtra");
    if (btnSimAI) {
      btnSimAI.onclick = () => {
        const cnt = simOtherMatchesOnly(activeGroupList, cup.format, venues, state, getPlayingXI, recordInternationalResult);
        promoteStageIfAllPlayed(cupKey, cup, venues, state, showToast);
        saveState(); renderAll();
        showToast(cnt + " AI matches simulated! Ab apne ABRISTAN matches Play Live karein.");
      };
    }

    document.getElementById("btnAdvanceExtraCup").onclick = () => {
      advanceExtraCup(cupKey, state, getPlayingXI, recordInternationalResult, showToast);
      saveState(); renderAll();
    };

    box.querySelectorAll(".t-play-live").forEach((btn) => {
      btn.onclick = () => {
        if (launchTournamentLiveMatch) {
          launchTournamentLiveMatch({
            cupKey: btn.dataset.ck,
            stageType: btn.dataset.st,
            groupIdx: btn.dataset.gi !== undefined ? Number(btn.dataset.gi) : -1,
            fixIdx: btn.dataset.fi !== undefined ? Number(btn.dataset.fi) : -1,
            koRound: btn.dataset.kr || "",
            koIdx: btn.dataset.ki !== undefined ? Number(btn.dataset.ki) : -1,
            stadiumId: btn.dataset.sid || ""
          });
        }
      };
    });

    box.querySelectorAll(".t-quick-sim").forEach((btn) => {
      btn.onclick = () => {
        if (quickSimTournamentMatch) {
          quickSimTournamentMatch({
            cupKey: btn.dataset.ck,
            stageType: btn.dataset.st,
            groupIdx: btn.dataset.gi !== undefined ? Number(btn.dataset.gi) : -1,
            fixIdx: btn.dataset.fi !== undefined ? Number(btn.dataset.fi) : -1,
            koRound: btn.dataset.kr || "",
            koIdx: btn.dataset.ki !== undefined ? Number(btn.dataset.ki) : -1,
            stadiumId: btn.dataset.sid || ""
          });
        }
      };
    });
  }

  window.AbristanHQ.TournamentsSeries = {
    SPONSORS,
    ensureV14State,
    addFinanceEntry,
    awardTrophy,
    createCupState,
    computeSeriesStandings,
    applyMatchResultToSeries,
    applyMatchResultToTournament,
    simOtherMatchesOnly,
    promoteStageIfAllPlayed,
    buildAbrFixtureRowsHTML,
    updateGroupRowStats,
    renderHQOffice,
    renderSeriesTab,
    renderExtraTournamentPanel
  };
})();
