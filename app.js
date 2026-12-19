// File: app.js
// Master Application Controller, Home HQ Dashboard, Season Progression, Modals & Save Backup

window.App = (() => {
  const state = window.GameStorage.load();
  let currentTab = 'home';

  function toast(msg) {
    const wrap = document.getElementById('toast-container');
    if (!wrap) return;
    const div = document.createElement('div');
    div.className = 'toast';
    div.textContent = msg;
    wrap.appendChild(div);
    setTimeout(() => { div.remove(); }, 3400);
  }

  function openModal(title, html) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = html;
    document.getElementById('modal-backdrop').classList.remove('hidden');
  }

  function closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
  }

  function updateBadges() {
    const unread = state.mail.filter(m => !m.read).length;
    ['hdr-mail-badge', 'nav-mail-badge'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.style.display = unread > 0 ? 'inline-block' : 'none';
      el.textContent = String(unread);
    });
  }

  function updateHeader() {
    const myNat = state.nations.find(n => n.id === state.userNation) || state.nations[0];
    document.getElementById('hdr-season-info').textContent = `Season ${state.season} • Week ${state.week} • ${myNat.name}`;
    document.getElementById('hdr-budget').textContent = `₹${state.budget} Cr`;
    document.getElementById('hdr-morale').textContent = `Morale ${state.morale}%`;
    updateBadges();
  }

  function saveAndRefreshHeader() {
    window.GameStorage.save(state);
    updateHeader();
  }

  function openTab(tabName) {
    currentTab = tabName;
    document.querySelectorAll('.tab-view').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
    });
    const target = document.getElementById(`tab-${tabName}`);
    if (target) target.classList.add('active');

    if (tabName === 'home') renderHome();
    else if (tabName === 'match') window.MatchEngine.render();
    else if (tabName === 'tournaments') window.Tournaments.render();
    else if (tabName === 'acl') window.ACL.render();
    else if (tabName === 'records') window.RecordsUI.render();
    else if (tabName === 'custom') window.CustomUI.render();
    else if (tabName === 'mail') window.MailSystem.render();
  }

  function changeUserNation(id) {
    state.userNation = id;
    saveAndRefreshHeader();
    renderHome();
  }

  // Advance Season: age players, heal injuries, restore stamina, retire 37+ legends into Hall of Fame, send new Sponsor offer
  function advanceSeason() {
    state.season += 1;
    state.week = 1;
    let retiredNames = [];

    state.players.forEach(p => {
      if (p.retired) return;
      p.age += 1;
      p.stamina = 100;
      p.injuredMatches = 0;
      if (p.age >= 38 || (p.age >= 37 && Math.random() < 0.45)) {
        p.retired = true;
        retiredNames.push(p.name);
        if (p.career.runs >= 300 || p.career.wickets >= 15 || p.ovr >= 88) {
          state.records.hallOfFame.unshift({
            name: p.name, country: p.country, runs: p.career.runs, wickets: p.career.wickets, season: state.season
          });
        }
      }
    });

    // Fresh Sponsor Offer for new season
    const sponsors = ['Abristan Energy', 'Crescent Motors', 'Royal Bank', 'SkyNet 5G'];
    const sp = sponsors[state.season % sponsors.length];
    window.MailSystem.pushMail('SPONSOR', `Season ${state.season} Sponsor Offer: ${sp}`,
      `${sp} naye season ke liye ₹12 Cr upfront + 4 wins par ₹18 Cr bonus offer kar raha hai.`,
      { name: sp, upfront: 12, bonus: 18, winsNeeded: 4 });

    if (retiredNames.length > 0) {
      window.MailSystem.pushMail('BOARD', `Season ${state.season} Retirements & Hall of Fame`,
        `Farewell to retiring stars: ${retiredNames.slice(0, 6).join(', ')}. Youth Academy mein naye trials khul gaye hain!`);
    }

    toast(`Welcome to Season ${state.season}! Youth Trials & New Sponsor ready.`);
    saveAndRefreshHeader();
    renderHome();
  }

  function importSaveFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        const migrated = window.GameStorage.migrateState(parsed);
        Object.assign(state, migrated);
        saveAndRefreshHeader();
        toast('Save file imported successfully!');
        renderHome();
      } catch (err) {
        toast('Invalid JSON save file.');
      }
    };
    reader.readAsText(file);
  }

  function resetAllData() {
    if (!confirm('Reset poora save data aur naye Season 2026 se shuru karein?')) return;
    const fresh = window.GameStorage.reset();
    Object.assign(state, fresh);
    saveAndRefreshHeader();
    toast('Fresh Career Started!');
    renderHome();
  }

  function renderHome() {
    const root = document.getElementById('tab-home');
    if (!root) return;
    const myNat = state.nations.find(n => n.id === state.userNation) || state.nations[0];
    const myAcl = state.aclTeams.find(t => t.id === state.userAclTeam) || state.aclTeams[0];
    const t20Rank = state.rankings.T20I.findIndex(r => r.id === myNat.id) + 1;
    const odiRank = state.rankings.ODI.findIndex(r => r.id === myNat.id) + 1;
    const testRank = state.rankings.TEST.findIndex(r => r.id === myNat.id) + 1;

    root.innerHTML = `
      <div class="hero">
        <div>
          <span class="pill pill-gold" style="margin-bottom:6px;display:inline-block;">2D PRO DOT ENGINE • 300 PLAYERS • 20 NATIONS</span>
          <h2><span class="team-dot" style="background:${myNat.color};width:14px;height:14px;"></span>${myNat.name} Cricket HQ</h2>
          <p>Rankings: T20I #${t20Rank} • ODI #${odiRank} • TEST #${testRank} • ACL Franchise: <strong>${myAcl.name}</strong></p>
        </div>
        <div class="btn-group">
          <button class="btn btn-primary" onclick="window.App.openTab('match')">${window.MatchEngine.hasActiveMatch() ? 'Resume 2D Match' : 'Play 2D Match'}</button>
          <button class="btn btn-gold" onclick="window.App.openTab('acl')">ACL T10 Auction</button>
          <button class="btn" onclick="window.App.openTab('tournaments')">20-Nation World Cup</button>
        </div>
      </div>

      <div class="grid-4">
        <div class="stat-box">
          <div class="stat-label">Board Budget</div>
          <div class="stat-val" style="color:#facc15;">₹${state.budget} Cr</div>
          <div class="card-sub">${state.activeSponsor ? state.activeSponsor.name : 'No Sponsor'}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">Team Morale</div>
          <div class="stat-val">${state.morale}%</div>
          <div class="progress-bar"><div class="progress-fill" style="width:${state.morale}%;"></div></div>
        </div>
        <div class="stat-box">
          <div class="stat-label">Board Trust</div>
          <div class="stat-val">${state.boardTrust}%</div>
          <div class="progress-bar"><div class="progress-fill" style="width:${state.boardTrust}%;background:#22c55e;"></div></div>
        </div>
        <div class="stat-box">
          <div class="stat-label">Fan Support</div>
          <div class="stat-val">${state.fanSupport}%</div>
          <div class="progress-bar"><div class="progress-fill" style="width:${state.fanSupport}%;background:#a855f7;"></div></div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header"><div class="card-title">Career & Season Control</div></div>
          <div class="form-row">
            <label>Manage National Team (20 Nations)</label>
            <select onchange="window.App.changeUserNation(this.value)">
              ${state.nations.map(n => `<option value="${n.id}" ${n.id === state.userNation ? 'selected' : ''}>${n.name} (${n.code})</option>`).join('')}
            </select>
          </div>
          <div class="btn-group">
            <button class="btn btn-success" onclick="window.App.advanceSeason()">Advance to Season ${state.season + 1}</button>
            <button class="btn" onclick="window.App.openTab('custom')">Youth Academy & Squad</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">Offline Save & Backup</div></div>
          <p class="card-sub" style="margin-bottom:10px;">Poora game 100% offline auto-save hota hai. Chahein toh JSON backup export ya restore karein.</p>
          <div class="btn-group">
            <button class="btn btn-primary btn-sm" onclick="window.GameStorage.exportJSON(window.App.state)">Export Save JSON</button>
            <label class="btn btn-sm" style="cursor:pointer;">Import Save JSON<input type="file" accept=".json" style="display:none;" onchange="window.App.importSaveFile(this.files[0])" /></label>
            <button class="btn btn-danger btn-sm" onclick="window.App.resetAllData()">Reset Career</button>
          </div>
        </div>
      </div>
    `;
  }

  function init() {
    updateHeader();
    renderHome();
  }

  window.addEventListener('DOMContentLoaded', init);

  return {
    state,
    toast,
    openModal,
    closeModal,
    updateBadges,
    saveAndRefreshHeader,
    openTab,
    changeUserNation,
    advanceSeason,
    importSaveFile,
    resetAllData
  };
})();
