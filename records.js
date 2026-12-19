// File: records.js
// Multi-Format Team Rankings (T20I / ODI / TEST), Career Batting & Bowling Leaderboards (Click player for Saved Maps!)

window.RecordsUI = (() => {
  let subTab = 'rankings';
  let rankFormat = 'T20I';

  function setSubTab(t) { subTab = t; render(); }
  function setRankFormat(f) { rankFormat = f; render(); }

  function render() {
    const root = document.getElementById('tab-records');
    if (!root) return;
    const state = window.App.state;
    const nMap = new Map(state.nations.map(n => [n.id, n]));

    const topBatters = [...state.players].sort((a, b) => b.career.runs - a.career.runs || b.bat - a.bat).slice(0, 15);
    const topBowlers = [...state.players].sort((a, b) => b.career.wickets - a.career.wickets || b.bowl - a.bowl).slice(0, 15);
    const rec = state.records;

    root.innerHTML = `
      <div class="subtabs">
        <button class="subtab ${subTab === 'rankings' ? 'active' : ''}" onclick="window.RecordsUI.setSubTab('rankings')">Team Rankings</button>
        <button class="subtab ${subTab === 'leaders' ? 'active' : ''}" onclick="window.RecordsUI.setSubTab('leaders')">Player Leaderboards</button>
        <button class="subtab ${subTab === 'history' ? 'active' : ''}" onclick="window.RecordsUI.setSubTab('history')">Records & Hall of Fame</button>
      </div>

      ${subTab === 'rankings' ? `
        <div class="card">
          <div class="card-header">
            <div class="card-title">ICC / Global Team Rankings (${rankFormat})</div>
            <div class="btn-group">
              ${['T20I', 'ODI', 'TEST'].map(f => `
                <button class="btn btn-sm ${rankFormat === f ? 'btn-primary' : ''}" onclick="window.RecordsUI.setRankFormat('${f}')">${f}</button>
              `).join('')}
            </div>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Rank</th><th>Nation</th><th class="num">Matches</th><th class="num">Rating</th></tr></thead>
              <tbody>
                ${state.rankings[rankFormat].map((r, i) => {
                  const n = nMap.get(r.id);
                  const hl = r.id === state.userNation ? 'style="background:rgba(56,189,248,0.12);font-weight:800;"' : '';
                  return `<tr ${hl}>
                    <td>#${i + 1}</td>
                    <td><span class="team-dot" style="background:${n ? n.color : '#fff'};"></span>${n ? n.name : r.id}</td>
                    <td class="num">${r.matches}</td>
                    <td class="num"><strong>${r.rating}</strong></td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}

      ${subTab === 'leaders' ? `
        <div class="grid-2">
          <div class="card">
            <div class="card-header"><div class="card-title">Top Run Scorers (Tap player for Shot Map)</div></div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Player</th><th>Nat</th><th class="num">M</th><th class="num">Runs</th><th class="num">HS</th><th class="num">6s</th></tr></thead>
                <tbody>
                  ${topBatters.map(p => `
                    <tr style="cursor:pointer;" onclick="window.ScorecardUI.openPlayerProfile('${p.id}')">
                      <td><strong style="color:#38bdf8;">${p.name}</strong> <span class="mini-tag ${p.batHand === 'LHB' ? 'lhb' : 'rhb'}">${p.batHand || 'RHB'}</span></td>
                      <td>${p.country}</td>
                      <td class="num">${p.career.matches}</td>
                      <td class="num"><strong>${p.career.runs}</strong></td>
                      <td class="num">${p.career.hs}</td>
                      <td class="num">${p.career.sixes}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><div class="card-title">Top Wicket Takers (Tap player for Pitch Map)</div></div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Player</th><th>Nat</th><th class="num">M</th><th class="num">Wkts</th><th class="num">Best</th></tr></thead>
                <tbody>
                  ${topBowlers.map(p => `
                    <tr style="cursor:pointer;" onclick="window.ScorecardUI.openPlayerProfile('${p.id}')">
                      <td><strong style="color:#38bdf8;">${p.name}</strong> <span class="card-sub">(${p.bowlType || p.role})</span></td>
                      <td>${p.country}</td>
                      <td class="num">${p.career.matches}</td>
                      <td class="num"><strong>${p.career.wickets}</strong></td>
                      <td class="num">${p.career.bestWkts}/${p.career.bestRuns === 999 ? 0 : p.career.bestRuns}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ` : ''}

      ${subTab === 'history' ? `
        <div class="grid-3">
          <div class="stat-box">
            <div class="stat-label">Highest Individual Score</div>
            <div class="stat-val">${rec.highestScore.val}</div>
            <div class="card-sub">${rec.highestScore.player} vs ${rec.highestScore.vs} (${rec.highestScore.format})</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Best Bowling Figures</div>
            <div class="stat-val">${rec.bestBowling.wkts}/${rec.bestBowling.runs === 999 ? 0 : rec.bestBowling.runs}</div>
            <div class="card-sub">${rec.bestBowling.player} vs ${rec.bestBowling.vs} (${rec.bestBowling.format})</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Highest Team Total</div>
            <div class="stat-val">${rec.highestTeam.val}</div>
            <div class="card-sub">${rec.highestTeam.team} vs ${rec.highestTeam.vs}</div>
          </div>
        </div>
        <div class="grid-2">
          <div class="card">
            <div class="card-header"><div class="card-title">World Cup & ACL Champions</div></div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              ${rec.worldCupChampions.map(c => `<div class="stat-box"><strong>WC ${c.season} (${c.format}):</strong> ${c.team}</div>`).join('') || '<p class="card-sub">No World Cup completed yet.</p>'}
              ${rec.aclChampions.map(c => `<div class="stat-box"><strong>ACL T10 ${c.season}:</strong> ${c.team}</div>`).join('') || '<p class="card-sub">No ACL season completed yet.</p>'}
            </div>
          </div>
          <div class="card">
            <div class="card-header"><div class="card-title">Hall of Fame (Retired Legends)</div></div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              ${rec.hallOfFame.map(h => `<div class="stat-box"><strong>${h.name}</strong> (${h.country}) • ${h.runs} Runs • ${h.wickets} Wkts • Retired S${h.season}</div>`).join('') || '<p class="card-sub">Legends enter Hall of Fame upon retirement (Age 37+).</p>'}
            </div>
          </div>
        </div>
      ` : ''}
    `;
  }

  return { setSubTab, setRankFormat, render };
})();
