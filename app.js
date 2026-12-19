// File: js/ui/app.js
// Main UI Controller for Kits, Full-Photo Players, 15 Official Stadiums & 24-Team World Cup

(function () {
  const HQ = window.AbristanHQ;
  const DB = HQ.AssetDB;
  const PLAYERS_STORAGE_KEY = "abristan_squad_v2";

  let activeFormat = "TEST";
  let activeRegion = "All";
  let excludedCountry = "HKG";
  let players = JSON.parse(localStorage.getItem(PLAYERS_STORAGE_KEY) || "null") || HQ.DEFAULT_ABRISTAN_SQUAD;
  let editingPlayerId = null;

  function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.style.display = "block";
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => { t.style.display = "none"; }, 2400);
  }

  function savePlayersList() {
    localStorage.setItem(PLAYERS_STORAGE_KEY, JSON.stringify(players));
  }

  // ====== TAB 1: FORMAT-WISE KITS & MEDIA ======
  async function renderKits() {
    const grid = document.getElementById("assetsGrid");
    grid.innerHTML = "";
    for (const slot of HQ.ASSET_SLOTS) {
      const key = DB.getKitAssetKey(activeFormat, slot.key);
      const imgData = await DB.get(key);
      const card = document.createElement("div");
      card.className = "asset-card";
      const inputId = `up_${activeFormat}_${slot.key}`;
      card.innerHTML = `
        <div class="asset-label">${slot.label} <span class="gold-text" style="font-size:0.7rem;">(${activeFormat})</span></div>
        <div class="asset-preview">
          ${imgData ? `<img src="${imgData}" alt="${slot.label}" />` : `<div class="placeholder">No ${activeFormat} ${slot.label}</div>`}
        </div>
        <div class="asset-actions">
          <label class="file-label" for="${inputId}">Upload</label>
          <input type="file" id="${inputId}" accept="image/*" />
          ${imgData ? `<button class="btn btn-danger btn-sm" data-del="${key}">X</button>` : ""}
        </div>
      `;
      card.querySelector(`#${inputId}`).addEventListener("change", async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        const dataUrl = await DB.readFileAsDataURL(f);
        await DB.save(key, dataUrl);
        showToast(`${activeFormat} ${slot.label} saved!`);
        renderKits();
      });
      const delBtn = card.querySelector("[data-del]");
      if (delBtn) {
        delBtn.addEventListener("click", async () => {
          await DB.remove(key);
          showToast(`${activeFormat} ${slot.label} removed`);
          renderKits();
        });
      }
      grid.appendChild(card);
    }
  }

  // ====== TAB 2: PLAYERS & FULL-BODY AI PHOTO PROFILES ======
  async function renderPlayers() {
    const grid = document.getElementById("playersGrid");
    grid.innerHTML = "";
    for (const p of players) {
      const photo = await DB.get(DB.getPlayerPhotoKey(p.id));
      const card = document.createElement("div");
      card.className = "player-card";
      card.innerHTML = `
        <div class="player-photo-box">
          <span class="jersey-tag">#${p.jerseyNumber}</span>
          ${photo ? `<img src="${photo}" alt="${p.fullName}" />` : `<div class="placeholder">Tap to upload full-body ABRISTAN AI photo</div>`}
        </div>
        <div class="player-meta">
          <h3>${p.fullName}</h3>
          <div class="sub">${p.role} · ${p.region}</div>
          <div class="jname">JERSEY: ${p.jerseyName} #${p.jerseyNumber}</div>
        </div>
      `;
      card.addEventListener("click", () => openPlayerModal(p.id));
      grid.appendChild(card);
    }
  }

  async function openPlayerModal(id) {
    editingPlayerId = id;
    const p = players.find((x) => x.id === id);
    if (!p) return;
    document.getElementById("modalTitle").textContent = `${p.fullName} — Full Profile`;
    document.getElementById("pFullName").value = p.fullName;
    document.getElementById("pJerseyName").value = p.jerseyName;
    document.getElementById("pJerseyNumber").value = p.jerseyNumber;
    document.getElementById("pRole").value = p.role;
    document.getElementById("pRegion").value = p.region;
    document.getElementById("pBatStyle").value = p.battingStyle || "";
    document.getElementById("pBowlStyle").value = p.bowlingStyle || "";
    document.getElementById("pAIPrompt").value = HQ.buildPlayerAIPrompt(p, activeFormat);

    await refreshModalPhoto(p.id);
    await refreshModalKitStrip();
    document.getElementById("playerModal").classList.add("open");
  }

  async function refreshModalPhoto(id) {
    const frame = document.getElementById("modalPhotoFrame");
    const photo = await DB.get(DB.getPlayerPhotoKey(id));
    frame.innerHTML = photo
      ? `<img src="${photo}" alt="Player Full Photo" />`
      : `<div class="placeholder">Full-body ABRISTAN jersey AI photo upload karein</div>`;
  }

  async function refreshModalKitStrip() {
    document.getElementById("modalKitFormat").textContent = activeFormat;
    const strip = document.getElementById("modalKitStrip");
    strip.innerHTML = "";
    for (const s of HQ.ASSET_SLOTS) {
      const img = await DB.get(DB.getKitAssetKey(activeFormat, s.key));
      const item = document.createElement("div");
      item.className = "mini-kit-item";
      item.title = `${activeFormat} ${s.label}`;
      item.innerHTML = img
        ? `<img src="${img}" alt="${s.label}" />`
        : `<span style="font-size:0.55rem;color:var(--muted);">${s.key.slice(0, 3)}</span>`;
      strip.appendChild(item);
    }
  }

  // ====== TAB 3: 15 OFFICIAL STADIUMS ======
  function renderStadiums() {
    const regions = ["All", "Top 5", "Samayun", "Paristan", "Kohistan", "Al Nooriz", "Zanooriz"];
    const pills = document.getElementById("regionPills");
    pills.innerHTML = "";
    regions.forEach((r) => {
      const b = document.createElement("button");
      b.className = "pill" + (activeRegion === r ? " active" : "");
      b.textContent = r;
      b.onclick = () => { activeRegion = r; renderStadiums(); };
      pills.appendChild(b);
    });

    let list = HQ.ABRISTAN_STADIUMS;
    if (activeRegion === "Top 5") {
      list = HQ.ABRISTAN_STADIUMS.filter((s) => s.rank !== null).sort((a, b) => a.rank - b.rank);
    } else if (activeRegion !== "All") {
      list = HQ.ABRISTAN_STADIUMS.filter((s) => s.region === activeRegion);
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

  // ====== TAB 4: 25 COUNTRIES & 24-TEAM WORLD CUP ======
  function renderCountriesAndWC() {
    const sel = document.getElementById("excludeSelect");
    if (!sel.options.length) {
      HQ.WORLD_COUNTRIES.filter((c) => !c.isHost).forEach((c) => {
        const opt = document.createElement("option");
        opt.value = c.code;
        opt.textContent = `#${c.rank} ${c.name} (${c.code})`;
        if (c.code === excludedCountry) opt.selected = true;
        sel.appendChild(opt);
      });
    }

    const cGrid = document.getElementById("countriesGrid");
    cGrid.innerHTML = "";
    HQ.WORLD_COUNTRIES.forEach((c) => {
      const div = document.createElement("div");
      const isEx = c.code === excludedCountry;
      div.className = "country-chip" + (c.isHost ? " host" : "") + (isEx ? " excluded" : "");
      div.innerHTML = `
        <span><b>#${c.rank}</b> ${c.name}</span>
        <span style="font-size:0.68rem;color:${c.isHost ? "var(--gold)" : isEx ? "var(--red)" : "var(--muted)"};">
          ${c.isHost ? "HOST" : isEx ? "OUT" : c.code}
        </span>
      `;
      cGrid.appendChild(div);
    });

    const groups = HQ.generateWorldCupGroups(excludedCountry);
    const gGrid = document.getElementById("wcGroupsGrid");
    gGrid.innerHTML = "";
    groups.forEach((g) => {
      const card = document.createElement("div");
      card.className = "group-card";
      card.innerHTML = `
        <h4>${g.name}</h4>
        ${g.teams.map((t, i) => `
          <div class="group-team">
            <span>${i + 1}. <b style="${t.isHost ? "color:var(--gold);" : ""}">${t.name}</b></span>
            <span style="color:var(--muted);">${t.code}</span>
          </div>
        `).join("")}
      `;
      gGrid.appendChild(card);
    });
  }

  // ====== EVENTS ======
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.tab).classList.add("active");
    });
  });

  document.querySelectorAll("#formatPills .pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#formatPills .pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeFormat = btn.dataset.format;
      renderKits();
    });
  });

  document.getElementById("btnAddPlayer").addEventListener("click", () => {
    const newId = "ABR" + String(Date.now()).slice(-4);
    const newP = HQ.createAbristanPlayer({
      id: newId,
      fullName: "New Abristan Player",
      jerseyName: "PLAYER",
      jerseyNumber: Math.min(99, players.length + 1),
      role: "All-Rounder",
      region: "Samayun"
    });
    players.push(newP);
    savePlayersList();
    renderPlayers();
    openPlayerModal(newId);
  });

  document.getElementById("btnCloseModal").addEventListener("click", () => {
    document.getElementById("playerModal").classList.remove("open");
  });

  document.getElementById("modalPhotoUpload").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f || !editingPlayerId) return;
    const dataUrl = await DB.readFileAsDataURL(f);
    await DB.save(DB.getPlayerPhotoKey(editingPlayerId), dataUrl);
    await refreshModalPhoto(editingPlayerId);
    renderPlayers();
    showToast("Full-body player photo saved!");
  });

  document.getElementById("btnClearPlayerPhoto").addEventListener("click", async () => {
    if (!editingPlayerId) return;
    await DB.remove(DB.getPlayerPhotoKey(editingPlayerId));
    await refreshModalPhoto(editingPlayerId);
    renderPlayers();
    showToast("Player photo removed");
  });

  document.getElementById("btnSavePlayer").addEventListener("click", () => {
    const idx = players.findIndex((x) => x.id === editingPlayerId);
    if (idx === -1) return;
    players[idx] = {
      ...players[idx],
      fullName: document.getElementById("pFullName").value.trim() || "Player",
      jerseyName: (document.getElementById("pJerseyName").value.trim() || "PLAYER").toUpperCase(),
      jerseyNumber: Number(document.getElementById("pJerseyNumber").value) || 1,
      role: document.getElementById("pRole").value.trim() || "All-Rounder",
      region: document.getElementById("pRegion").value,
      battingStyle: document.getElementById("pBatStyle").value.trim(),
      bowlingStyle: document.getElementById("pBowlStyle").value.trim()
    };
    savePlayersList();
    document.getElementById("pAIPrompt").value = HQ.buildPlayerAIPrompt(players[idx], activeFormat);
    renderPlayers();
    showToast("Player profile updated!");
  });

  document.getElementById("btnDeletePlayer").addEventListener("click", async () => {
    if (!editingPlayerId) return;
    players = players.filter((x) => x.id !== editingPlayerId);
    await DB.remove(DB.getPlayerPhotoKey(editingPlayerId));
    savePlayersList();
    document.getElementById("playerModal").classList.remove("open");
    renderPlayers();
    showToast("Player deleted");
  });

  document.getElementById("btnCopyPrompt").addEventListener("click", async () => {
    const txt = document.getElementById("pAIPrompt").value;
    try {
      await navigator.clipboard.writeText(txt);
      showToast("AI Prompt copied!");
    } catch {
      showToast("Prompt select karke copy karein");
    }
  });

  document.getElementById("excludeSelect").addEventListener("change", (e) => {
    excludedCountry = e.target.value;
    renderCountriesAndWC();
  });

  document.getElementById("btnDrawWC").addEventListener("click", () => {
    renderCountriesAndWC();
    showToast("Fresh 24-team World Cup draw ready!");
  });

  document.getElementById("btnExportBackup").addEventListener("click", async () => {
    const assets = await DB.getAll();
    const payload = { version: 2, exportedAt: new Date().toISOString(), players, assets };
    const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "abristan_cricket_backup.json";
    a.click();
    showToast("Full backup downloaded!");
  });

  document.getElementById("importBackupInput").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const text = await f.text();
    const data = JSON.parse(text);
    if (Array.isArray(data.players)) {
      players = data.players;
      savePlayersList();
    }
    if (data.assets) {
      for (const [k, v] of Object.entries(data.assets)) {
        await DB.save(k, v);
      }
    }
    renderKits();
    renderPlayers();
    showToast("Backup restored successfully!");
  });

  // ====== INIT ======
  renderKits();
  renderPlayers();
  renderStadiums();
  renderCountriesAndWC();
})();
