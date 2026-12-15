// ABRISTAN Cricket HQ — Storage, Auto-Migration v2.2 & 3-Slot / JSON Backup
const STORAGE_KEY = "abristan_cricket_final_v1";

let STATE = null;

function createFreshState() {
  const { nations, players } = buildAllNationsAndPlayers();
  const abrIds = players.filter(p => p.nation === "ABR").map(p => p.id);
  const aclTeams = JSON.parse(JSON.stringify(DEFAULT_ACL_TEAMS));
  const pool = [...players];
  aclTeams.forEach((t, ti) => {
    t.squad = pool.slice(ti * 11, ti * 11 + 11).map(p => p.id);
  });

  return {
    version: 2.2,
    funds: 555000000,
    nations,
    players,
    playingXI: abrIds.slice(0, 11),
    captainId: "abr1",
    viceCaptainId: "abr5",
    stadiums: JSON.parse(JSON.stringify(DEFAULT_STADIUMS)),
    sponsors: JSON.parse(JSON.stringify(DEFAULT_SPONSORS)),
    tours: [],
    tournaments: { wcODI: null, wcT20: null, ctODI: null },
    acl: { teams: aclTeams, schedule: [], activeSeason: 1, mode: "manual" },
    h2h: {},
    custom: {
      flag: "",
      nationalEmblem: "",
      boardEmblem: "",
      sponsorText: "MUSK",
      jerseys: {
        Test: { bg: "#f8fafc", accent: "#1d4ed8", text: "#1e3a8a", img: "" },
        ODI:  { bg: "#1d4ed8", accent: "#eab308", text: "#ffffff", img: "" },
        T20:  { bg: "#1d4ed8", accent: "#10b981", text: "#ffffff", img: "" }
      },
      helmet: { color: "#1e3a8a", img: "" }
    },
    mails: [
      {
        id: "m_welcome",
        from: "ACB Secretariat <board@abristancricket.ab>",
        subject: "Welcome to ABRISTAN Cricket HQ (555M AD Approved)",
        body: "Board treasury of 555.00M AD is active. All 15 stadiums across 5 regions and 21-man national squad are registered.",
        date: "2026-12-15",
        type: "board",
        read: false
      }
    ]
  };
}

function normalizeSponsorType(t) {
  if (t === "Title" || t === "Match / Series / Tournament") return "Match / Series / Tournament";
  if (t === "Streaming" || t === "Streaming Partner") return "Streaming Partner";
  return "Team Sponsor";
}

function migrateState(saved) {
  const fresh = createFreshState();
  if (!saved || typeof saved !== "object") return fresh;

  if (typeof saved.funds === "number" && saved.funds >= 0) fresh.funds = saved.funds;
  if (Array.isArray(saved.stadiums) && saved.stadiums.length >= 15) fresh.stadiums = saved.stadiums;
  if (Array.isArray(saved.sponsors) && saved.sponsors.length > 0) {
    fresh.sponsors = saved.sponsors.map(s => ({
      id: s.id || ("sp_" + Math.random().toString(36).slice(2, 7)),
      title: (s.title || (s.name ? s.name.split(" ")[0] : "SPONSOR")).toUpperCase(),
      name: s.name || s.title || "Sponsor",
      type: normalizeSponsorType(s.type),
      value: Number(s.value) || 15
    }));
  }
  if (Array.isArray(saved.tours)) fresh.tours = saved.tours;
  if (saved.tournaments) fresh.tournaments = { ...fresh.tournaments, ...saved.tournaments };
  if (saved.acl && Array.isArray(saved.acl.teams)) fresh.acl = { ...fresh.acl, ...saved.acl };
  if (saved.h2h) fresh.h2h = saved.h2h;
  if (saved.custom) {
    fresh.custom = { ...fresh.custom, ...saved.custom };
    delete fresh.custom.sponsorLogo;
  }
  if (Array.isArray(saved.mails) && saved.mails.length > 0) fresh.mails = saved.mails;

  if (Array.isArray(saved.players) && saved.players.length > 0) {
    const savedMap = new Map(saved.players.map(p => [p.id, p]));
    fresh.players = fresh.players.map(fp => {
      const sp = savedMap.get(fp.id);
      if (!sp) return fp;
      let role = sp.role || fp.role;
      if (role === "AR") role = (sp.bat >= sp.bowl) ? "Batting AR" : "Bowling AR";
      let bowlSub = sp.bowlSub;
      if (!BOWLING_SUBCATS.includes(bowlSub)) bowlSub = fp.bowlSub;
      if ((saved.version || 0) < 2.1 && (role === "BAT" || role === "WK") && fp.bowlSub === "Doesn't Bowl") {
        bowlSub = "Doesn't Bowl";
      }
      return {
        ...fp,
        ...sp,
        role,
        batStyle: sp.batStyle || fp.batStyle,
        batType: BAT_TYPES.includes(sp.batType) ? sp.batType : fp.batType,
        bowlSub,
        batWeakPoint: sp.batWeakPoint || fp.batWeakPoint,
        bowlWeakPoint: sp.bowlWeakPoint || fp.bowlWeakPoint,
        stats: sp.stats || fp.stats,
        logs: Array.isArray(sp.logs) ? sp.logs : []
      };
    });
  }

  if (Array.isArray(saved.playingXI) && saved.playingXI.length === 11) {
    const validIds = new Set(fresh.players.map(p => p.id));
    if (saved.playingXI.every(id => validIds.has(id))) fresh.playingXI = saved.playingXI;
  }
  if (saved.captainId) fresh.captainId = saved.captainId;
  if (saved.viceCaptainId) fresh.viceCaptainId = saved.viceCaptainId;

  return fresh;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    STATE = raw ? migrateState(JSON.parse(raw)) : createFreshState();
  } catch (e) {
    STATE = createFreshState();
  }
  saveState();
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(STATE));
  } catch (e) {
    console.warn("Storage full or blocked:", e);
  }
}

function fmtAD(amount) {
  return (amount / 1000000).toFixed(2) + "M AD";
}

function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.add("hidden"), 2600);
}

function openBackupModal() {
  const body = document.getElementById("backup-modal-body");
  let slotsHtml = "";
  for (let i = 1; i <= 3; i++) {
    const exists = !!localStorage.getItem(STORAGE_KEY + "_slot_" + i);
    slotsHtml += `
      <div class="player-row">
        <div><strong>Save Slot ${i}</strong><div class="player-meta">${exists ? "Saved data available" : "Empty slot"}</div></div>
        <div style="display:flex;gap:6px;">
          <button class="btn-sm btn" onclick="saveSlot(${i})">Save</button>
          <button class="btn-sm btn-blue" onclick="loadSlot(${i})" ${exists ? "" : "disabled"}>Load</button>
        </div>
      </div>`;
  }
  body.innerHTML = `
    <div class="card">
      <div class="card-title">3 Local Save Slots</div>
      ${slotsHtml}
    </div>
    <div class="card">
      <div class="card-title">JSON File Backup (Phone / Drive)</div>
      <div class="grid-2">
        <button class="btn btn-blue" onclick="exportJSON()">⬇️ Export JSON</button>
        <label class="btn btn-gold" style="text-align:center;margin:0;cursor:pointer;">
          ⬆️ Import JSON
          <input type="file" accept=".json" style="display:none;" onchange="importJSON(event)">
        </label>
      </div>
    </div>
  `;
  document.getElementById("backup-modal").classList.remove("hidden");
}

function saveSlot(n) {
  localStorage.setItem(STORAGE_KEY + "_slot_" + n, JSON.stringify(STATE));
  showToast(`Saved to Slot ${n}!`);
  openBackupModal();
}

function loadSlot(n) {
  const raw = localStorage.getItem(STORAGE_KEY + "_slot_" + n);
  if (!raw) return;
  STATE = migrateState(JSON.parse(raw));
  saveState();
  closeModal("backup-modal");
  refreshAllUI();
  showToast(`Loaded Slot ${n}!`);
}

function exportJSON() {
  const blob = new Blob([JSON.stringify(STATE, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "abristan_cricket_backup.json";
  a.click();
  showToast("JSON Backup Downloaded!");
}

function importJSON(ev) {
  const file = ev.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      STATE = migrateState(JSON.parse(e.target.result));
      saveState();
      closeModal("backup-modal");
      refreshAllUI();
      showToast("Backup Restored Successfully!");
    } catch (err) {
      showToast("Invalid JSON file!");
    }
  };
  reader.readAsText(file);
}
