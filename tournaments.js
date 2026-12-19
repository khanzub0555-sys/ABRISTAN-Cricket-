// File: tournaments.js
// 20-Nation 5-Stage World Cup, Top-8 Champions Trophy, Bilateral/Tri-Series & WTC Table + Visual Knockout Bracket

window.Tournaments = (() => {
  let activeSubTab = 'worldcup'; // worldcup | bilateral | wtc

  function getNation(id) {
    return window.App.state.nations.find(n => n.id === id) || window.App.state.nations[0];
  }

  function makeTableRow(teamId) {
    return { id: teamId, p: 0, w: 0, l: 0, pts: 0, rf: 0, of: 0, ra: 0, oa: 0, nrr: 0 };
  }

  function updateTableFromResult(table, idA, idB, winnerId, i1Runs, i1Ov, i2Runs, i2Ov) {
    const rA = table.find(x => x.id === idA);
    const rB = table.find(x => x.id === idB);
    if (!rA || !rB) return;
    rA.p += 1; rB.p += 1;
    if (winnerId === idA) { rA.w += 1; rA.pts += 2; rB.l += 1; }
    else { rB.w += 1; rB.pts += 2; rA.l += 1; }

    rA.rf += i1Runs; rA.of += Math.max(0.1, i1Ov);
    rA.ra += i2Runs; rA.oa += Math.max(0.1, i2Ov);
    rB.rf += i2Runs; rB.of += Math.max(0.1, i2Ov);
    rB.ra += i1Runs; rB.oa += Math.max(0.1, i1Ov);

    [rA, rB].forEach(r => {
      r.nrr = Number(((r.rf / Math.max(0.1, r.of)) - (r.ra / Math.max(0.1, r.oa))).toFixed(2));
    });
    table.sort((a, b) => (b.pts - a.pts) || (b.nrr - a.nrr));
  }

  function roundRobinFixtures(teamIds, stageLabel) {
    const list = [];
    for (let i = 0; i < teamIds.length; i++) {
      for (let j = i + 1; j < teamIds.length; j++) {
        list.push({
          id: `${stageLabel}_${i}_${j}_${Math.floor(Math.random() * 999)}`,
          stage: stageLabel,
          teamA: teamIds[i],
          teamB: teamIds[j],
          played: false,
          winnerId: null,
          summary: ''
        });
      }
    }
    return list;
  }

  // Start 20-Nation World Cup (Groups -> Super 8 -> Semis -> Final) OR Top-8 Champions Trophy
  function startTournament(type = 'WORLDCUP', format = 'T20I') {
    const state = window.App.state;
    const userId = state.userNation;

    if (type === 'WORLDCUP') {
      // Shuffle 20 nations into 4 Groups of 5
      const allIds = state.nations.map(n => n.id);
      const others = allIds.filter(id => id !== userId).sort(() => Math.random() - 0.5);
      const ordered = [userId, ...others];
      const groups = {
        A: ordered.slice(0, 5),
        B: ordered.slice(5, 10),
        C: ordered.slice(10, 15),
        D: ordered.slice(15, 20)
      };
      const tables = {};
      let fixtures = [];
      Object.keys(groups).forEach(g => {
        tables[g] = groups[g].map(makeTableRow);
        fixtures = fixtures.concat(roundRobinFixtures(groups[g], `Group ${g}`));
      });

      state.activeTournament = {
        type: 'WORLDCUP',
        name: `ABRISTAN 20-Nation World Cup (${format})`,
        format,
        stage: 'GROUPS', // GROUPS -> SUPER8 -> KNOCKOUTS -> DONE
        tables,
        fixtures,
        knockouts: null,
        championId: null
      };
    } else if (type === 'CHAMPIONS_TROPHY') {
      // Top 8 teams from format rankings (always include user)
      const ranked = state.rankings[format].map(r => r.id);
      const top8 = [userId, ...ranked.filter(id => id !== userId)].slice(0, 8);
      const groups = { A: top8.slice(0, 4), B: top8.slice(4, 8) };
      const tables = { A: groups.A.map(makeTableRow), B: groups.B.map(makeTableRow) };
      const fixtures = [
        ...roundRobinFixtures(groups.A, 'Group A'),
        ...roundRobinFixtures(groups.B, 'Group B')
      ];
      state.activeTournament = {
        type: 'CHAMPIONS_TROPHY',
        name: `Champions Trophy Top-8 (${format})`,
        format,
        stage: 'GROUPS',
        tables,
        fixtures,
        knockouts: null,
        championId: null
      };
    }

    window.App.toast(`${state.activeTournament.name} launched!`);
    window.App.saveAndRefreshHeader();
    render();
  }

  function startBilateralOrTri(mode) {
    const state = window.App.state;
    const fmt = document.getElementById('bil-format').value;
    const opp1 = document.getElementById('bil-opp1').value;
    const opp2El = document.getElementById('bil-opp2');
    const opp2 = opp2El ? opp2El.value : null;

    if (opp1 === state.userNation) { window.App.toast('Pick a different opponent!'); return; }

    let fixtures = [];
    if (mode === 'BILATERAL') {
      for (let i = 1; i <= 3; i++) {
        fixtures.push({ id: `BIL_${i}`, stage: `Match ${i}`, teamA: state.userNation, teamB: opp1, played: false, winnerId: null, summary: '' });
      }
      state.activeSeries = {
        mode: 'BILATERAL',
        name: `${getNation(state.userNation).code} vs ${getNation(opp1).code} ${fmt} Series (3 Matches)`,
        format: fmt,
        teams: [state.userNation, opp1],
        fixtures,
        done: false
      };
    } else {
      const third = opp2 && opp2 !== state.userNation && opp2 !== opp1
        ? opp2
        : state.nations.find(n => n.id !== state.userNation && n.id !== opp1).id;
      const tIds = [state.userNation, opp1, third];
      fixtures = [
        ...roundRobinFixtures(tIds, 'League'),
        ...roundRobinFixtures(tIds, 'League')
      ];
      state.activeSeries = {
        mode: 'TRISERIES',
        name: `Tri-Nation ${fmt} Cup (${tIds.map(id => getNation(id).code).join('/')})`,
        format: fmt,
        teams: tIds,
        table: tIds.map(makeTableRow),
        fixtures,
        finalMatch: null,
        done: false
      };
    }
    window.App.saveAndRefreshHeader();
    render();
  }

  function simSingleFixture(fix, format, tableRef, onDone) {
    const state = window.App.state;
    const tA = getNation(fix.teamA);
    const tB = getNation(fix.teamB);
    const xiA = window.MatchEngine.pickPlayingXI(state.players, tA.id, false);
    const xiB = window.MatchEngine.pickPlayingXI(state.players, tB.id, false);
    const res = window.MatchEngine.quickSimFixture(tA, tB, xiA, xiB, format);
    fix.played = true;
    fix.winnerId = res.winnerId;
    fix.summary = res.summary;
    if (tableRef) {
      updateTableFromResult(tableRef, tA.id, tB.id, res.winnerId, res.i1.runs, res.i1.oversFaced, res.i2.runs, res.i2.oversFaced);
    }
    if (onDone) onDone(fix);
  }

  function playFixtureLive(source, fixId) {
    const state = window.App.state;
    let fix, format, tableRef = null, contextLabel = '';

    if (source === 'TOURNAMENT') {
      const t = state.activeTournament;
      if (!t) return;
      fix = t.fixtures.find(f => f.id === fixId) ||
        (t.knockouts ? [...t.knockouts.semis, t.knockouts.final].find(f => f && f.id === fixId) : null);
      if (!fix || fix.played) return;
      format = t.format;
      contextLabel = `${t.name} • ${fix.stage}`;
      const gKey = fix.stage.replace('Group ', '').replace('Super 8 ', '');
      if (t.tables && t.tables[gKey]) tableRef = t.tables[gKey];
    } else if (source === 'SERIES') {
      const s = state.activeSeries;
      if (!s) return;
      fix = s.fixtures.find(f => f.id === fixId) || (s.finalMatch && s.finalMatch.id === fixId ? s.finalMatch : null);
      if (!fix || fix.played) return;
      format = s.format;
      contextLabel = `${s.name} • ${fix.stage}`;
      if (s.table && fix.stage === 'League') tableRef = s.table;
    }

    const userId = state.userNation;
    const isUserB = fix.teamB === userId;
    const teamA = getNation(isUserB ? fix.teamB : fix.teamA);
    const teamB = getNation(isUserB ? fix.teamA : fix.teamB);

    window.MatchEngine.startMatchSetup({
      format,
      teamA,
      teamB,
      teamAXI: window.MatchEngine.pickPlayingXI(state.players, teamA.id, false),
      teamBXI: window.MatchEngine.pickPlayingXI(state.players, teamB.id, false),
      isAcl: false,
      contextLabel,
      onFinish: (m) => {
        fix.played = true;
        fix.winnerId = m.winnerId === 'DRAW' ? fix.teamA : m.winnerId;
        const i1 = m.innings[0];
        const i2 = m.innings[1];
        fix.summary = i1 && i2
          ? `${i1.batTeam.code} ${i1.runs}/${i1.wickets} vs ${i2.batTeam.code} ${i2.runs}/${i2.wickets}`
          : m.resultText;
        if (tableRef && i1 && i2) {
          const ov1 = i1.wickets >= 10 ? i1.maxOvers : Math.max(0.1, i1.balls / 6);
          const ov2 = i2.wickets >= 10 ? i2.maxOvers : Math.max(0.1, i2.balls / 6);
          updateTableFromResult(tableRef, i1.batTeam.id, i2.batTeam.id, fix.winnerId, i1.runs, ov1, i2.runs, ov2);
        }
        if (source === 'TOURNAMENT') checkTournamentProgression();
        if (source === 'SERIES') checkSeriesProgression();
        window.App.saveAndRefreshHeader();
      }
    });
  }

  function simTournamentFixture(fixId) {
    const t = window.App.state.activeTournament;
    if (!t) return;
    const fix = t.fixtures.find(f => f.id === fixId) ||
      (t.knockouts ? [...t.knockouts.semis, t.knockouts.final].find(f => f && f.id === fixId) : null);
    if (!fix || fix.played) return;
    const gKey = fix.stage.replace('Group ', '').replace('Super 8 ', '');
    const tableRef = t.tables && t.tables[gKey] ? t.tables[gKey] : null;
    simSingleFixture(fix, t.format, tableRef);
    checkTournamentProgression();
    window.App.saveAndRefreshHeader();
    render();
  }

  function simAllNonUserMatches() {
    const state = window.App.state;
    const t = state.activeTournament;
    if (!t) return;
    const userId = state.userNation;
    const list = t.stage === 'KNOCKOUTS'
      ? [...t.knockouts.semis, ...(t.knockouts.final ? [t.knockouts.final] : [])]
      : t.fixtures;

    let count = 0;
    list.forEach(fix => {
      if (!fix.played && fix.teamA !== userId && fix.teamB !== userId) {
        const gKey = fix.stage.replace('Group ', '').replace('Super 8 ', '');
        const tableRef = t.tables && t.tables[gKey] ? t.tables[gKey] : null;
        simSingleFixture(fix, t.format, tableRef);
        count++;
      }
    });
    checkTournamentProgression();
    window.App.toast(count > 0 ? `Simulated ${count} AI matches!` : 'Only your matches remain!');
    window.App.saveAndRefreshHeader();
    render();
  }

  function checkTournamentProgression() {
    const state = window.App.state;
    const t = state.activeTournament;
    if (!t || t.stage === 'DONE') return;

    if (t.stage === 'GROUPS') {
      if (t.fixtures.every(f => f.played)) {
        if (t.type === 'WORLDCUP') {
          // Top 2 from each of 4 groups -> Super 8 (2 Groups of 4)
          const s1 = [t.tables.A[0].id, t.tables.B[1].id, t.tables.C[0].id, t.tables.D[1].id];
          const s2 = [t.tables.B[0].id, t.tables.A[1].id, t.tables.D[0].id, t.tables.C[1].id];
          t.stage = 'SUPER8';
          t.tables = { S1: s1.map(makeTableRow), S2: s2.map(makeTableRow) };
          t.fixtures = [
            ...roundRobinFixtures(s1, 'Super 8 S1'),
            ...roundRobinFixtures(s2, 'Super 8 S2')
          ];
          window.App.toast('World Cup Super 8 Stage Unlocked!');
        } else {
          // Champions Trophy -> Semis
          t.stage = 'KNOCKOUTS';
          t.knockouts = {
            semis: [
              { id: 'SF1', stage: 'Semi-Final 1', teamA: t.tables.A[0].id, teamB: t.tables.B[1].id, played: false, winnerId: null, summary: '' },
              { id: 'SF2', stage: 'Semi-Final 2', teamA: t.tables.B[0].id, teamB: t.tables.A[1].id, played: false, winnerId: null, summary: '' }
            ],
            final: null
          };
          window.App.toast('Champions Trophy Semi-Finals Ready!');
        }
      }
    } else if (t.stage === 'SUPER8') {
      if (t.fixtures.every(f => f.played)) {
        t.stage = 'KNOCKOUTS';
        t.knockouts = {
          semis: [
            { id: 'SF1', stage: 'Semi-Final 1', teamA: t.tables.S1[0].id, teamB: t.tables.S2[1].id, played: false, winnerId: null, summary: '' },
            { id: 'SF2', stage: 'Semi-Final 2', teamA: t.tables.S2[0].id, teamB: t.tables.S1[1].id, played: false, winnerId: null, summary: '' }
          ],
          final: null
        };
        window.App.toast('World Cup Semi-Finals Set!');
      }
    } else if (t.stage === 'KNOCKOUTS') {
      const s = t.knockouts.semis;
      if (s[0].played && s[1].played && !t.knockouts.final) {
        t.knockouts.final = {
          id: 'FINAL', stage: 'GRAND FINAL',
          teamA: s[0].winnerId, teamB: s[1].winnerId, played: false, winnerId: null, summary: ''
        };
        window.App.toast('GRAND FINAL MATCHUP SET!');
      } else if (t.knockouts.final && t.knockouts.final.played) {
        t.stage = 'DONE';
        t.championId = t.knockouts.final.winnerId;
        const champ = getNation(t.championId);
        const recArr = t.type === 'WORLDCUP' ? state.records.worldCupChampions : state.records.ctChampions;
        recArr.unshift({ season: state.season, team: champ.name, format: t.format });
        window.MailSystem.pushMail('BOARD', `${champ.name} win ${t.name}!`,
          `${champ.name} ne Grand Final jeet kar ${t.name} ki trophy apne naam kar li hai!`);
        window.App.toast(`CHAMPIONS: ${champ.name}!`);
      }
    }
  }

  function simSeriesFixture(fixId) {
    const s = window.App.state.activeSeries;
    if (!s) return;
    const fix = s.fixtures.find(f => f.id === fixId) || (s.finalMatch && s.finalMatch.id === fixId ? s.finalMatch : null);
    if (!fix || fix.played) return;
    simSingleFixture(fix, s.format, s.table && fix.stage === 'League' ? s.table : null);
    checkSeriesProgression();
    window.App.saveAndRefreshHeader();
    render();
  }

  function checkSeriesProgression() {
    const s = window.App.state.activeSeries;
    if (!s) return;
    if (s.mode === 'BILATERAL' && s.fixtures.every(f => f.played)) {
      s.done = true;
    } else if (s.mode === 'TRISERIES') {
      if (s.fixtures.every(f => f.played) && !s.finalMatch) {
        s.finalMatch = {
          id: 'TRI_FINAL', stage: 'Tri-Series Final',
          teamA: s.table[0].id, teamB: s.table[1].id, played: false, winnerId: null, summary: ''
        };
      } else if (s.finalMatch && s.finalMatch.played) {
        s.done = true;
      }
    }
  }

  function playWTCFinal() {
    const state = window.App.state;
    const top2 = state.wtcTable.slice(0, 2);
    const tA = getNation(top2[0].id);
    const tB = getNation(top2[1].id);
    window.MatchEngine.startMatchSetup({
      format: 'TEST',
      teamA: tA,
      teamB: tB,
      teamAXI: window.MatchEngine.pickPlayingXI(state.players, tA.id, false),
      teamBXI: window.MatchEngine.pickPlayingXI(state.players, tB.id, false),
      isAcl: false,
      contextLabel: 'World Test Championship FINAL'
    });
  }

  function renderTableHTML(title, rows) {
    const userId = window.App.state.userNation;
    return `
      <div class="card">
        <div class="card-header"><div class="card-title">${title}</div></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Team</th><th class="num">P</th><th class="num">W</th><th class="num">L</th><th class="num">NRR</th><th class="num">Pts</th></tr></thead>
            <tbody>
              ${rows.map((r, i) => {
                const n = getNation(r.id);
                const hl = r.id === userId ? 'style="background:rgba(56,189,248,0.12);font-weight:800;"' : '';
                return `<tr ${hl}>
                  <td>${i + 1}. <span class="team-dot" style="background:${n.color};"></span>${n.code}</td>
                  <td class="num">${r.p}</td><td class="num">${r.w}</td><td class="num">${r.l}</td>
                  <td class="num">${r.nrr >= 0 ? '+' + r.nrr.toFixed(2) : r.nrr.toFixed(2)}</td>
                  <td class="num"><strong>${r.pts}</strong></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderFixtureRow(fix, source) {
    const nA = getNation(fix.teamA);
    const nB = getNation(fix.teamB);
    const isUser = fix.teamA === window.App.state.userNation || fix.teamB === window.App.state.userNation;
    const simFn = source === 'TOURNAMENT' ? 'window.Tournaments.simTournamentFixture' : 'window.Tournaments.simSeriesFixture';
    return `
      <div class="stat-box" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;${isUser ? 'border-color:#38bdf8;' : ''}">
        <div>
          <span class="pill pill-blue" style="margin-right:6px;">${fix.stage}</span>
          <strong>${nA.code} vs ${nB.code}</strong>
          ${fix.played ? `<div class="card-sub" style="color:#86efac;margin-top:3px;">${fix.summary} • Winner: ${getNation(fix.winnerId).code}</div>` : ''}
        </div>
        ${!fix.played ? `
          <div class="btn-group">
            <button class="btn btn-primary btn-sm" onclick="window.Tournaments.playFixtureLive('${source}','${fix.id}')">Play 2D Live</button>
            <button class="btn btn-sm" onclick="${simFn}('${fix.id}')">Quick Sim</button>
          </div>
        ` : '<span class="pill pill-green">Done</span>'}
      </div>
    `;
  }

  function setSubTab(t) { activeSubTab = t; render(); }

  function render() {
    const root = document.getElementById('tab-tournaments');
    if (!root) return;
    const state = window.App.state;
    const t = state.activeTournament;
    const s = state.activeSeries;
    const nationOpts = state.nations.filter(n => n.id !== state.userNation).map(n => `<option value="${n.id}">${n.name} (${n.code})</option>`).join('');

    root.innerHTML = `
      <div class="subtabs">
        <button class="subtab ${activeSubTab === 'worldcup' ? 'active' : ''}" onclick="window.Tournaments.setSubTab('worldcup')">World Cup & CT</button>
        <button class="subtab ${activeSubTab === 'bilateral' ? 'active' : ''}" onclick="window.Tournaments.setSubTab('bilateral')">Bilateral & Tri-Series</button>
        <button class="subtab ${activeSubTab === 'wtc' ? 'active' : ''}" onclick="window.Tournaments.setSubTab('wtc')">WTC Test Championship</button>
      </div>

      ${activeSubTab === 'worldcup' ? (
        !t ? `
          <div class="hero">
            <div>
              <h2>ICC / ABRISTAN Global Tournaments</h2>
              <p>20-Nation 5-Stage World Cup (Groups → Super 8 → Semis → Final) ya Top-8 Champions Trophy shuru karein.</p>
            </div>
          </div>
          <div class="grid-2">
            <div class="card">
              <div class="card-title">20-Nation World Cup</div>
              <p class="card-sub" style="margin:6px 0 12px;">4 Groups of 5 → Super 8 → Semi-Finals → Grand Final with exact NRR & 2D Live Match.</p>
              <div class="btn-group">
                <button class="btn btn-primary" onclick="window.Tournaments.startTournament('WORLDCUP','T20I')">Start T20 World Cup</button>
                <button class="btn btn-gold" onclick="window.Tournaments.startTournament('WORLDCUP','ODI')">Start ODI World Cup</button>
              </div>
            </div>
            <div class="card">
              <div class="card-title">Champions Trophy (Top 8)</div>
              <p class="card-sub" style="margin:6px 0 12px;">Elite Top-8 nations battle across 2 groups + Semi-Finals & Final.</p>
              <div class="btn-group">
                <button class="btn btn-primary" onclick="window.Tournaments.startTournament('CHAMPIONS_TROPHY','ODI')">Start ODI CT</button>
                <button class="btn" onclick="window.Tournaments.startTournament('CHAMPIONS_TROPHY','T20I')">Start T20 CT</button>
              </div>
            </div>
          </div>
        ` : `
          <div class="card">
            <div class="card-header">
              <div>
                <div class="card-title">${t.name}</div>
                <div class="card-sub">Stage: <strong>${t.stage}</strong>${t.championId ? ` • Champion: ${getNation(t.championId).name}` : ''}</div>
              </div>
              <div class="btn-group">
                ${t.stage !== 'DONE' ? `<button class="btn btn-gold btn-sm" onclick="window.Tournaments.simAllNonUserMatches()">Quick Sim AI Matches</button>` : ''}
                <button class="btn btn-danger btn-sm" onclick="window.App.state.activeTournament=null;window.App.saveAndRefreshHeader();window.Tournaments.render();">New Tournament</button>
              </div>
            </div>
          </div>

          ${t.stage === 'KNOCKOUTS' || t.stage === 'DONE' ? `
            <div class="card">
              <div class="card-header"><div class="card-title">Knockout Bracket</div></div>
              <div class="bracket-grid">
                ${t.knockouts.semis.map(sf => `<div class="bracket-card">${renderFixtureRow(sf, 'TOURNAMENT')}</div>`).join('')}
                <div class="bracket-card final-card">
                  ${t.knockouts.final ? renderFixtureRow(t.knockouts.final, 'TOURNAMENT') : '<p class="card-sub">Grand Final unlocks after both Semi-Finals.</p>'}
                </div>
              </div>
            </div>
          ` : `
            <div class="grid-2">
              ${Object.keys(t.tables).map(g => renderTableHTML(t.stage === 'SUPER8' ? `Super 8 — ${g}` : `Group ${g}`, t.tables[g])).join('')}
            </div>
            <div class="card">
              <div class="card-header"><div class="card-title">Upcoming Fixtures (Your matches highlighted)</div></div>
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${[...t.fixtures].sort((a, b) => {
                  const u = state.userNation;
                  const aU = (a.teamA === u || a.teamB === u) && !a.played ? 0 : (a.played ? 2 : 1);
                  const bU = (b.teamA === u || b.teamB === u) && !b.played ? 0 : (b.played ? 2 : 1);
                  return aU - bU;
                }).slice(0, 18).map(f => renderFixtureRow(f, 'TOURNAMENT')).join('')}
              </div>
            </div>
          `}
        `
      ) : ''}

      ${activeSubTab === 'bilateral' ? `
        <div class="card">
          <div class="card-header"><div class="card-title">Schedule Bilateral or Tri-Series</div></div>
          <div class="grid-3">
            <div class="form-row">
              <label>Format</label>
              <select id="bil-format">
                <option value="T20I">T20I Series</option>
                <option value="ODI">ODI Series</option>
                <option value="TEST">5-Day Test Series (WTC)</option>
              </select>
            </div>
            <div class="form-row"><label>Opponent 1</label><select id="bil-opp1">${nationOpts}</select></div>
            <div class="form-row"><label>Opponent 2 (Tri-Series)</label><select id="bil-opp2">${nationOpts}</select></div>
          </div>
          <div class="btn-group">
            <button class="btn btn-primary" onclick="window.Tournaments.startBilateralOrTri('BILATERAL')">Start 3-Match Bilateral</button>
            <button class="btn btn-gold" onclick="window.Tournaments.startBilateralOrTri('TRISERIES')">Start Tri-Series Cup</button>
          </div>
        </div>
        ${s ? `
          <div class="card">
            <div class="card-header">
              <div class="card-title">${s.name}</div>
              <button class="btn btn-sm btn-danger" onclick="window.App.state.activeSeries=null;window.App.saveAndRefreshHeader();window.Tournaments.render();">End Series</button>
            </div>
            ${s.table ? renderTableHTML('Tri-Series Points Table', s.table) : ''}
            <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
              ${s.fixtures.map(f => renderFixtureRow(f, 'SERIES')).join('')}
              ${s.finalMatch ? renderFixtureRow(s.finalMatch, 'SERIES') : ''}
            </div>
          </div>
        ` : ''}
      ` : ''}

      ${activeSubTab === 'wtc' ? `
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">World Test Championship (WTC) Cycle</div>
              <div class="card-sub">Play Test matches in Exhibition or Bilateral Series to earn WTC points!</div>
            </div>
            <button class="btn btn-gold btn-sm" onclick="window.Tournaments.playWTCFinal()">Play WTC Final (Top 2)</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>#</th><th>Nation</th><th class="num">P</th><th class="num">W</th><th class="num">L</th><th class="num">D</th><th class="num">Pts</th><th class="num">PCT%</th></tr></thead>
              <tbody>
                ${state.wtcTable.map((r, i) => {
                  const n = getNation(r.id);
                  return `<tr>
                    <td>${i + 1}</td>
                    <td><span class="team-dot" style="background:${n.color};"></span>${n.name}</td>
                    <td class="num">${r.p}</td><td class="num">${r.w}</td><td class="num">${r.l}</td><td class="num">${r.d}</td>
                    <td class="num">${r.pts}</td><td class="num"><strong>${r.pct}%</strong></td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}
    `;
  }

  return {
    startTournament,
    startBilateralOrTri,
    playFixtureLive,
    simTournamentFixture,
    simAllNonUserMatches,
    simSeriesFixture,
    playWTCFinal,
    setSubTab,
    render
  };
})();
