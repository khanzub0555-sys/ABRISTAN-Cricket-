// ABRISTAN Cricket HQ — Extra Customization Tab (Sponsors, Flag/Emblems, 3-Format Auto Jersey & Helmet Generator)

let customJerseyFmt = "ODI";

function renderCustomTab() {
  const c = STATE.custom;
  const el = document.getElementById("tab-custom");
  const abrPlayers = STATE.players.filter(p => p.nation === "ABR");

  el.innerHTML = `
    <div class="card">
      <div class="card-title">🏛️ National Flag, Emblem & Board Logo</div>
      <div class="grid-3">
        <div class="stat-box">
          <div class="stat-lbl">National Flag</div>
          ${c.flag ? `<img src="${c.flag}" style="width:60px;height:38px;object-fit:cover;margin:5px auto;display:block;border-radius:4px;">` : `<div style="padding:10px;color:var(--muted);">No Flag</div>`}
          <label class="btn-sm btn-blue" style="display:inline-block;cursor:pointer;">Upload<input type="file" accept="image/*" style="display:none;" onchange="uploadAsset(event,'flag')"></label>
        </div>
        <div class="stat-box">
          <div class="stat-lbl">National Emblem</div>
          ${c.nationalEmblem ? `<img src="${c.nationalEmblem}" style="width:44px;height:44px;object-fit:contain;margin:4px auto;display:block;">` : `<div style="padding:10px;color:var(--muted);">No Emblem</div>`}
          <label class="btn-sm btn-blue" style="display:inline-block;cursor:pointer;">Upload<input type="file" accept="image/*" style="display:none;" onchange="uploadAsset(event,'nationalEmblem')"></label>
        </div>
        <div class="stat-box">
          <div class="stat-lbl">Board Emblem</div>
          ${c.boardEmblem ? `<img src="${c.boardEmblem}" style="width:44px;height:44px;object-fit:contain;margin:4px auto;display:block;">` : `<div style="padding:10px;color:var(--muted);">No Logo</div>`}
          <label class="btn-sm btn-blue" style="display:inline-block;cursor:pointer;">Upload<input type="file" accept="image/*" style="display:none;" onchange="uploadAsset(event,'boardEmblem')"></label>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">💼 Sponsor Creator & Jersey/Helmet Branding</div>
      <div class="grid-2">
        <div>
          <label>New Sponsor Name</label>
          <input id="new-sp-name" placeholder="e.g. Abristan Motors">
        </div>
        <div>
          <label>Type & Value (M AD)</label>
          <div style="display:flex;gap:5px;">
            <select id="new-sp-type"><option>Title</option><option>Jersey</option><option>Streaming</option></select>
            <input id="new-sp-val" type="number" value="15" style="width:70px;">
          </div>
        </div>
      </div>
      <button class="btn btn-gold" onclick="addCustomSponsor()">➕ Create Sponsor</button>

      <div style="margin-top:10px;border-top:1px solid var(--border);padding-top:10px;">
        <div class="grid-2">
          <div>
            <label>Active Jersey/Helmet Sponsor Text</label>
            <input id="kit-sp-text" value="${c.sponsorText || ''}" onchange="updateKitSponsorText(this.value)">
          </div>
          <div>
            <label>Sponsor Logo (for Jersey & Helmet)</label>
            <label class="btn-sm btn-purple" style="display:inline-block;cursor:pointer;margin-top:4px;">⬆️ Upload Sponsor Logo<input type="file" accept="image/*" style="display:none;" onchange="uploadAsset(event,'sponsorLogo')"></label>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">👕 3-Format Jersey & Helmet Auto-Generator</div>
      <p class="player-meta" style="margin-bottom:8px;">Upload 1 Base Set for Test / ODI / T20 — all 21 Abristan players' jerseys auto-generate with Name, Number, Board Emblem & Sponsor Logo!</p>
      <div class="sub-tabs">
        ${["Test", "ODI", "T20"].map(f => `<button class="sub-btn ${customJerseyFmt===f?'active':''}" onclick="customJerseyFmt='${f}';renderCustomTab()">${f} Kit</button>`).join("")}
      </div>
      <div class="grid-3" style="margin-bottom:10px;">
        <div>
          <label>Base Color (${customJerseyFmt})</label>
          <input type="color" value="${c.jerseys[customJerseyFmt].bg}" onchange="updateJerseyColor('${customJerseyFmt}','bg',this.value)" style="height:36px;padding:2px;">
        </div>
        <div>
          <label>Accent Color</label>
          <input type="color" value="${c.jerseys[customJerseyFmt].accent}" onchange="updateJerseyColor('${customJerseyFmt}','accent',this.value)" style="height:36px;padding:2px;">
        </div>
        <div>
          <label>Upload Base Jersey</label>
          <label class="btn-sm btn-blue" style="display:inline-block;cursor:pointer;margin-top:4px;">⬆️ 1-Set Upload<input type="file" accept="image/*" style="display:none;" onchange="uploadJerseyBase(event,'${customJerseyFmt}')"></label>
        </div>
      </div>

      <div class="card" style="background:var(--card-alt);margin-bottom:10px;">
        <div class="card-title">🪖 Team Helmet Preview (Board + Sponsor Logo)</div>
        <div style="display:flex;align-items:center;gap:12px;">
          <canvas id="helmet-canvas" width="120" height="100" style="background:#0f172a;border-radius:8px;border:1px solid var(--border);"></canvas>
          <div style="flex:1;">
            <label>Helmet Color</label>
            <input type="color" value="${c.helmet.color}" onchange="STATE.custom.helmet.color=this.value;saveState();drawHelmetPreview();" style="height:32px;padding:2px;">
            <label class="btn-sm btn-blue" style="display:inline-block;cursor:pointer;">⬆️ Upload Helmet Base<input type="file" accept="image/*" style="display:none;" onchange="uploadHelmetBase(event)"></label>
          </div>
        </div>
      </div>

      <div class="jersey-grid" id="jersey-preview-grid">
        ${abrPlayers.map(p => `
          <div class="jersey-card">
            <canvas id="j-cvs-${p.id}" width="130" height="145"></canvas>
            <div style="font-size:11px;font-weight:700;margin-top:4px;">#${p.jerseyNo} ${p.name}</div>
          </div>
        `).join("")}
      </div>
    </div>
  `;

  setTimeout(() => {
    drawHelmetPreview();
    abrPlayers.forEach(p => drawPlayerJersey(p, customJerseyFmt));
  }, 30);
}

function uploadAsset(ev, key) {
  const f = ev.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = e => {
    STATE.custom[key] = e.target.result;
    saveState();
    updateHeaderBranding();
    renderCustomTab();
    showToast("Uploaded successfully!");
  };
  r.readAsDataURL(f);
}

function uploadJerseyBase(ev, fmt) {
  const f = ev.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = e => {
    STATE.custom.jerseys[fmt].img = e.target.result;
    saveState();
    renderCustomTab();
    showToast(`${fmt} Base Jersey uploaded — 21 jerseys auto-generated!`);
  };
  r.readAsDataURL(f);
}

function uploadHelmetBase(ev) {
  const f = ev.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = e => {
    STATE.custom.helmet.img = e.target.result;
    saveState();
    drawHelmetPreview();
    showToast("Helmet updated!");
  };
  r.readAsDataURL(f);
}

function updateJerseyColor(fmt, prop, val) {
  STATE.custom.jerseys[fmt][prop] = val;
  saveState();
  renderCustomTab();
}

function updateKitSponsorText(val) {
  STATE.custom.sponsorText = val;
  saveState();
  renderCustomTab();
}

function addCustomSponsor() {
  const name = document.getElementById("new-sp-name").value.trim();
  const type = document.getElementById("new-sp-type").value;
  const value = Number(document.getElementById("new-sp-val").value) || 10;
  if (!name) return showToast("Enter sponsor name!");
  STATE.sponsors.push({ id: "sp_" + Date.now(), name, type, value });
  saveState();
  renderCustomTab();
  showToast(`Sponsor "${name}" created!`);
}

function drawPlayerJersey(player, fmt) {
  const cvs = document.getElementById("j-cvs-" + player.id);
  if (!cvs) return;
  const ctx = cvs.getContext("2d");
  const kit = STATE.custom.jerseys[fmt];
  ctx.clearRect(0, 0, 130, 145);

  const drawOverlays = () => {
    // Collar & stripes
    ctx.fillStyle = kit.accent;
    ctx.fillRect(46, 14, 38, 8);
    // Board Logo (left chest)
    if (STATE.custom.boardEmblem) {
      const bi = new Image();
      bi.onload = () => ctx.drawImage(bi, 78, 34, 20, 20);
      bi.src = STATE.custom.boardEmblem;
    } else {
      ctx.fillStyle = kit.accent;
      ctx.beginPath(); ctx.arc(88, 44, 8, 0, Math.PI * 2); ctx.fill();
    }
    // Sponsor Text / Logo (chest center)
    ctx.fillStyle = kit.text;
    ctx.font = "bold 9px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText((STATE.custom.sponsorText || "ABRISTAN").slice(0, 14), 65, 74);

    // Player Name & Jersey Number
    ctx.font = "bold 10px sans-serif";
    ctx.fillText(player.name.split(" ")[0].toUpperCase(), 65, 96);
    ctx.font = "900 22px sans-serif";
    ctx.fillStyle = kit.accent;
    ctx.fillText(String(player.jerseyNo), 65, 122);
  };

  if (kit.img) {
    const img = new Image();
    img.onload = () => { ctx.drawImage(img, 5, 5, 120, 135); drawOverlays(); };
    img.src = kit.img;
  } else {
    // Draw jersey silhouette
    ctx.fillStyle = kit.bg;
    ctx.beginPath();
    ctx.moveTo(35, 16); ctx.lineTo(95, 16); ctx.lineTo(122, 42); ctx.lineTo(106, 62);
    ctx.lineTo(98, 52); ctx.lineTo(98, 136); ctx.lineTo(32, 136); ctx.lineTo(32, 52);
    ctx.lineTo(24, 62); ctx.lineTo(8, 42); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = kit.accent; ctx.lineWidth = 2; ctx.stroke();
    drawOverlays();
  }
}

function drawHelmetPreview() {
  const cvs = document.getElementById("helmet-canvas");
  if (!cvs) return;
  const ctx = cvs.getContext("2d");
  ctx.clearRect(0, 0, 120, 100);
  const drawBadges = () => {
    if (STATE.custom.boardEmblem) {
      const bi = new Image();
      bi.onload = () => ctx.drawImage(bi, 48, 28, 22, 22);
      bi.src = STATE.custom.boardEmblem;
    } else {
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath(); ctx.arc(59, 38, 9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 8px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText((STATE.custom.sponsorText || "SPONSOR").slice(0, 12), 60, 62);
  };
  if (STATE.custom.helmet.img) {
    const img = new Image();
    img.onload = () => { ctx.drawImage(img, 10, 8, 100, 84); drawBadges(); };
    img.src = STATE.custom.helmet.img;
  } else {
    ctx.fillStyle = STATE.custom.helmet.color;
    ctx.beginPath(); ctx.arc(60, 52, 34, Math.PI, 0); ctx.lineTo(98, 66); ctx.lineTo(22, 66); ctx.closePath(); ctx.fill();
    // Grill
    ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 2;
    ctx.strokeRect(32, 66, 56, 20);
    ctx.beginPath(); ctx.moveTo(32, 76); ctx.lineTo(88, 76); ctx.stroke();
    drawBadges();
  }
}
