// ABRISTAN Cricket HQ — Main Controller v2.1 (HQ, Full Squad Editor, C/VC, Batting Types, Doesn't Bowl, 15 Stadiums)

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

function renderSquadTab() {
  const el = document.getElementById("tab-squad");
  const list = STATE.players.filter(p => p.nation === squadNationFilter);
  const abrAll = STATE.players.filter(p => p.nation === "ABR");

  el.innerHTML = `
    <div class="card">
      <div class="card-title">👥 National Squads (Full Player Editor)</div>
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
            <div style="flex:1;min-width:0;">
              <div>
                <span class="player-name" onclick="openPlayerProfile('${p.id}')">${idx+1}. ${p.name}</span>
                <span class="pill">#${p.jerseyNo}</span>
                ${isC ? '<span class="pill pill-c">C</span>' : ''}
                ${isVC ? '<span class="pill pill-vc">VC</span>' : ''}
                <span class="pill ${p.role==='WK'?'pill-wk':(p.role.includes('AR')?'pill-ok':'')}">${p.role}</span>
              </div>
              <div class="player-meta">${p.batStyle} (<strong>${p.batType || 'Balanced'}</strong>) • <strong>${p.bowlSub || "Doesn't Bowl"}</strong></div>
              <div class="player-meta">BAT ${p.bat} | BOWL ${p.bowl}</div>
            </div>
            <div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;max-width:135px;">
              <button class="btn-sm btn-purple" onclick="openEditPlayerModal('${p.id}')">✏️ Edit</button>
              ${squadNationFilter === "ABR" ? `
                <button class="btn-sm ${inXI?'btn':'btn-outline'}" onclick="toggleXI('${p.id}')">${inXI?'XI ✅':'Bench'}</button>
                <button class="btn-sm btn-gold" onclick="setCaptain('${p.id}')">C</button>
                <button class="btn-sm btn-blue" onclick="setViceCaptain('${p.id}')">VC</button>
              ` : ''}
            </div>
          </div>`;
      }).join("")}
    </div>
  `;
}

// Complete Player Attribute Editor Modal
function openEditPlayerModal(id) {
  const p = STATE.players.find(x => x.id === id);
  if (!p) return;
  document.getElementById("profile-modal-title").textContent = `✏️ Edit Player — ${p.name}`;
  const body = document.getElementById("profile-modal-body");

  body.innerHTML = `
    <div class="card">
      <div class="grid-2">
        <div>
          <label>Player Name</label>
          <input id="ed-name" value="${p.name}">
        </div>
        <div>
          <label>Jersey Number</label>
          <input id="ed-num" type="number" min="1" max="99" value="${p.jerseyNo}">
        </div>
      </div>

      <div class="grid-2">
        <div>
          <label>Role (Batsman / WK / Batting AR / Bowling AR / Bowler)</label>
          <select id="ed-role" onchange="autoSyncBowlOnRoleChange()">
            ${PLAYER_ROLES.map(r => `<option value="${r}" ${p.role===r?'selected':''}>${r}</option>`).join("")}
          </select>
        </div>
        <div>
          <label>Batting Hand</label>
          <select id="ed-batstyle">
            <option value="Right-Hand Bat" ${p.batStyle==='Right-Hand Bat'?'selected':''}>Right-Hand Bat</option>
            <option value="Left-Hand Bat" ${p.batStyle==='Left-Hand Bat'?'selected':''}>Left-Hand Bat</option>
          </select>
        </div>
      </div>

      <div class="grid-2">
        <div>
          <label>Batting Type / Mentality</label>
          <select id="ed-battype">
            ${BAT_TYPES.map(bt => `<option value="${bt}" ${(p.batType||'Balanced')===bt?'selected':''}>${bt}</option>`).join("")}
          </select>
        </div>
        <div>
          <label>Bowling Style (or Doesn't Bowl)</label>
          <select id="ed-bowlsub">
            ${BOWLING_SUBCATS.map(bs => `<option value="${bs}" ${(p.bowlSub||"Doesn't Bowl")===bs?'selected':''}>${bs}</option>`).join("")}
          </select>
        </div>
      </div>

      <div class="grid-2">
        <div>
          <label>Batting Rating (1–99)</label>
          <input id="ed-bat" type="number" min="1" max="99" value="${p.bat}">
        </div>
        <div>
          <label>Bowling Rating (1–99)</label>
          <input id="ed-bowl" type="number" min="1" max="99" value="${p.bowl}">
        </div>
      </div>

      <div class="grid-2">
        <div>
          <label>Batting Weak Point</label>
          <select id="ed-bweak">
            ${BAT_WEAKNESSES.map(w => `<option value="${w}" ${p.batWeakPoint===w?'selected':''}>${w}</option>`).join("")}
          </select>
        </div>
        <div>
          <label>Bowling Weak Point</label>
          <select id="ed-bwweak">
            ${BOWL_WEAKNESSES.map(w => `<option value="${w}" ${p.bowlWeakPoint===w?'selected':''}>${w}</option>`).join("")}
          </select>
        </div>
      </div>

      <button class="btn" style="width:100%;margin-top:6px;" onclick="saveEditedPlayer('${p.id}')">💾 Save Player Changes</button>
    </div>
  `;
  document.getElementById("profile-modal").classList.remove("hidden");
}

function autoSyncBowlOnRoleChange() {
  const role = document.getElementById("ed-role").value;
  const bs = document.getElementById("ed-bowlsub");
  if ((role === "BAT" || role === "WK") && bs.value !== "Doesn't Bowl") {
    bs.value = "Doesn't Bowl";
  } else if ((role === "BOWL" || role === "Batting AR" || role === "Bowling AR") && bs.value === "Doesn't Bowl") {
    bs.value = "Right Arm Fast Medium";
  }
}

function saveEditedPlayer(id) {
  const p = STATE.players.find(x => x.id === id);
  if (!p) return;
  const name = document.getElementById("ed-name").value.trim();
  if (!name) return showToast("Player name cannot be empty!");

  p.name = name;
  p.jerseyNo = Math.max(1, Math.min(99, Number(document.getElementById("ed-num").value) || p.jerseyNo));
  p.role = document.getElementById("ed-role").value;
  p.batStyle = document.getElementById("ed-batstyle").value;
  p.batType = document.getElementById("ed-battype").value;
  p.bowlSub = document.getElementById("ed-bowlsub").value;
  p.bat = Math.max(1, Math.min(99, Number(document.getElementById("ed-bat").value) || 50));
  p.bowl = p.bowlSub === "Doesn't Bowl"
    ? Math.min(30, Math.max(1, Number(document.getElementById("ed-bowl").value) || 20))
    : Math.max(1, Math.min(99, Number(document.getElementById("ed-bowl").value) || 50));
  p.batWeakPoint = document.getElementById("ed-bweak").value;
  p.bowlWeakPoint = document.getElementById("ed-bwweak").value;

  saveState();
  closeModal("profile-modal");
  renderSquadTab();
  showToast(`${p.name} updated successfully!`);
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
