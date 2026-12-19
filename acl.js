// File: acl.js
// 10-Team T10 ABRISTAN Champions League (ACL)
// Features: Franchise Selection, Retention + RTM Cards, Interactive Live Mega Auction (User vs AI bidding),
// 10-Team League Stage (Play 2D Live or Quick Sim), Points Table + NRR, Playoffs, Orange & Purple Cap!

window.ACL = (() => {
  function getTeam(id) {
    return window.App.state.aclTeams.find(t => t.id === id) || window.App.state.aclTeams[0];
  }

  function selectFranchise(teamId) {
    window.App.state.userAclTeam = teamId;
    window.App.saveAndRefreshHeader();
    render();
  }

  // Begin Retention Phase (retain up to 3 players + 2 RTM cards)
  function startNewSeason() {
    const state = window.App.state;
    // Reset purses and build previous-squad retention options
    state.aclTeams.forEach(t => {
      t.prevSquad = [...t.squad];
      t.retained = [];
      t.rtmLeft = 2;
      t.purse = 100;
    });

    // If first season (no previous squads), go straight to Mega Auction
    const hasPrev = state.aclTeams.some(t => t.prevSquad && t.prevSquad.length > 0);
    if (!hasPrev) {
      beginAuction();
    } else {
      state.acl.phase = 'RETENTION';
      window.App.saveAndRefreshHeader();
      render();
    }
  }

  function toggleRetain(playerId) {
    const state = window.App.state;
    const team = getTeam(state.userAclTeam);
    const idx = team.retained.indexOf(playerId);
    if (idx >= 0) {
      team.retained.splice(idx, 1);
      team.purse += 10;
    } else {
      if (team.retained.length >= 3) { window.App.toast('Max 3 retentions allowed!'); return; }
      team.retained.push(playerId);
      team.purse -= 10;
    }
    window.App.saveAndRefreshHeader();
    render();
  }

  function beginAuction() {
    const state = window.App.state;
    // AI teams retain up to 2 top players if they had previous squads
    state.aclTeams.forEach(t => {
      if (t.id !== state.userAclTeam && t.prevSquad && t.prevSquad.length > 0) {
        const top = t.prevSquad
          .map(pid => state.players.find(p => p.id === pid))
          .filter(Boolean)
          .sort((a, b) => b.ovr - a.ovr)
          .slice(0, 2);
        t.retained = top.map(p => p.id);
        t.purse = 100 - t.retained.length * 10;
      }
      t.squad = [...t.retained];
    });

    // Clear aclTeam on all non-retained players
    const retainedSet = new Set(state.aclTeams.flatMap(t => t.retained));
    state.players.forEach(p => {
      if (!retainedSet.has(p.id)) {
        p.prevAclTeam = p.aclTeam;
        p.aclTeam = null;
        p.aclPrice = 0;
      }
    });

    // Build sorted marquee auction pool (top 140 players from 300-player pool)
    const pool = state.players
      .filter(p => !p.retired && !retainedSet.has(p.id))
      .sort((a, b) => b.ovr - a.ovr)
      .slice(0, 145)
      .map(p => p.id);

    state.acl.phase = 'AUCTION';
    state.acl.auction = {
      pool,
      index: 0,
      currentBid: 0,
      highestTeamId: null,
      userPassed: false,
      log: ['ACL Mega Auction is LIVE! 10 Franchises • ₹100 Cr Purse • Max 14 Players per squad.']
    };
    setupCurrentLot();
    window.App.saveAndRefreshHeader();
    render();
  }

  function setupCurrentLot() {
    const state = window.App.state;
    const auc = state.acl.auction;
    if (!auc) return;
    if (auc.index >= auc.pool.length || state.aclTeams.every(t => t.squad.length >= 12)) {
      finalizeAuctionAndStartLeague();
      return;
    }
    const p = state.players.find(x => x.id === auc.pool[auc.index]);
    auc.currentBid = p ? p.basePrice : 0.5;
    auc.highestTeamId = null;
    auc.userPassed = false;
  }

  function aiMaxValuation(p) {
    if (p.ovr >= 92) return 14 + Math.random() * 5;
    if (p.ovr >= 86) return 8 + Math.random() * 5;
    if (p.ovr >= 80) return 4 + Math.random() * 3.5;
    return 1.5 + Math.random() * 2;
  }

  function userBid(inc) {
    const state = window.App.state;
    const auc = state.acl.auction;
    const userTeam = getTeam(state.userAclTeam);
    const p = state.players.find(x => x.id === auc.pool[auc.index]);
    if (!p) return;

    if (userTeam.squad.length >= 14) { window.App.toast('Your squad is full (14 players)!'); return; }
    const nextBid = auc.highestTeamId === null ? p.basePrice : Number((auc.currentBid + inc).toFixed(1));
    const slotsLeft = Math.max(0, 11 - userTeam.squad.length - 1);
    if (userTeam.purse - nextBid < slotsLeft * 0.5) {
      window.App.toast('Save enough purse to fill 11 players!');
      return;
    }

    auc.currentBid = nextBid;
    auc.highestTeamId = userTeam.id;

    // AI counter-bid chance
    const maxVal = aiMaxValuation(p);
    const aiRivals = state.aclTeams.filter(t => t.id !== userTeam.id && t.squad.length < 13 && t.purse >= nextBid + 1.5);
    if (aiRivals.length > 0 && nextBid < maxVal && Math.random() < 0.68) {
      const rival = aiRivals[Math.floor(Math.random() * aiRivals.length)];
      auc.currentBid = Number((nextBid + (nextBid >= 5 ? 1 : 0.5)).toFixed(1));
      auc.highestTeamId = rival.id;
      auc.log.unshift(`${rival.code} counter-bids ₹${auc.currentBid} Cr for ${p.name}!`);
    } else {
      // Sold to User!
      sellCurrentPlayer();
      return;
    }
    window.App.saveAndRefreshHeader();
    render();
  }

  function userPass() {
    const state = window.App.state;
    const auc = state.acl.auction;
    const p = state.players.find(x => x.id === auc.pool[auc.index]);
    if (!p) return;

    // If nobody bid yet, let AI bid up to valuation
    if (!auc.highestTeamId || auc.highestTeamId === state.userAclTeam) {
      const aiRivals = state.aclTeams.filter(t => t.id !== state.userAclTeam && t.squad.length < 13 && t.purse >= p.basePrice + 0.5);
      if (aiRivals.length > 0) {
        const winner = aiRivals[Math.floor(Math.random() * aiRivals.length)];
        auc.highestTeamId = winner.id;
        auc.currentBid = Number(Math.min(winner.purse - 2, Math.max(p.basePrice, aiMaxValuation(p) * 0.7)).toFixed(1));
      }
    }
    sellCurrentPlayer();
  }

  function useRTM() {
    const state = window.App.state;
    const auc = state.acl.auction;
    const userTeam = getTeam(state.userAclTeam);
    const p = state.players.find(x => x.id === auc.pool[auc.index]);
    if (!p || userTeam.rtmLeft <= 0 || p.prevAclTeam !== userTeam.id) return;
    if (userTeam.purse < auc.currentBid) { window.App.toast('Insufficient purse for RTM!'); return; }
    userTeam.rtmLeft -= 1;
    auc.highestTeamId = userTeam.id;
    auc.log.unshift(`RTM CARD USED! ${userTeam.code} matches ₹${auc.currentBid} Cr for ${p.name}!`);
    sellCurrentPlayer();
  }

  function sellCurrentPlayer() {
    const state = window.App.state;
    const auc = state.acl.auction;
    const p = state.players.find(x => x.id === auc.pool[auc.index]);
    if (p && auc.highestTeamId) {
      const team = getTeam(auc.highestTeamId);
      team.squad.push(p.id);
      team.purse = Number(Math.max(0, team.purse - auc.currentBid).toFixed(1));
      p.aclTeam = team.id;
      p.aclPrice = auc.currentBid;
      auc.log.unshift(`SOLD! ${p.name} (${p.role}, OVR ${p.ovr}) → ${team.name} for ₹${auc.currentBid} Cr`);
    } else if (p) {
      auc.log.unshift(`UNSOLD: ${p.name}`);
    }
    if (auc.log.length > 25) auc.log.pop();
    auc.index += 1;
    setupCurrentLot();
    window.App.saveAndRefreshHeader();
    render();
  }

  function autoCompleteAuction() {
    const state = window.App.state;
    const auc = state.acl.auction;
    if (!auc) return;

    while (auc.index < auc.pool.length) {
      const needTeams = state.aclTeams.filter(t => t.squad.length < 13);
      if (needTeams.length === 0) break;
      const p = state.players.find(x => x.id === auc.pool[auc.index]);
      // Pick team with fewest players and enough purse
      needTeams.sort((a, b) => a.squad.length - b.squad.length || b.purse - a.purse);
      const buyer = needTeams[0];
      const price = Number(Math.min(Math.max(0.5, buyer.purse * 0.22), Math.max(p.basePrice, aiMaxValuation(p) * 0.65)).toFixed(1));
      buyer.squad.push(p.id);
      buyer.purse = Number(Math.max(0, buyer.purse - price).toFixed(1));
      p.aclTeam = buyer.id;
      p.aclPrice = price;
      auc.index += 1;
    }

    // Safety top-up so every single franchise has at least 11 players
    const unsold = state.players.filter(p => !p.retired && !p.aclTeam).sort((a, b) => b.ovr - a.ovr);
    state.aclTeams.forEach(t => {
      while (t.squad.length < 11 && unsold.length > 0) {
        const p = unsold.shift();
        t.squad.push(p.id);
        p.aclTeam = t.id;
        p.aclPrice = 0.5;
      }
    });

    finalizeAuctionAndStartLeague();
  }

  function finalizeAuctionAndStartLeague() {
    const state = window.App.state;
    const ids = state.aclTeams.map(t => t.id);
    const fixtures = [];
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        fixtures.push({
          id: `ACL_${i}_${j}`,
          stage: 'League',
          teamA: ids[i],
          teamB: ids[j],
          played: false,
          winnerId: null,
          summary: ''
        });
      }
    }
    // Shuffle fixture order so rounds feel natural
    fixtures.sort(() => Math.random() - 0.5);

    state.acl.phase = 'LEAGUE';
    state.acl.season = state.season;
    state.acl.fixtures = fixtures;
    state.acl.table = ids.map(id => ({ id, p: 0, w: 0, l: 0, pts: 0, rf: 0, of: 0, ra: 0, oa: 0, nrr: 0 }));
    state.acl.playoffs = null;
    window.App.toast('ACL Mega Auction Complete! T10 League Stage is LIVE!');
    window.App.saveAndRefreshHeader();
    render();
  }

  function updateAclTable(idA, idB, winnerId, rAVal, oAVal, rBVal, oBVal) {
    const table = window.App.state.acl.table;
    const rA = table.find(x => x.id === idA);
    const rB = table.find(x => x.id === idB);
    if (!rA || !rB) return;
    rA.p += 1; rB.p += 1;
    if (winnerId === idA) { rA.w += 1; rA.pts += 2; rB.l += 1; }
    else { rB.w += 1; rB.pts += 2; rA.l += 1; }
    rA.rf += rAVal; rA.of += Math.max(0.1, oAVal);
    rA.ra += rBVal; rA.oa += Math.max(0.1, oBVal);
    rB.rf += rBVal; rB.of += Math.max(0.1, oBVal);
    rB.ra += rAVal; rB.oa += Math.max(0.1, oAVal);
    [rA, rB].forEach(r => {
      r.nrr = Number(((r.rf / Math.max(0.1, r.of)) - (r.ra / Math.max(0.1, r.oa))).toFixed(2));
    });
    table.sort((a, b) => (b.pts - a.pts) || (b.nrr - a.nrr));
  }

  function findAclFix(fixId) {
    const acl = window.App.state.acl;
    let fix = acl.fixtures.find(f => f.id === fixId);
    if (!fix && acl.playoffs) {
      fix = [acl.playoffs.q1, acl.playoffs.elim, acl.playoffs.q2, acl.playoffs.final].find(f => f && f.id === fixId);
    }
    return fix;
  }

  function playLive(fixId) {
    const state = window.App.state;
    const fix = findAclFix(fixId);
    if (!fix || fix.played) return;
    const userId = state.userAclTeam;
    const isUserB = fix.teamB === userId;
    const teamA = getTeam(isUserB ? fix.teamB : fix.teamA);
    const teamB = getTeam(isUserB ? fix.teamA : fix.teamB);

    window.MatchEngine.startMatchSetup({
      format: 'T10',
      teamA,
      teamB,
      teamAXI: window.MatchEngine.pickPlayingXI(state.players, teamA.id, true),
      teamBXI: window.MatchEngine.pickPlayingXI(state.players, teamB.id, true),
      isAcl: true,
      contextLabel: `ACL T10 • ${fix.stage}`,
      onFinish: (m) => {
        fix.played = true;
        fix.winnerId = m.winnerId;
        const i1 = m.innings[0];
        const i2 = m.innings[1];
        fix.summary = i1 && i2 ? `${i1.batTeam.code} ${i1.runs}/${i1.wickets} vs ${i2.batTeam.code} ${i2.runs}/${i2.wickets}` : m.resultText;
        if (fix.stage === 'League' && i1 && i2) {
          const ov1 = i1.wickets >= 10 ? 10 : Math.max(0.1, i1.balls / 6);
          const ov2 = i2.wickets >= 10 ? 10 : Math.max(0.1, i2.balls / 6);
          updateAclTable(i1.batTeam.id, i2.batTeam.id, fix.winnerId, i1.runs, ov1, i2.runs, ov2);
        }
        checkAclProgression();
        window.App.saveAndRefreshHeader();
      }
    });
  }

  function simOne(fixId) {
    const state = window.App.state;
    const fix = findAclFix(fixId);
    if (!fix || fix.played) return;
    const tA = getTeam(fix.teamA);
    const tB = getTeam(fix.teamB);
    const xiA = window.MatchEngine.pickPlayingXI(state.players, tA.id, true);
    const xiB = window.MatchEngine.pickPlayingXI(state.players, tB.id, true);
    const res = window.MatchEngine.quickSimFixture(tA, tB, xiA, xiB, 'T10');

    // Credit ACL career runs/wickets for simulated matches too (for Orange/Purple Cap!)
    const pMap = new Map(state.players.map(p => [p.id, p]));
    [res.i1, res.i2].forEach(inn => {
      Object.entries(inn.bRuns).forEach(([pid, r]) => { const p = pMap.get(pid); if (p) p.career.aclRuns += r; });
      Object.entries(inn.bWkts).forEach(([pid, w]) => { const p = pMap.get(pid); if (p) p.career.aclWickets += w; });
    });

    fix.played = true;
    fix.winnerId = res.winnerId;
    fix.summary = res.summary;
    if (fix.stage === 'League') {
      updateAclTable(tA.id, tB.id, res.winnerId, res.i1.runs, res.i1.oversFaced, res.i2.runs, res.i2.oversFaced);
    }
    checkAclProgression();
    window.App.saveAndRefreshHeader();
    render();
  }

  function simNextAiRound() {
    const state = window.App.state;
    const userId = state.userAclTeam;
    let count = 0;
    for (const f of state.acl.fixtures) {
      if (!f.played && f.teamA !== userId && f.teamB !== userId) {
        simOne(f.id);
        count++;
        if (count >= 5) break;
      }
    }
    if (count === 0) window.App.toast('No AI league matches left — play or sim your match!');
  }

  function checkAclProgression() {
    const state = window.App.state;
    const acl = state.acl;
    if (acl.phase === 'LEAGUE' && acl.fixtures.every(f => f.played)) {
      const top4 = acl.table.slice(0, 4).map(r => r.id);
      acl.phase = 'PLAYOFFS';
      acl.playoffs = {
        q1: { id: 'ACL_Q1', stage: 'Qualifier 1', teamA: top4[0], teamB: top4[1], played: false, winnerId: null, summary: '' },
        elim: { id: 'ACL_ELIM', stage: 'Eliminator', teamA: top4[2], teamB: top4[3], played: false, winnerId: null, summary: '' },
        q2: null,
        final: null
      };
      window.App.toast('ACL Playoffs Unlocked!');
    } else if (acl.phase === 'PLAYOFFS' && acl.playoffs) {
      const po = acl.playoffs;
      if (po.q1.played && po.elim.played && !po.q2) {
        const q1Loser = po.q1.winnerId === po.q1.teamA ? po.q1.teamB : po.q1.teamA;
        po.q2 = { id: 'ACL_Q2', stage: 'Qualifier 2', teamA: q1Loser, teamB: po.elim.winnerId, played: false, winnerId: null, summary: '' };
      }
      if (po.q1.played && po.q2 && po.q2.played && !po.final) {
        po.final = { id: 'ACL_FINAL', stage: 'ACL GRAND FINAL', teamA: po.q1.winnerId, teamB: po.q2.winnerId, played: false, winnerId: null, summary: '' };
      }
      if (po.final && po.final.played) {
        acl.phase = 'COMPLETE';
        const champ = getTeam(po.final.winnerId);
        champ.titles += 1;
        state.records.aclChampions.unshift({ season: state.season, team: champ.name });
        window.MailSystem.pushMail('BOARD', `${champ.name} lift the ACL T10 Trophy!`,
          `Season ${state.season} ACL Grand Final mein ${champ.name} ne shandaar jeet darj ki!`);
        window.App.toast(`ACL CHAMPIONS: ${champ.name}!`);
      }
    }
  }

  function render() {
    const root = document.getElementById('tab-acl');
    if (!root) return;
    const state = window.App.state;
    const acl = state.acl;
    const userTeam = getTeam(state.userAclTeam);

    if (acl.phase === 'SETUP' || acl.phase === 'COMPLETE') {
      root.innerHTML = `
        <div class="hero">
          <div>
            <h2>ABRISTAN Champions League (ACL T10)</h2>
            <p>10 Franchises • Live Mega Auction (Retention + RTM) • Play 2D Live or Quick Sim • Orange & Purple Cap</p>
          </div>
          <button class="btn btn-gold" onclick="window.ACL.startNewSeason()">
            ${acl.phase === 'COMPLETE' ? 'Start Next ACL Season' : 'Enter ACL Mega Auction'}
          </button>
        </div>
        <div class="card">
          <div class="card-header"><div class="card-title">Select Your ACL Franchise (${userTeam.name})</div></div>
          <div class="grid-3">
            ${state.aclTeams.map(t => `
              <div class="stat-box" style="cursor:pointer;${t.id === state.userAclTeam ? 'border:2px solid #facc15;background:rgba(250,204,21,0.08);' : ''}" onclick="window.ACL.selectFranchise('${t.id}')">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong><span class="team-dot" style="background:${t.color};"></span>${t.name}</strong>
                  <span class="pill pill-gold">${t.titles} ★</span>
                </div>
                <div class="card-sub" style="margin-top:4px;">${t.city} • Squad: ${t.squad.length}</div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
      return;
    }

    if (acl.phase === 'RETENTION') {
      const prevPlayers = (userTeam.prevSquad || []).map(id => state.players.find(p => p.id === id)).filter(Boolean);
      root.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Pre-Auction Retentions — ${userTeam.name}</div>
              <div class="card-sub">Retain up to 3 players (₹10 Cr each) + you get 2 RTM cards in the auction! Purse left: ₹${userTeam.purse} Cr</div>
            </div>
            <button class="btn btn-gold" onclick="window.ACL.beginAuction()">Lock Retentions & Start Auction</button>
          </div>
          <div class="grid-3">
            ${prevPlayers.map(p => {
              const kept = userTeam.retained.includes(p.id);
              return `
                <div class="stat-box" style="cursor:pointer;${kept ? 'border-color:#22c55e;background:rgba(34,197,94,0.12);' : ''}" onclick="window.ACL.toggleRetain('${p.id}')">
                  <strong>${p.name}</strong> <span class="pill pill-blue">${p.role}</span>
                  <div class="card-sub">OVR ${p.ovr} • BAT ${p.bat} • BWL ${p.bowl}</div>
                  <div style="margin-top:6px;font-size:11px;font-weight:800;color:${kept ? '#4ade80' : '#94a3b8'};">${kept ? 'RETAINED (₹10 Cr)' : 'Tap to Retain'}</div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
      return;
    }

    if (acl.phase === 'AUCTION') {
      const auc = acl.auction;
      const p = state.players.find(x => x.id === auc.pool[auc.index]);
      const leader = auc.highestTeamId ? getTeam(auc.highestTeamId) : null;
      const canRtm = p && p.prevAclTeam === userTeam.id && userTeam.rtmLeft > 0 && leader && leader.id !== userTeam.id;

      root.innerHTML = `
        <div class="auction-stage">
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
            <span class="pill pill-gold">${userTeam.name} Purse: ₹${userTeam.purse} Cr</span>
            <span class="pill pill-blue">Squad: ${userTeam.squad.length}/14 • RTM: ${userTeam.rtmLeft}</span>
            <span class="pill pill-purple">Lot ${auc.index + 1} / ${auc.pool.length}</span>
          </div>
          ${p ? `
            <div style="font-size:22px;font-weight:900;">${p.name}</div>
            <div class="card-sub" style="margin-top:4px;">${p.country} • ${p.role} (${p.style}) • Age ${p.age} • OVR <strong>${p.ovr}</strong> (BAT ${p.bat} / BWL ${p.bowl})</div>
            <div class="bid-amount">₹${auc.currentBid} Cr</div>
            <div style="font-size:13px;margin-bottom:14px;">
              ${leader ? `Highest Bidder: <strong style="color:#38bdf8;">${leader.name}</strong>` : `Base Price: ₹${p.basePrice} Cr (Opening Bid)`}
            </div>
            <div class="btn-group" style="justify-content:center;">
              <button class="btn btn-success" onclick="window.ACL.userBid(0.5)">Bid +₹0.5 Cr</button>
              <button class="btn btn-primary" onclick="window.ACL.userBid(1)">Bid +₹1.0 Cr</button>
              ${canRtm ? `<button class="btn btn-gold" onclick="window.ACL.useRTM()">Use RTM Card</button>` : ''}
              <button class="btn btn-danger" onclick="window.ACL.userPass()">Pass Lot</button>
              <button class="btn" onclick="window.ACL.autoCompleteAuction()">Auto-Complete Auction</button>
            </div>
          ` : ''}
        </div>
        <div class="grid-2">
          <div class="card">
            <div class="card-header"><div class="card-title">Live Auction Feed</div></div>
            <div class="comm-feed">${auc.log.map(l => `<div class="comm-item">${l}</div>`).join('')}</div>
          </div>
          <div class="card">
            <div class="card-header"><div class="card-title">Franchise Purses & Squads</div></div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Team</th><th class="num">Squad</th><th class="num">Purse</th></tr></thead>
                <tbody>
                  ${state.aclTeams.map(t => `
                    <tr ${t.id === userTeam.id ? 'style="background:rgba(250,204,21,0.1);font-weight:800;"' : ''}>
                      <td><span class="team-dot" style="background:${t.color};"></span>${t.name}</td>
                      <td class="num">${t.squad.length}/14</td>
                      <td class="num">₹${t.purse} Cr</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
      return;
    }

    // LEAGUE or PLAYOFFS View
    const orangeCap = [...state.players].filter(p => p.career.aclRuns > 0).sort((a, b) => b.career.aclRuns - a.career.aclRuns)[0];
    const purpleCap = [...state.players].filter(p => p.career.aclWickets > 0).sort((a, b) => b.career.aclWickets - a.career.aclWickets)[0];
    const upcomingUser = acl.fixtures.filter(f => !f.played && (f.teamA === userTeam.id || f.teamB === userTeam.id));

    root.innerHTML = `
      <div class="hero">
        <div>
          <h2>ACL T10 — Season ${acl.season} (${acl.phase})</h2>
          <p>Managing <strong>${userTeam.name}</strong> • Play 2D Live or Quick Sim every match.</p>
        </div>
        <div class="btn-group">
          ${acl.phase === 'LEAGUE' ? `<button class="btn btn-gold" onclick="window.ACL.simNextAiRound()">Sim 5 AI Matches</button>` : ''}
          <button class="btn btn-danger btn-sm" onclick="window.ACL.startNewSeason()">Restart Auction</button>
        </div>
      </div>

      <div class="grid-2">
        <div class="stat-box" style="border-color:#f97316;">
          <div class="stat-label" style="color:#fb923c;">Orange Cap (Most ACL Runs)</div>
          <div style="font-size:15px;font-weight:900;margin-top:3px;">${orangeCap ? `${orangeCap.name} — ${orangeCap.career.aclRuns} runs` : 'Play matches to unlock'}</div>
        </div>
        <div class="stat-box" style="border-color:#a855f7;">
          <div class="stat-label" style="color:#d8b4fe;">Purple Cap (Most ACL Wickets)</div>
          <div style="font-size:15px;font-weight:900;margin-top:3px;">${purpleCap ? `${purpleCap.name} — ${purpleCap.career.aclWickets} wkts` : 'Play matches to unlock'}</div>
        </div>
      </div>

      ${acl.phase === 'PLAYOFFS' && acl.playoffs ? `
        <div class="card">
          <div class="card-header"><div class="card-title">ACL T10 Playoffs Bracket</div></div>
          <div class="grid-2">
            ${[acl.playoffs.q1, acl.playoffs.elim, acl.playoffs.q2, acl.playoffs.final].filter(Boolean).map(f => {
              const tA = getTeam(f.teamA), tB = getTeam(f.teamB);
              return `
                <div class="stat-box ${f.id === 'ACL_FINAL' ? 'final-card' : ''}">
                  <span class="pill pill-gold">${f.stage}</span>
                  <div style="font-weight:800;margin:6px 0;">${tA.name} vs ${tB.name}</div>
                  ${f.played ? `<div class="card-sub" style="color:#86efac;">${f.summary} • Winner: ${getTeam(f.winnerId).code}</div>` : `
                    <div class="btn-group">
                      <button class="btn btn-primary btn-sm" onclick="window.ACL.playLive('${f.id}')">Play 2D Live</button>
                      <button class="btn btn-sm" onclick="window.ACL.simOne('${f.id}')">Quick Sim</button>
                    </div>
                  `}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      <div class="grid-2">
        <div class="card">
          <div class="card-header"><div class="card-title">ACL Points Table</div></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Team</th><th class="num">P</th><th class="num">W</th><th class="num">L</th><th class="num">NRR</th><th class="num">Pts</th></tr></thead>
              <tbody>
                ${acl.table.map((r, i) => {
                  const t = getTeam(r.id);
                  const hl = r.id === userTeam.id ? 'style="background:rgba(250,204,21,0.12);font-weight:800;"' : '';
                  return `<tr ${hl}>
                    <td>${i + 1}. <span class="team-dot" style="background:${t.color};"></span>${t.code}</td>
                    <td class="num">${r.p}</td><td class="num">${r.w}</td><td class="num">${r.l}</td>
                    <td class="num">${r.nrr >= 0 ? '+' + r.nrr.toFixed(2) : r.nrr.toFixed(2)}</td>
                    <td class="num"><strong>${r.pts}</strong></td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">Your Upcoming Fixtures (${upcomingUser.length})</div></div>
          <div style="display:flex;flex-direction:column;gap:8px;max-height:380px;overflow-y:auto;">
            ${(upcomingUser.length > 0 ? upcomingUser : acl.fixtures.filter(f => !f.played).slice(0, 8)).map(f => {
              const tA = getTeam(f.teamA), tB = getTeam(f.teamB);
              return `
                <div class="stat-box" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                  <div><strong>${tA.code} vs ${tB.code}</strong><div class="card-sub">${tA.name} vs ${tB.name}</div></div>
                  <div class="btn-group">
                    <button class="btn btn-primary btn-sm" onclick="window.ACL.playLive('${f.id}')">Play 2D Live</button>
                    <button class="btn btn-sm" onclick="window.ACL.simOne('${f.id}')">Quick Sim</button>
                  </div>
                </div>
              `;
            }).join('') || '<p class="card-sub">All League fixtures completed!</p>'}
          </div>
        </div>
      </div>
    `;
  }

  return {
    selectFranchise,
    startNewSeason,
    toggleRetain,
    beginAuction,
    userBid,
    userPass,
    useRTM,
    autoCompleteAuction,
    playLive,
    simOne,
    simNextAiRound,
    render
  };
})();
