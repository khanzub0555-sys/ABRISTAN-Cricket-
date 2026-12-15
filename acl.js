// ABRISTAN Cricket HQ — ACL T10 League (Team Rename, Manual Squad Builder, Manual Schedule & Venue)

let aclSubTab = "teams";
let aclEditTeamId = "acl1";

function renderACLTab() {
  const el = document.getElementById("tab-acl");
  el.innerHTML = `
    <div class="sub-tabs">
      <button class="sub-btn ${aclSubTab==='teams'?'active':''}" onclick="aclSubTab='teams';renderACLTab()">🏟️ Franchises & Rename</button>
      <button class="sub-btn ${aclSubTab==='squads'?'active':''}" onclick="aclSubTab='squads';renderACLTab()">👥 Manual Squads</button>
      <button class="sub-btn ${aclSubTab==='schedule'?'active':''}" onclick="aclSubTab='schedule';renderACLTab()">📅 Schedule & Play</button>
    </div>
    ${aclSubTab === "teams" ? renderACLTeams() : (aclSubTab === "squads" ? renderACLSquads() : renderACLSchedule())}
  `;
}

function renderACLTeams() {
  return `
    <div class="card">
      <div class="card-title">⚡ 10 ACL T10 Franchises (Rename Supported)</div>
      ${STATE.acl.teams.map(t => {
        const st = STATE.stadiums.find(s => s.id === t.home);
        return `
          <div class="player-row">
            <div>
              <strong>${t.name}</strong>
              <div class="player-meta">Home: ${st ? st.name : 'Abristan'} • Squad: ${t.squad.length} Players</div>
            </div>
            <button class="btn-sm btn-gold" onclick="renameACLTeam('${t.id}')">✏️ Rename</button>
          </div>`;
      }).join("")}
    </div>`;
}

function renameACLTeam(id) {
  const t = STATE.acl.teams.find(x => x.id === id);
  if (!t) return;
  const n = prompt("Enter new ACL Franchise name:", t.name);
  if (n && n.trim()) {
    t.name = n.trim();
    saveState();
    renderACLTab();
    showToast("ACL Team Renamed!");
  }
}

function renderACLSquads() {
  const team = STATE.acl.teams.find(t => t.id === aclEditTeamId) || STATE.acl.teams[0];
  const squadObjs = team.squad.map(id => STATE.players.find(p => p.id === id)).filter(Boolean);
  return `
    <div class="card">
      <div class="card-title">👥 Manual ACL Squad Builder (Domestic & Overseas)</div>
      <select onchange="aclEditTeamId=this.value;renderACLTab()">
        ${STATE.acl.teams.map(t => `<option value="${t.id}" ${t.id===team.id?'selected':''}>${t.name} (${t.squad.length})</option>`).join("")}
      </select>
      <label>Add Any Player from 24 Nations (389 Players)</label>
      <div style="display:flex;gap:6px;">
        <select id="acl-add-player" style="margin:0;">
          ${STATE.players.filter(p => !team.squad.includes(p.id)).slice(0, 120).map(p => `<option value="${p.id}">${p.name} (${p.nation} - ${p.role})</option>`).join("")}
        </select>
        <button class="btn-sm btn" onclick="addPlayerToACL('${team.id}')">➕ Add</button>
      </div>
      <div style="margin-top:10px;">
        ${squadObjs.map(p => `
          <div class="player-row">
            <div><span class="player-name" onclick="openPlayerProfile('${p.id}')">${p.name}</span> <span class="pill">${p.nation}</span></div>
            <button class="btn-sm btn-danger" onclick="removePlayerFromACL('${team.id}','${p.id}')">✕</button>
          </div>
        `).join("")}
      </div>
    </div>`;
}

function addPlayerToACL(tid) {
  const pid = document.getElementById("acl-add-player").value;
  const t = STATE.acl.teams.find(x => x.id === tid);
  if (t && pid && !t.squad.includes(pid)) {
    t.squad.push(pid);
    saveState();
    renderACLTab();
    showToast("Player added to ACL squad!");
  }
}

function removePlayerFromACL(tid, pid) {
  const t = STATE.acl.teams.find(x => x.id === tid);
  if (t) { t.squad = t.squad.filter(id => id !== pid); saveState(); renderACLTab(); }
}

function renderACLSchedule() {
  return `
    <div class="card">
      <div class="card-title">📅 Create Custom ACL Match</div>
      <div class="grid-2">
        <select id="acl-m-t1">${STATE.acl.teams.map(t => `<option value="${t.id}">${t.name}</option>`).join("")}</select>
        <select id="acl-m-t2">${STATE.acl.teams.map((t,i) => `<option value="${t.id}" ${i===1?'selected':''}>${t.name}</option>`).join("")}</select>
      </div>
      <select id="acl-m-venue">${STATE.stadiums.map(s => `<option value="${s.name}">${s.name} (${s.city})</option>`).join("")}</select>
      <button class="btn btn-gold" onclick="addACLMatch()">➕ Add to Schedule</button>
    </div>
    <div class="card">
      <div class="card-title">ACL Fixtures (${STATE.acl.schedule.length})</div>
      ${STATE.acl.schedule.map((fx, idx) => `
        <div class="player-row">
          <div>
            <strong>${fx.t1Name} vs ${fx.t2Name}</strong>
            <div class="player-meta">${fx.venue} ${fx.played ? `• <strong>${fx.result}</strong>` : ''}</div>
          </div>
          ${fx.played ? `<span class="pill pill-ok">Done</span>` : `<button class="btn-sm btn" onclick="playACLMatch(${idx})">▶️ Play</button>`}
        </div>
      `).join("") || '<div class="player-meta">No ACL matches scheduled yet.</div>'}
    </div>`;
}

function addACLMatch() {
  const id1 = document.getElementById("acl-m-t1").value;
  const id2 = document.getElementById("acl-m-t2").value;
  if (id1 === id2) return showToast("Select two different teams!");
  const t1 = STATE.acl.teams.find(x => x.id === id1);
  const t2 = STATE.acl.teams.find(x => x.id === id2);
  const venue = document.getElementById("acl-m-venue").value;
  STATE.acl.schedule.unshift({ id1, id2, t1Name: t1.name, t2Name: t2.name, venue, played: false, result: "" });
  saveState();
  renderACLTab();
  showToast("ACL Match Scheduled!");
}

function playACLMatch(idx) {
  const fx = STATE.acl.schedule[idx];
  const t1 = STATE.acl.teams.find(x => x.id === fx.id1);
  const t2 = STATE.acl.teams.find(x => x.id === fx.id2);
  startMatchFlow({
    title: `ACL T10: ${fx.t1Name} vs ${fx.t2Name}`,
    teamA: fx.t1Name, teamB: fx.t2Name, format: "T10", venue: fx.venue,
    squadA: t1.squad, squadB: t2.squad,
    onComplete: res => { fx.played = true; fx.result = res.resultText; }
  });
}
