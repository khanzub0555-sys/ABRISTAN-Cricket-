// File: app.js (Place in same root folder as index.html)
(function () {
  const HQ = window.AbristanHQ;
  const DB = HQ.AssetDB;
  const Engine = HQ.MatchEngine;
  const STATE_KEY = "abristan_hq_full_state_v2";

  function getDefaultState() {
    const countries = JSON.parse(JSON.stringify(HQ.DEFAULT_COUNTRIES));
    return {
      fundMillions: 555,
      activeKitFormat: "ODI",
      activeMatchFormat: "ODI",
      activeRankingFormat: "ODI",
      activeRegionFilter: "All",
      excludedCountry: "HKG",
      squad: JSON.parse(JSON.stringify(HQ.DEFAULT_SQUAD)),
      countries,
      worldCup: Engine.createWorldCupState(countries, "HKG", "ODI"),
      aclTeams: JSON.parse(JSON.stringify(HQ.ACL_TEAMS)),
      aclChampion: null,
      records: {
        totalMatches: 0,
        abristanWins: 0,
        highestScore: { player: "Shaan Khan", runs: 142, format: "ODI" },
        history: []
      },
      lastMatch: null
    };
  }

  let state = loadState();
  let editingPlayerId = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (!raw) return getDefaultState();
      const parsed = JSON.parse(raw);
      const def = getDefaultState();
      return {
        ...def,
        ...parsed,
        records: { ...def.records, ...(parsed.records || {}) }
      };
    } catch {
      return getDefaultState();
    }
  }

  function saveState() {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
    updateHeaderKPIs();
  }

  function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.style.display = "block";
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => { t.style.display = "none"; }, 2500);
  }

  async function updateHeaderKPIs() {
    document.getElementById("headerFund").textContent = `${state.fundMillions}M Dinar`;
    const logo = await DB.get(DB.kitKey(state.activeKitFormat, "boardLogo"))
      || await DB.get(DB.kitKey("ODI", "boardLogo"))
      || await DB.get(DB.kitKey("TEST", "boardLogo"));
    const box = document.getElementById("headerBoardLogo");
    box.innerHTML = logo ? `<img src="${logo}" alt="ACB" />` : "ACB";
  }

  // ==================== TAB 1: HQ & LIVE MATCH CENTER ====================
  function renderHQTab() {
    const oppSel = document.getElementById("matchOpponent");
    const venSel = document.getElementById("matchVenue");
    const fmtSel = document.getElementById("matchFormat");
    fmtSel.value = state.activeMatchFormat;

    if (!oppSel.options.length) {
      state.countries.filter((c) => c.code !== "ABR").forEach((c) => {
        const opt = document.createElement("option");
        opt.value = c.code;
        opt.textContent = `${c.name} (${c.code})`;
        oppSel.appendChild(opt);
      });
    }
    if (!venSel.options.length) {
      HQ.ABRISTAN_STADIUMS.forEach((s) => {
        const opt = document.createElement("option");
        opt.value = s.id;
        opt.textContent = `${s.name} — ${s.city} (${s.region})`;
        venSel.appendChild(opt);
      });
    }

    const xiCount = state.squad.filter((p) => p.inXI).length;
    const cap = state.squad.find((p) => p.isCaptain);
    document.getElementById("kpiFund").textContent = `${state.fundMillions}M`;
    document.getElementById("kpiMatches").textContent = `${state.records.totalMatches}`;
    document.getElementById("kpiWins").textContent = `${state.records.abristanWins}`;
    document.getElementById("kpiXI").textContent = `${xiCount}/11`;
    document.getElementById("kpiCaptain").textContent = cap ? `${cap.jerseyName} #${cap.jerseyNumber}` : "Select Capt";

    renderMatchResult();
  }

  async function renderMatchResult() {
    const container = document.getElementById("liveMatchContainer");
    const m = state.lastMatch;
    if (!m) {
      container.innerHTML = `<div class="muted" style="text-align:center;padding:18px;">Upar Format, Opponent aur Official ABRISTAN Stadium select karke <b>Play Match</b> dabayein.</div>`;
      return;
    }

    const kitThumbs = [];
    for (const slot of ["flag", "boardLogo", "jersey", "helmet", "bat", "ball"]) {
      const img = await DB.get(DB.kitKey(m.format, slot));
      if (img) kitThumbs.push(`<div class="sb-kit-thumb" title="${m.format} ${slot}"><img src="${img}" /></div>`);
    }

    const innHtml = m.innings.map((inn, idx) => `
      <div style="margin-bottom:10px;">
        <div style="font-size:0.82rem;font-weight:700;color:var(--gold);margin-bottom:5px;">
          Innings ${idx + 1}: ${inn.team} — ${inn.runs}/${inn.wickets} (${inn.oversText} ov)
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr></thead>
            <tbody>
              ${inn.batters.filter((b) => b.balls > 0 || b.out).map((b) => `
                <tr>
                  <td>${b.name}${b.out ? "" : "*"}</td>
                  <td><b>${b.runs}</b></td>
                  <td>${b.balls}</td>
                  <td>${b.fours}</td>
                  <td>${b.sixes}</td>
                  <td>${b.balls ? ((b.runs / b.balls) * 100).toFixed(1) : "0.0"}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `).join("");

    const comm = (m.innings[m.innings.length - 1]?.commentary || []).map((c) => `
      <div class="comm-line ${c.type || ""}">${c.text}</div>
    `).join("");

    container.innerHTML = `
      <div class="scoreboard">
        <div class="sb-top">
          <span><b>${m.format} INTERNATIONAL</b> · ${m.stadium.name} (${m.stadium.city})</span>
          <span class="gold"><b>${m.summary}</b></span>
        </div>
        <div class="sb-teams">
          <div>
            <div style="font-weight:800;">${m.innings[0].team}</div>
            <div class="sb-score">${m.innings[0].runs}/${m.innings[0].wickets}</div>
            <div class="sb-meta">${m.innings[0].oversText} ov</div>
          </div>
          <div style="font-weight:800;color:var(--muted);">VS</div>
          <div>
            <div style="font-weight:800;">${m.innings[1].team}</div>
            <div class="sb-score">${m.innings[1].runs}/${m.innings[1].wickets}</div>
            <div class="sb-meta">${m.innings[1].oversText} ov</div>
          </div>
        </div>
        <div style="text-align:center;font-size:0.75rem;color:#cbd5e1;margin-top:8px;">
          ${m.toss} · Player of the Match: <b class="gold">${m.motm}</b>
        </div>
        ${kitThumbs.length ? `<div class="sb-kit-row">${kitThumbs.join("")}</div>` : ""}
      </div>
      <div class="commentary-box">${comm || "<div class='muted'>Match completed.</div>"}</div>
      ${innHtml}
    `;
  }

  function runQuickMatch() {
    const fmt = document.getElementById("matchFormat").value;
    const oppCode = document.getElementById("matchOpponent").value;
    const venId = document.getElementById("matchVenue").value;
    state.activeMatchFormat = fmt;

    const abr = state.countries.find((c) => c.code === "ABR");
    const opp = state.countries.find((c) => c.code === oppCode);
    const stadium = HQ.ABRISTAN_STADIUMS.find((s) => s.id === venId) || HQ.ABRISTAN_STADIUMS[0];
    let xi = state.squad.filter((p) => p.inXI);
    if (xi.length < 11) xi = state.squad.slice(0, 11);

    const res = Engine.simulateMatch({ format: fmt, teamA: abr, teamB: opp, stadium, abristanXI: xi });
    state.lastMatch = res;
    state.records.totalMatches += 1;

    if (res.winner && res.winner.code === "ABR") {
      state.records.abristanWins += 1;
      state.fundMillions += 12;
      abr.ratings[fmt] = Math.min(300, abr.ratings[fmt] + 2);
      opp.ratings[fmt] = Math.max(25, opp.ratings[fmt] - 1);
    } else if (res.winner) {
      state.fundMillions += 4;
      opp.ratings[fmt] = Math.min(300, opp.ratings[fmt] + 2);
      abr.ratings[fmt] = Math.max(40, abr.ratings[fmt] - 1);
    }

    // Update ABRISTAN player career stats
    res.innings.filter((i) => i.team === "ABRISTAN").forEach((inn) => {
      inn.batters.forEach((b) => {
        const sp = state.squad.find((p) => p.id === b.id);
        if (sp) {
          sp.stats.matches += 1;
          sp.stats.runs += b.runs;
          if (b.runs > sp.stats.highScore) sp.stats.highScore = b.runs;
          if (b.runs > state.records.highestScore.runs) {
            state.records.highestScore = { player: sp.fullName, runs: b.runs, format: fmt };
          }
        }
      });
    });

    state.records.history.unshift({
      date: new Date().toLocaleDateString(),
      format: fmt,
      match: `ABRISTAN vs ${opp.name}`,
      venue: stadium.city,
      result: res.summary
    });
    state.records.history = state.records.history.slice(0, 30);

    saveState();
    renderHQTab();
    renderMoreTab();
    showToast(res.summary);
  }

  // ==================== TAB 2: 24-TEAM WORLD CUP (FROM 25 NATIONS) ====================
  function renderWorldCupTab() {
    const sel = document.getElementById("excludeSelect");
    if (!sel.options.length) {
      state.countries.filter((c) => !c.isHost).forEach((c) => {
        const opt = document.createElement("option");
        opt.value = c.code;
        opt.textContent = `${c.name} (${c.code})`;
        sel.appendChild(opt);
      });
    }
    sel.value = state.excludedCountry;

    const cGrid = document.getElementById("countriesGrid");
    cGrid.innerHTML = "";
    state.countries.forEach((c, idx) => {
      const isEx = c.code === state.excludedCountry;
      const chip = document.createElement("div");
      chip.className = "country-chip" + (c.isHost ? " host" : "") + (isEx ? " excluded" : "");
      chip.innerHTML = `
        <span><b>#${idx + 1}</b> ${c.name}</span>
        <span style="font-size:0.66rem;color:${c.isHost ? "var(--gold)" : isEx ? "var(--red)" : "var(--muted)"};">
          ${c.isHost ? "HOST" : isEx ? "OUT" : c.code}
        </span>
      `;
      cGrid.appendChild(chip);
    });

    const wc = state.worldCup;
    document.getElementById("wcStageBadge").textContent = `Stage: ${wc.stage} (${wc.format})`;

    const gGrid = document.getElementById("wcGroupsGrid");
    gGrid.innerHTML = "";
    wc.groups.forEach((g) => {
      const sorted = [...g.table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
      const card = document.createElement("div");
      card.className = "group-card";
      card.innerHTML = `
        <h4>${g.name}</h4>
        <table>
          <thead><tr><th>Team</th><th>P</th><th>W</th><th>Pts</th><th>NRR</th></tr></thead>
          <tbody>
            ${sorted.map((t, i) => `
              <tr class="${t.isHost ? "host-row" : ""}">
                <td>${i + 1}. <b style="${t.isHost ? "color:var(--gold);" : ""}">${t.code}</b></td>
                <td>${t.p}</td>
                <td>${t.w}</td>
                <td><b>${t.pts}</b></td>
                <td>${t.nrr >= 0 ? "+" : ""}${t.nrr.toFixed(2)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
      gGrid.appendChild(card);
    });

    const koBox = document.getElementById("wcKnockoutsBox");
    if (wc.stage === "GROUPS") {
      koBox.innerHTML = `<div class="muted">Group stage matches simulate karein — Top 2 har group se (12) + 4 best 3rd-place teams Round of 16 me jayengi.</div>`;
    } else {
      const renderRound = (title, list) => !list || !list.length ? "" : `
        <div style="margin-top:10px;">
          <b class="gold">${title}</b>
          <div class="ko-grid">
            ${list.map((m) => `
              <div class="ko-match">
                <div><b>${m.a}</b> vs <b>${m.b}</b></div>
                <div class="muted" style="margin-top:3px;">${m.venue}</div>
                <div class="green" style="margin-top:4px;font-weight:700;">${m.winner ? "Winner: " + m.winner : "Upcoming"}</div>
              </div>
            `).join("")}
          </div>
        </div>
      `;
      koBox.innerHTML = `
        ${wc.champion ? `<div style="background:var(--gold-soft);border:1px solid var(--gold);padding:12px;border-radius:10px;text-align:center;font-weight:800;color:var(--gold);margin-bottom:10px;">WORLD CUP CHAMPION: ${wc.champion}</div>` : ""}
        ${renderRound("Round of 16", wc.knockouts.r16)}
        ${renderRound("Quarter-Finals (Official Venues)", wc.knockouts.qf)}
        ${renderRound("Semi-Finals (Madinat-Ul-Fatah & Saba)", wc.knockouts.sf)}
        ${wc.knockouts.final ? renderRound("Grand Final (Sultan-e-Samayun Stadium)", [wc.knockouts.final]) : ""}
      `;
    }
  }

  function playWCMatch(codeA, codeB, fmt, stadium) {
    const teamA = state.countries.find((c) => c.code === codeA);
    const teamB = state.countries.find((c) => c.code === codeB);
    let xi = state.squad.filter((p) => p.inXI);
    if (xi.length < 11) xi = state.squad.slice(0, 11);
    return Engine.simulateMatch({ format: fmt, teamA, teamB, stadium, abristanXI: xi });
  }

  function advanceWorldCup() {
    const wc = state.worldCup;
    if (wc.stage === "GROUPS") {
      wc.groups.forEach((g, gIdx) => {
        g.fixtures.forEach((f, fIdx) => {
          if (f.played) return;
          const st = HQ.ABRISTAN_STADIUMS[(gIdx * 2 + fIdx) % HQ.ABRISTAN_STADIUMS.length];
          const res = playWCMatch(f.a, f.b, wc.format, st);
          f.played = true;
          f.result = res.summary;

          const rowA = g.table.find((x) => x.code === f.a);
          const rowB = g.table.find((x) => x.code === f.b);
          const innA = res.innings.find((i) => i.team === state.countries.find((c) => c.code === f.a).name) || res.innings[0];
          const innB = res.innings.find((i) => i.team === state.countries.find((c) => c.code === f.b).name) || res.innings[1];

          rowA.p++; rowB.p++;
          rowA.runsFor += innA.runs; rowA.oversFor += Math.max(1, innA.balls / 6);
          rowA.runsAg += innB.runs;  rowA.oversAg += Math.max(1, innB.balls / 6);
          rowB.runsFor += innB.runs; rowB.oversFor += Math.max(1, innB.balls / 6);
          rowB.runsAg += innA.runs;  rowB.oversAg += Math.max(1, innA.balls / 6);

          if (res.winner.code === f.a) { rowA.w++; rowA.pts += 2; rowB.l++; }
          else { rowB.w++; rowB.pts += 2; rowA.l++; }

          rowA.nrr = (rowA.runsFor / rowA.oversFor) - (rowA.runsAg / rowA.oversAg);
          rowB.nrr = (rowB.runsFor / rowB.oversFor) - (rowB.runsAg / rowB.oversAg);
        });
      });

      // Pick 12 top-2 + 4 best 3rd-place = 16 teams
      const top12 = [];
      const thirds = [];
      wc.groups.forEach((g) => {
        const s = [...g.table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
        top12.push(s[0], s[1]);
        thirds.push(s[2]);
      });
      thirds.sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
      const q16 = [...top12, ...thirds.slice(0, 4)];

      wc.knockouts.r16 = [];
      for (let i = 0; i < 8; i++) {
        const st = HQ.ABRISTAN_STADIUMS[(i + 5) % HQ.ABRISTAN_STADIUMS.length];
        wc.knockouts.r16.push({ a: q16[i].code, b: q16[15 - i].code, venue: `${st.name} (${st.city})`, stadiumId: st.id, winner: null });
      }
      wc.stage = "ROUND_OF_16";
      showToast("Group Stage complete! Round of 16 ready.");
    } else if (wc.stage === "ROUND_OF_16") {
      const winners = wc.knockouts.r16.map((m) => {
        const st = HQ.ABRISTAN_STADIUMS.find((s) => s.id === m.stadiumId) || HQ.ABRISTAN_STADIUMS[0];
        const res = playWCMatch(m.a, m.b, wc.format, st);
        m.winner = res.winner.code;
        return res.winner.code;
      });
      const qfVenues = ["ST_SAM_02", "ST_PAR_02", "ST_SAM_05", "ST_ALN_02"];
      wc.knockouts.qf = [];
      for (let i = 0; i < 4; i++) {
        const st = HQ.ABRISTAN_STADIUMS.find((s) => s.id === qfVenues[i]);
        wc.knockouts.qf.push({ a: winners[i * 2], b: winners[i * 2 + 1], venue: `${st.name} (${st.city})`, stadiumId: st.id, winner: null });
      }
      wc.stage = "QUARTER_FINALS";
      showToast("Round of 16 complete! Quarter-Finals set.");
    } else if (wc.stage === "QUARTER_FINALS") {
      const winners = wc.knockouts.qf.map((m) => {
        const st = HQ.ABRISTAN_STADIUMS.find((s) => s.id === m.stadiumId);
        const res = playWCMatch(m.a, m.b, wc.format, st);
        m.winner = res.winner.code;
        return res.winner.code;
      });
      const sfVenues = ["ST_ALN_01", "ST_PAR_01"];
      wc.knockouts.sf = [
        { a: winners[0], b: winners[1], venue: "Fatah National Cricket Ground (Madinat-Ul-Fatah)", stadiumId: sfVenues[0], winner: null },
        { a: winners[2], b: winners[3], venue: "Queen of Saba Cricket Stadium (Saba)", stadiumId: sfVenues[1], winner: null }
      ];
      wc.stage = "SEMI_FINALS";
      showToast("Semi-Finals set at Madinat-Ul-Fatah & Saba!");
    } else if (wc.stage === "SEMI_FINALS") {
      const winners = wc.knockouts.sf.map((m) => {
        const st = HQ.ABRISTAN_STADIUMS.find((s) => s.id === m.stadiumId);
        const res = playWCMatch(m.a, m.b, wc.format, st);
        m.winner = res.winner.code;
        return res.winner.code;
      });
      wc.knockouts.final = {
        a: winners[0], b: winners[1],
        venue: "Sultan-e-Samayun International Cricket Stadium (Samayun City)",
        stadiumId: "ST_SAM_01",
        winner: null
      };
      wc.stage = "FINAL";
      showToast("Grand Final ready at Sultan-e-Samayun Stadium!");
    } else if (wc.stage === "FINAL") {
      const f = wc.knockouts.final;
      const st = HQ.ABRISTAN_STADIUMS.find((s) => s.id === "ST_SAM_01");
      const res = playWCMatch(f.a, f.b, wc.format, st);
      f.winner = res.winner.code;
      wc.champion = res.winner.name;
      wc.stage = "COMPLETED";
      if (res.winner.code === "ABR") state.fundMillions += 50;
      showToast(`WORLD CUP CHAMPION: ${res.winner.name}!`);
    }
    saveState();
    renderWorldCupTab();
  }

  // ==================== TAB 3: SQUAD & FULL-PHOTO PROFILES ====================
  async function renderPlayersTab() {
    const grid = document.getElementById("playersGrid");
    grid.innerHTML = "";
    for (const p of state.squad) {
      const photo = await DB.get(DB.playerKey(p.id));
      const card = document.createElement("div");
      card.className = "player-card" + (p.inXI ? " in-xi" : "");
      const badge = p.isCaptain ? "C · XI" : p.isVC ? "VC · XI" : (p.inXI ? "XI" : "");
      card.innerHTML = `
        <div class="player-photo-box">
          ${badge ? `<span class="xi-tag">${badge}</span>` : ""}
          <span class="jersey-tag">#${p.jerseyNumber}</span>
          ${photo ? `<img src="${photo}" alt="${p.fullName}" />` : `<div class="placeholder">Tap to upload full-body ABRISTAN AI photo</div>`}
        </div>
        <div class="player-meta">
          <h3>${p.fullName}</h3>
          <div class="sub">${p.role} · ${p.region}</div>
          <div class="jname">JERSEY: ${p.jerseyName} #${p.jerseyNumber}</div>
          <div class="sub">BAT ${p.batSkill} · BOWL ${p.bowlSkill} · Runs ${p.stats.runs}</div>
        </div>
      `;
      card.addEventListener("click", () => openPlayerModal(p.id));
      grid.appendChild(card);
    }
  }

  async function openPlayerModal(id) {
    editingPlayerId = id;
    const p = state.squad.find((x) => x.id === id);
    if (!p) return;
    document.getElementById("modalTitle").textContent = `${p.fullName} — Full Profile`;
    document.getElementById("pFullName").value = p.fullName;
    document.getElementById("pJerseyName").value = p.jerseyName;
    document.getElementById("pJerseyNumber").value = p.jerseyNumber;
    document.getElementById("pRole").value = p.role;
    document.getElementById("pRegion").value = p.region;
    document.getElementById("pBatSkill").value = p.batSkill;
    document.getElementById("pBowlSkill").value = p.bowlSkill;
    document.getElementById("pInXI").checked = !!p.inXI;
    document.getElementById("pIsCaptain").checked = !!p.isCaptain;
    document.getElementById("pIsVC").checked = !!p.isVC;
    document.getElementById("pAIPrompt").value = HQ.buildAIPrompt(p, state.activeKitFormat);

    await refreshModalPhoto(id);
    await refreshModalKitStrip();
    document.getElementById("playerModal").classList.add("open");
  }

  async function refreshModalPhoto(id) {
    const frame = document.getElementById("modalPhotoFrame");
    const photo = await DB.get(DB.playerKey(id));
    frame.innerHTML = photo
      ? `<img src="${photo}" alt="Full Photo" />`
      : `<div class="placeholder">Full-body ABRISTAN jersey AI photo upload karein</div>`;
  }

  async function refreshModalKitStrip() {
    document.getElementById("modalKitFormat").textContent = state.activeKitFormat;
    const strip = document.getElementById("modalKitStrip");
    strip.innerHTML = "";
    for (const s of HQ.ASSET_SLOTS) {
      const img = await DB.get(DB.kitKey(state.activeKitFormat, s.key));
      const d = document.createElement("div");
      d.className = "mini-kit-item";
      d.title = `${state.activeKitFormat} ${s.label}`;
      d.innerHTML = img ? `<img src="${img}" />` : `<span style="font-size:0.54rem;color:var(--muted);">${s.key.slice(0, 3)}</span>`;
      strip.appendChild(d);
    }
  }

  // ==================== TAB 4: FORMAT-WISE KITS & MEDIA ====================
  async function renderKitsTab() {
    document.querySelectorAll("#formatPills .pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.format === state.activeKitFormat);
    });
    const grid = document.getElementById("assetsGrid");
    grid.innerHTML = "";
    for (const slot of HQ.ASSET_SLOTS) {
      const key = DB.kitKey(state.activeKitFormat, slot.key);
      const img = await DB.get(key);
      const inputId = `kit_in_${state.activeKitFormat}_${slot.key}`;
      const card = document.createElement("div");
      card.className = "asset-card";
      card.innerHTML = `
        <div class="asset-label">
          <span>${slot.label}</span>
          ${img ? `<span class="status-ok">Saved</span>` : `<span class="gold" style="font-size:0.68rem;">${state.activeKitFormat}</span>`}
        </div>
        <div class="asset-preview">
          ${img ? `<img src="${img}" alt="${slot.label}" />` : `<div class="placeholder">Upload ${state.activeKitFormat} ${slot.label}</div>`}
        </div>
        <div class="asset-actions">
          <label class="file-label" for="${inputId}">${img ? "Change" : "Upload"}</label>
          <input type="file" id="${inputId}" accept="image/*" />
          ${img ? `<button class="btn btn-danger btn-sm" data-del="${key}">X</button>` : ""}
        </div>
      `;
      card.querySelector(`#${inputId}`).addEventListener("change", async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        const dataUrl = await DB.readFile(f);
        await DB.save(key, dataUrl);
        showToast(`${state.activeKitFormat} ${slot.label} uploaded!`);
        renderKitsTab();
        updateHeaderKPIs();
      });
      const del = card.querySelector("[data-del]");
      if (del) {
        del.addEventListener("click", async () => {
          await DB.remove(key);
          showToast(`${state.activeKitFormat} ${slot.label} removed`);
          renderKitsTab();
          updateHeaderKPIs();
        });
      }
      grid.appendChild(card);
    }
  }

  // ==================== TAB 5: OFFICIAL 15 STADIUMS ====================
  function renderStadiumsTab() {
    const filters = ["All", "Top 5", ...HQ.ABRISTAN_REGIONS];
    const pills = document.getElementById("regionPills");
    pills.innerHTML = "";
    filters.forEach((f) => {
      const b = document.createElement("button");
      b.className = "pill" + (state.activeRegionFilter === f ? " active" : "");
      b.textContent = f;
      b.onclick = () => { state.activeRegionFilter = f; renderStadiumsTab(); };
      pills.appendChild(b);
    });

    let list = HQ.ABRISTAN_STADIUMS;
    if (state.activeRegionFilter === "Top 5") {
      list = HQ.ABRISTAN_STADIUMS.filter((s) => s.rank !== null).sort((a, b) => a.rank - b.rank);
    } else if (state.activeRegionFilter !== "All") {
      list = HQ.ABRISTAN_STADIUMS.filter((s) => s.region === state.activeRegionFilter);
    }

    const grid = document.getElementById("stadiumsGrid");
    grid.innerHTML = "";
    list.forEach((s) => {
      const c = document.createElement("div");
      c.className = "stadium-card";
      c.innerHTML = `
        <div class="stadium-top">
          <h3>${s.name}</h3>
          ${s.rank ? `<span class="rank-badge">TOP #${s.rank}</span>` : ""}
        </div>
        <div class="stadium-sub">${s.city} · ${s.region} Region · Capacity: ${s.capacity}</div>
        <div class="stadium-pitch">${s.pitchSummary}</div>
        <div class="bars">
          <div class="bar-item">BAT<b>${s.pitch.batting}</b></div>
          <div class="bar-item">PACE<b>${s.pitch.pace}</b></div>
          <div class="bar-item">SPIN<b>${s.pitch.spin}</b></div>
          <div class="bar-item">SWING<b>${s.pitch.swing}</b></div>
          <div class="bar-item">DEW<b>${s.pitch.dew}</b></div>
        </div>
      `;
      grid.appendChild(c);
    });
  }

  // ==================== TAB 6: RANKINGS, T10 ACL & RECORD BOOK ====================
  function renderMoreTab() {
    document.querySelectorAll("#rankPills .pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.format === state.activeRankingFormat);
    });
    const sorted = [...state.countries].sort((a, b) => b.ratings[state.activeRankingFormat] - a.ratings[state.activeRankingFormat]);
    document.getElementById("rankingsBody").innerHTML = sorted.map((c, idx) => `
      <tr class="${c.isHost ? "host-row" : ""}">
        <td><b>#${idx + 1}</b></td>
        <td><b style="${c.isHost ? "color:var(--gold);" : ""}">${c.name}</b> (${c.code})</td>
        <td>${c.tier}</td>
        <td><b>${c.ratings[state.activeRankingFormat]}</b></td>
      </tr>
    `).join("");

    // ACL T10 Teams
    document.getElementById("aclChampionText").textContent = state.aclChampion
      ? `Defending ACL T10 Champion: ${state.aclChampion}`
      : "10 Franchises · 6 Domestic + 5 Overseas Squad Rule";
    document.getElementById("aclBody").innerHTML = state.aclTeams.map((t, i) => `
      <tr>
        <td>${i + 1}</td>
        <td><b>${t.name}</b></td>
        <td>${t.city}</td>
        <td>${t.domestic} Dom / ${t.overseas} Ov</td>
        <td><b>${t.rating}</b></td>
      </tr>
    `).join("");

    // Record Book
    document.getElementById("recHighScore").textContent = `${state.records.highestScore.player} — ${state.records.highestScore.runs} (${state.records.highestScore.format})`;
    document.getElementById("historyBody").innerHTML = state.records.history.length
      ? state.records.history.map((h) => `
          <tr><td>${h.format}</td><td>${h.match}</td><td>${h.venue}</td><td>${h.result}</td></tr>
        `).join("")
      : `<tr><td colspan="4" class="muted">No matches recorded yet.</td></tr>`;
  }

  function simulateACLSeason() {
    const scored = state.aclTeams.map((t) => ({
      ...t,
      pts: Math.round(t.rating + Math.random() * 24)
    })).sort((a, b) => b.pts - a.pts);
    state.aclChampion = scored[0].name;
    state.fundMillions += 15;
    saveState();
    renderMoreTab();
    showToast(`ACL T10 Winner: ${scored[0].name}! (+15M Dinar revenue)`);
  }

  // ==================== EVENT BINDINGS ====================
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.tab).classList.add("active");
    });
  });

  document.getElementById("btnPlayMatch").addEventListener("click", runQuickMatch);
  document.getElementById("btnSponsorBoost").addEventListener("click", () => {
    state.fundMillions += 25;
    saveState();
    renderHQTab();
    showToast("+25M Abristani Dinar Sponsor Deal signed!");
  });

  document.getElementById("excludeSelect").addEventListener("change", (e) => {
    state.excludedCountry = e.target.value;
    state.worldCup = Engine.createWorldCupState(state.countries, state.excludedCountry, state.activeMatchFormat);
    saveState();
    renderWorldCupTab();
    showToast("24-Team World Cup updated!");
  });
  document.getElementById("btnDrawWC").addEventListener("click", () => {
    const fmt = document.getElementById("wcFormatSelect").value;
    state.worldCup = Engine.createWorldCupState(state.countries, state.excludedCountry, fmt);
    saveState();
    renderWorldCupTab();
    showToast(`New 24-Team ${fmt} World Cup drawn!`);
  });
  document.getElementById("btnAdvanceWC").addEventListener("click", advanceWorldCup);

  document.querySelectorAll("#formatPills .pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeKitFormat = btn.dataset.format;
      saveState();
      renderKitsTab();
    });
  });

  document.querySelectorAll("#rankPills .pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeRankingFormat = btn.dataset.format;
      renderMoreTab();
    });
  });

  document.getElementById("btnSimACL").addEventListener("click", simulateACLSeason);

  document.getElementById("btnAddPlayer").addEventListener("click", () => {
    const newId = "ABR" + String(Date.now()).slice(-4);
    const p = HQ.createPlayer({
      id: newId, fullName: "New Abristan Star", jerseyName: "STAR",
      jerseyNumber: Math.min(99, state.squad.length + 1), role: "All-Rounder", region: "Samayun"
    });
    state.squad.push(p);
    saveState();
    renderPlayersTab();
    openPlayerModal(newId);
  });

  document.getElementById("btnCloseModal").addEventListener("click", () => {
    document.getElementById("playerModal").classList.remove("open");
  });

  document.getElementById("modalPhotoUpload").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f || !editingPlayerId) return;
    const dataUrl = await DB.readFile(f);
    await DB.save(DB.playerKey(editingPlayerId), dataUrl);
    await refreshModalPhoto(editingPlayerId);
    renderPlayersTab();
    showToast("Full-body AI player photo saved!");
  });

  document.getElementById("btnClearPlayerPhoto").addEventListener("click", async () => {
    if (!editingPlayerId) return;
    await DB.remove(DB.playerKey(editingPlayerId));
    await refreshModalPhoto(editingPlayerId);
    renderPlayersTab();
    showToast("Player photo removed");
  });

  document.getElementById("btnSavePlayer").addEventListener("click", () => {
    const idx = state.squad.findIndex((x) => x.id === editingPlayerId);
    if (idx === -1) return;
    const isCap = document.getElementById("pIsCaptain").checked;
    const isVC = document.getElementById("pIsVC").checked;
    if (isCap) state.squad.forEach((x) => { x.isCaptain = false; });
    if (isVC) state.squad.forEach((x) => { x.isVC = false; });

    state.squad[idx] = {
      ...state.squad[idx],
      fullName: document.getElementById("pFullName").value.trim() || "Player",
      jerseyName: (document.getElementById("pJerseyName").value.trim() || "PLAYER").toUpperCase(),
      jerseyNumber: Number(document.getElementById("pJerseyNumber").value) || 1,
      role: document.getElementById("pRole").value.trim() || "All-Rounder",
      region: document.getElementById("pRegion").value,
      batSkill: Math.min(99, Math.max(20, Number(document.getElementById("pBatSkill").value) || 75)),
      bowlSkill: Math.min(99, Math.max(20, Number(document.getElementById("pBowlSkill").value) || 65)),
      inXI: document.getElementById("pInXI").checked,
      isCaptain: isCap,
      isVC: isVC
    };
    saveState();
    document.getElementById("pAIPrompt").value = HQ.buildAIPrompt(state.squad[idx], state.activeKitFormat);
    renderPlayersTab();
    renderHQTab();
    showToast("Player profile saved!");
  });

  document.getElementById("btnDeletePlayer").addEventListener("click", async () => {
    if (!editingPlayerId) return;
    state.squad = state.squad.filter((x) => x.id !== editingPlayerId);
    await DB.remove(DB.playerKey(editingPlayerId));
    saveState();
    document.getElementById("playerModal").classList.remove("open");
    renderPlayersTab();
    renderHQTab();
    showToast("Player deleted");
  });

  document.getElementById("btnCopyPrompt").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(document.getElementById("pAIPrompt").value);
      showToast("AI Photo Prompt copied!");
    } catch {
      showToast("Prompt select karke copy karein");
    }
  });

  document.getElementById("btnExportBackup").addEventListener("click", async () => {
    const assets = await DB.getAll();
    const blob = new Blob([JSON.stringify({ version: 2, state, assets })], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "abristan_cricket_hq_backup.json";
    a.click();
    showToast("Complete JSON backup downloaded!");
  });

  document.getElementById("importBackupInput").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const data = JSON.parse(await f.text());
    if (data.state) {
      state = { ...getDefaultState(), ...data.state };
      saveState();
    }
    if (data.assets) {
      for (const [k, v] of Object.entries(data.assets)) {
        await DB.save(k, v);
      }
    }
    initAll();
    showToast("Backup restored!");
  });

  function initAll() {
    updateHeaderKPIs();
    renderHQTab();
    renderWorldCupTab();
    renderPlayersTab();
    renderKitsTab();
    renderStadiumsTab();
    renderMoreTab();
  }

  window.__ABRISTAN_BOOTED__ = true;
  initAll();
})();
