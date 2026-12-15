// ABRISTAN Cricket HQ — Extra Customization Tab v2.2 (3 Sponsor Types — Short Title Only, No Sponsor Logo, Flag/Board Logo, 3-Format Kits)

let customJerseyFmt = "ODI";
let sponsorFilterType = "All";

function renderCustomTab() {
  const c = STATE.custom;
  const el = document.getElementById("tab-custom");
  const abrPlayers = STATE.players.filter(p => p.nation === "ABR");
  const filteredSponsors = sponsorFilterType === "All"
    ? STATE.sponsors
    : STATE.sponsors.filter(s => s.type === sponsorFilterType);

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
          <div class="stat-lbl">Board Logo</div>
          ${c.boardEmblem ? `<img src="${c.boardEmblem}" style="width:44px;height:44px;object-fit:contain;margin:4px auto;display:block;">` : `<div style="padding:10px;color:var(--muted);">No Logo</div>`}
          <label class="btn-sm btn-blue" style="display:inline-block;cursor:pointer;">Upload<input type="file" accept="image/*" style="display:none;" onchange="uploadAsset(event,'boardEmblem')"></label>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">💼 Sponsor Manager (3 Types — Short Title Only)</div>
      <p class="player-meta" style="margin-bottom:8px;">Har sponsor ka sirf <strong>Short Title</strong> use hoga (pura naam nahi, aur sponsor logo ki zaroorat nahi).</p>
      <div class="grid-2">
        <div>
          <label>Sponsor Short Title (Displayed)</label>
          <input id="new-sp-title" placeholder="e.g. MUSK, DINAR, JIO">
        </div>
        <div>
          <label>Full Company Name (Reference Only)</label>
          <input id="new-sp-name" placeholder="e.g. Musk Electricals Group">
        </div>
      </div>
      <div class="grid-2">
        <div>
          <label>Sponsor Type (3 Categories)</label>
          <select id="new-sp-type">
            ${SPONSOR_TYPES.map(t => `<option value="${t}">${t}</option>`).join("")}
          </select>
        </div>
        <div>
          <label>Deal Value (Million AD)</label>
          <input id="new-sp-val" type="number" value="15">
        </div>
      </div>
      <button class="btn btn-gold" style="width:100%;margin-bottom:10px;" onclick="addCustomSponsor()">➕ Create Sponsor</button>

      <div class="sub-tabs">
        ${["All", ...SPONSOR_TYPES].map(t => `<button class="sub-btn ${sponsorFilterType===t?'active':''}" onclick="sponsorFilterType='${t}';renderCustomTab()">${t}</button>`).join("")}
      </div>

      ${filteredSponsors.map(sp => `
        <div class="player-row">
          <div>
            <strong>${sp.title}</strong> <span class="pill ${sp.type==='Team Sponsor'?'pill-ok':(sp.type==='Streaming Partner'?'pill-vc':'pill-c')}">${sp.type}</span>
            <div class="player-meta">${sp.name} • ${sp.value}M AD</div>
          </div>
          <div style="display:flex;gap:4px;">
            ${sp.type === "Team Sponsor" ? `<button class="btn-sm btn" onclick="applySponsorToKit('${sp.id}')">👕 Set Active</button>` : ''}
            <button class="btn-sm btn-danger" onclick="deleteSponsor('${sp.id}')">✕</button>
          </div>
        </div>
      `).join("") || '<div class="player-meta">No sponsors in this category.</div>'}

      <div style="border-top:1px solid var(--border);padding-top:10px;margin-top:8px;">
        <label>Active Team Sponsor Title (Shown on Jersey & Helmet)</label>
        <input id="kit-sp-text" value="${c.sponsorText || 'MUSK'}" onchange="updateKitSponsorText(this.value)">
      </div>
    </div>

    <div class="card">
      <div class="card-title">👕 3-Format Jersey & Helmet Auto-Generator</div>
      <p class="player-meta" style="margin-bottom:8px;">1 Base Jersey upload karein — saare 21 Abristan players ki jerseys Name, Number, Flag, Board Logo & Team Sponsor Title ke saath auto-generate hongi!</p>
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
        <div class="card-title">🪖 Team Helmet Preview (Board Logo + Team Sponsor Title)</div>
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

function addCustomSponsor() {
  const title = document.getElementById("new-sp-title").value.trim().toUpperCase();
  const name = document.getElementById("new-sp-name").value.trim() || title;
  const type = document.getElementById("new-sp-type").value;
  const value = Number(document.getElementById("new-sp-val").value) || 10;
  if (!title) return showToast("Sponsor ka Short Title dalein!");
  STATE.sponsors.unshift({ id: "sp_" + Date.now(), title, name, type, value });
  if (type === "Team Sponsor") STATE.custom.sponsorText = title;
  saveState();
  renderCustomTab();
  showToast(`${type} "${title}" created!`);
}

function applySponsorToKit(spId) {
  const sp = STATE.sponsors.find(x => x.id === spId);
  if (!sp) return;
  STATE.custom.sponsorText = sp.title;
  saveState();
  renderCustomTab();
  showToast(`Team Sponsor "${sp.title}" set on Jersey & Helmet!`);
}

function deleteSponsor(spId) {
  if (STATE.sponsors.length <= 1) return showToast("Kam se kam 1 sponsor rakhein!");
  STATE.sponsors = STATE.sponsors.filter(x => x.id !== spId);
  saveState();
  renderCustomTab();
  showToast("Sponsor deleted.");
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
  STATE.custom.sponsorText = val.trim().toUpperCase();
  saveState();
  renderCustomTab();
}

function drawPlayerJersey(player, fmt) {
  const cvs = document.getElementById("j-cvs-" + player.id);
  if (!cvs) return;
  const ctx = cvs.getContext("2d");
  const kit = STATE.custom.jerseys[fmt];
  ctx.clearRect(0, 0, 130, 145);

  const drawOverlays = () => {
    // Flag on right chest
    if (STATE.custom.flag) {
      const fl = new Image();
      fl.onload = () => ctx.drawImage(fl, 36, 36, 18, 12);
      fl.src = STATE.custom.flag;
    }
    // Board Logo on left chest
    if (STATE.custom.boardEmblem) {
      const bi = new Image();
      bi.onload = () => ctx.drawImage(bi, 76, 32, 20, 20);
      bi.src = STATE.custom.boardEmblem;
    } else {
      ctx.fillStyle = kit.accent;
      ctx.beginPath(); ctx.arc(86, 42, 7, 0, Math.PI * 2); ctx.fill();
    }

    // Team Sponsor Short Title (clean text only — no logo needed)
    ctx.fillStyle = kit.text;
    ctx.font = "900 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText((STATE.custom.sponsorText || "MUSK").slice(0, 14).toUpperCase(), 65, 73);

    // Player Name & Jersey Number
    ctx.fillStyle = kit.text;
    ctx.font = "bold 9px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(player.name.toUpperCase().slice(0, 12), 65, 96);
    ctx.font = "900 22px sans-serif";
    ctx.fillStyle = kit.accent;
    ctx.fillText(String(player.jerseyNo), 65, 122);
  };

  if (kit.img) {
    const img = new Image();
    img.onload = () => { ctx.drawImage(img, 5, 5, 120, 135); drawOverlays(); };
    img.src = kit.img;
  } else {
    ctx.fillStyle = kit.bg;
    ctx.beginPath();
    ctx.moveTo(35, 16); ctx.lineTo(95, 16); ctx.lineTo(122, 42); ctx.lineTo(106, 62);
    ctx.lineTo(98, 52); ctx.lineTo(98, 136); ctx.lineTo(32, 136); ctx.lineTo(32, 52);
    ctx.lineTo(24, 62); ctx.lineTo(8, 42); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = kit.accent; ctx.lineWidth = 2; ctx.stroke();

    if (fmt === "T20") {
      ctx.fillStyle = kit.accent;
      ctx.fillRect(32, 52, 7, 84);
      ctx.fillRect(91, 52, 7, 84);
    }
    ctx.fillStyle = kit.accent;
    ctx.fillRect(46, 14, 38, 7);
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
      bi.onload = () => ctx.drawImage(bi, 49, 24, 22, 22);
      bi.src = STATE.custom.boardEmblem;
    } else {
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath(); ctx.arc(60, 35, 8, 0, Math.PI * 2); ctx.fill();
    }
    // Team Sponsor Short Title on Helmet
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 9px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText((STATE.custom.sponsorText || "MUSK").slice(0, 12).toUpperCase(), 60, 60);
  };
  if (STATE.custom.helmet.img) {
    const img = new Image();
    img.onload = () => { ctx.drawImage(img, 10, 8, 100, 84); drawBadges(); };
    img.src = STATE.custom.helmet.img;
  } else {
    ctx.fillStyle = STATE.custom.helmet.color;
    ctx.beginPath(); ctx.arc(60, 52, 34, Math.PI, 0); ctx.lineTo(98, 66); ctx.lineTo(22, 66); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 2;
    ctx.strokeRect(32, 66, 56, 20);
    ctx.beginPath(); ctx.moveTo(32, 76); ctx.lineTo(88, 76); ctx.stroke();
    drawBadges();
  }
}
