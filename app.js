// ABRISTAN Cricket HQ — Main Controller (HQ, Squad C/VC Fix, 8 Bowling Sub-Categories, 15 Stadiums Rename)

let squadNationFilter = "ABR";
let stadiumRegionFilter = "All";

function switchTab(tab) {
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.toggle("active", p.id === "tab-" + tab));
  if (tab === "hq") renderHQ();
  if (tab === "squad") renderSquadTab();
  if (tab === "stadiums") renderStadiumsTab();
  if (tab === "tours") renderToursTab();
  if (tab === "cups") renderCupsTab();
  if (tab === "acl") renderACLTab();
  if (tab === "records") renderRecordsTab();
  if (tab === "custom") renderCustomTab();
  if (tab === "mail") renderMailTab();
}

function closeModal(id) {
  document.getElementById(id).classList.add("hidden");
}

function updateHeaderBranding() {
  document.getElementById("hdr-board-info").textContent = `Treasury: ${fmtAD(STATE.funds)} • 24 Nations • 15 Grounds`;
  const fl = document.getElementById("hdr-flag");
  if (STATE.custom.flag) { fl.src = STATE.custom.flag; fl.classList.remove("hidden"); }
  else fl.classList.add("hidden");
  updateMailBadge();
}

function renderHQ() {
  const cap = STATE.players.find(p => p.id === STATE.captainId);
  const vc = STATE.players.find(p => p.id === STATE.viceCaptainId);
  document.getElementById("tab-hq").innerHTML = `
    <div class="card">
      <div class="card-title">🏛️ Abristan Cricket Board (ACB) HQ</div>
      <div class="grid-3">
        <div class="stat-box"><div class="stat-val">${fmtAD(STATE.funds)}</div><div class="stat-lbl">Board Funds</div></div>
        <div class="stat-box"><div class="stat-val">${STATE.stadiums.length}</div><div class="stat-lbl">Stadiums</div></div>
        <div class="stat-box"><div class="stat-val">${STATE.players.length}</div><div class="stat-lbl">Global Players</div></div>
      </div>
      <div class="player-row" style="margin-top:10px;">
        <div>
          <strong>Captain:</strong> ${cap ? cap.name : 'Not Set'} <span class="pill pill-c">C</span><br>
          <strong>Vice-Captain:</strong> ${vc ? vc.name : 'Not Set'} <span class="pill pill-vc">VC</span>
        </div>
        <button class="btn-sm btn-blue" onclick="switchTab('squad')">Manage XI</button>
      </div>
    </div>

    <div class="card">
      <div class="card-title">⚡ Quick Exhibition Match</div>
      <div class="grid-2">
        <select id="q-opp">${STATE.nations.filter(n => n.code !== "ABR").map(n => `<option value="${n.code}">${n.name}</option>`).join("")}</select>
        <select id="q-fmt"><option>T20</option><option>ODI</option><option>Test</option><option>T10</option></select>
      </div>
      <button class="btn" style="width:100%;" onclick="launchQuickMatch()">🏏 Play Quick Match</button>
    </div>
  `;
}

function launchQuickMatch() {
  const opp = document.getElementById("q-opp").value;
  const fmt = document.getElementById("q-fmt").value;
  startMatchFlow({
    title: `Abristan vs ${opp}`,
    teamA: "ABR", teamB: opp, format: fmt,
    venue: STATE.stadiums[0].name
  });
}

// Point 1 Fixed: Captain & Vice-Captain Selection + 8 Bowling Sub-Categories
function renderSquadTab() {
  const el = document.getElementById("tab-squad");
  const list = STATE.players.filter(p => p.nation === squadNationFilter);
  const abrAll = STATE.players.filter(p => p.nation === "ABR");

  el.innerHTML = `
    <div class="card">
      <div class="card-title">👥 National Squads (24 Nations • 389 Players)</div>
      <select onchange="squadNationFilter=this.value;renderSquadTab()">
        ${STATE.nations.map(n => `<option value="${n.code}" ${squadNationFilter===n.code?'selected':''}>${n.name} (${n.code})</option>`).join("")}
      </select>

      ${squadNationFilter === "ABR" ? `
        <div class="grid-2" style="margin-bottom:8px;">
          <div>
            <label>👑 Select Captain (C)</label>
            <select onchange="setCaptain(this.value)">
              ${abrAll.map(p => `<option value="${p.id}" ${STATE.captainId===p.id?'selected':''}>${p.name}</option>`).join("")}
            </select>
          </div>
          <div>
            <label>⭐ Select Vice-Captain (VC)</label>
            <select onchange="setViceCaptain(this.value)">
              ${abrAll.map(p => `<option value="${p.id}" ${STATE.viceCaptainId===p.id?'selected':''}>${p.name}</option>`).join("")}
            </select>
          </div>
        </div>
      ` : ''}

      ${list.map((p, idx) => {
        const inXI = squadNationFilter === "ABR" && STATE.playingXI.includes(p.id);
        const isC = STATE.captainId === p.id;
        const isVC = STATE.viceCaptainId === p.id;
        return `
          <div class="player-row">
            <div>
              <span class="player-name" onclick="openPlayerProfile('${p.id}')">${idx+1}. ${p.name}</span>
              ${isC ? '<span class="pill pill-c">C</span>' : ''}
              ${isVC ? '<span class="pill pill-vc">VC</span>' : ''}
              ${p.role === 'WK' ? '<span class="pill pill-wk">WK</span>' : ''}
              <div class="player-meta">${p.batStyle} • <strong>${p.bowlSub}</strong></div>
              <div class="player-meta">BAT ${p.bat} | BOWL ${p.bowl}</div>
            </div>
            ${squadNationFilter === "ABR" ? `
              <div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;">
                <button class="btn-sm ${inXI?'btn':'btn-outline'}" onclick="toggleXI('${p.id}')">${inXI?'XI ✅':'Bench'}</button>
                <button class="btn-sm btn-gold" onclick="setCaptain('${p.id}')">C</button>
                <button class="btn-sm btn-blue" onclick="setViceCaptain('${p.id}')">VC</button>
              </div>
            ` : `<span class="pill">${p.role}</span>`}
          </div>`;
      }).join("")}
    </div>
  `;
}

function setCaptain(id) {
  STATE.captainId = id;
  if (STATE.viceCaptainId === id) {
    const alt = STATE.players.find(p => p.nation === "ABR" && p.id !== id);
    if (alt) STATE.viceCaptainId = alt.id;
  }
  saveState();
  renderSquadTab();
  showToast("Captain Updated!");
}

function setViceCaptain(id) {
  if (STATE.captainId === id) return showToast("Captain & Vice-Captain must be different!");
  STATE.viceCaptainId = id;
  saveState();
  renderSquadTab();
  showToast("Vice-Captain Updated!");
}

function toggleXI(id) {
  if (STATE.playingXI.includes(id)) {
    if (STATE.playingXI.length <= 1) return;
    STATE.playingXI = STATE.playingXI.filter(x => x !== id);
  } else {
    if (STATE.playingXI.length >= 11) return showToast("Playing XI already has 11 players! Remove someone first.");
    STATE.playingXI.push(id);
  }
  saveState();
  renderSquadTab();
}

// 15 Stadiums across 5 Regions + Rename
function renderStadiumsTab() {
  const el = document.getElementById("tab-stadiums");
  const regions = ["All", "Samayun", "Paristan", "Al Noor", "Zanooriz", "Kohistan"];
  const list = stadiumRegionFilter === "All" ? STATE.stadiums : STATE.stadiums.filter(s => s.region === stadiumRegionFilter);

  el.innerHTML = `
    <div class="card">
      <div class="card-title">🏟️ 15 Abristan Stadiums (5 Regions)</div>
      <div class="sub-tabs">
        ${regions.map(r => `<button class="sub-btn ${stadiumRegionFilter===r?'active':''}" onclick="stadiumRegionFilter='${r}';renderStadiumsTab()">${r}</button>`).join("")}
      </div>
      ${list.map(st => `
        <div class="player-row">
          <div>
            <strong>${st.name}</strong>
            <div class="player-meta">${st.city} (${st.region}) • Cap: ${st.capacity.toLocaleString()} • Pitch: ${st.pitch}</div>
          </div>
          <button class="btn-sm btn-gold" onclick="renameStadium('${st.id}')">✏️ Rename</button>
        </div>
      `).join("")}
    </div>
  `;
}

function renameStadium(id) {
  const st = STATE.stadiums.find(x => x.id === id);
  if (!st) return;
  const n = prompt("Enter new Stadium name:", st.name);
  if (n && n.trim()) {
    st.name = n.trim();
    saveState();
    renderStadiumsTab();
    showToast("Stadium Renamed!");
  }
}

function refreshAllUI() {
  updateHeaderBranding();
  const active = document.querySelector(".nav-btn.active")?.dataset.tab || "hq";
  switchTab(active);
}

window.addEventListener("DOMContentLoaded", () => {
  loadState();
  refreshAllUI();
});
