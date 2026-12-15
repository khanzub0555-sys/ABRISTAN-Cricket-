// ABRISTAN Cricket HQ — Extra Customization Tab v2.3 (Fixed Jersey/Helmet Image Glitch, Clear Image Button, 3 Sponsor Types)

let customJerseyFmt = "ODI";
let sponsorFilterType = "All";

function renderCustomTab() {
  const c = STATE.custom;
  const el = document.getElementById("tab-custom");
  const abrPlayers = STATE.players.filter(p => p.nation === "ABR");
  const filteredSponsors = sponsorFilterType === "All"
    ? STATE.sponsors
    : STATE.sponsors.filter(s => s.type === sponsorFilterType);
  const currKit = c.jerseys[customJerseyFmt];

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
      <p class="player-meta" style="margin-bottom:8px;">Auto Vector Kit mein har player ka Naam, Number, Flag, Board Logo & Sponsor Title clean dikhta hai. Blank Jersey upload karne par har player ka apna Naam aur Jersey Number automatically jersey ke back par print ho jayega!</p>
      <div class="sub-tabs">
        ${["Test", "ODI", "T20"].map(f => `<button class="sub-btn ${customJerseyFmt===f?'active':''}" onclick="customJerseyFmt='${f}';renderCustomTab()">${f} Kit</button>`).join("")}
      </div>
      <div class="grid-3" style="margin-bottom:10px;">
        <div>
          <label>Base Color (${customJerseyFmt})</label>
          <input type="color" value="${currKit.bg}" onchange="updateJerseyColor('${customJerseyFmt}','bg',this.value)" style="height:36px;padding:2px;">
        </div>
        <div>
          <label>Accent Color</label>
          <input type="color" value="${currKit.accent}" onchange="updateJerseyColor('${customJerseyFmt}','accent',this.value)" style="height:36px;padding:2px;">
        </div>
        <div>
          <label>Base Jersey Image</label>
          <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px;">
            <label class="btn-sm btn-blue" style="display:inline-block;cursor:pointer;margin:0;">⬆️ Upload<input type="file" accept="image/*" style="display:none;" onchange="uploadJerseyBase(event,'${customJerseyFmt}')"></label>
            ${currKit.img ? `<button class="btn-sm btn-danger" onclick="clearJerseyBase('${customJerseyFmt}')">🗑️ Clear</button>` : ''}
          </div>
        </div>
      </div>

      <div class="card" style="background:var(--card-alt);margin-bottom:10px;">
        <div class="card-title">🪖 Team Helmet Preview (Board Logo + Team Sponsor Title)</div>
        <div style="display:flex;align-items:center;gap:12px;">
          <canvas id="helmet-canvas" width="130" height="100" style="background:#0f172a;border-radius:8px;border:1px solid var(--border);"></canvas>
          <div style="flex:1;">
            <label>Helmet Color</label>
            <input type="color" value="${c.helmet.color}" onchange="STATE.custom.helmet.color=this.value;saveState();drawHelmetPreview();" style="height:32px;padding:2px;">
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <label class="btn-sm btn-blue" style="display:inline-block;cursor:pointer;margin:0;">⬆️ Upload Helmet<input type="file" accept="image/*" style="display:none;" onchange="uploadHelmetBase(event)"></label>
              ${c.helmet.img ? `<button class="btn-sm btn-danger" onclick="clearHelmetBase()">🗑️ Clear</button>` : ''}
            </div>
          </div>
        </div>
      </div>

      <div class="jersey-grid" id="jersey-preview-grid">
        ${abrPlayers.map(p => `
          <div class="jersey-card">
            <canvas id="j-cvs-${p.id}" width="260" height="160" style="max-width:100%;height:auto;"></canvas>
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

function clearJerseyBase(fmt) {
  STATE.custom.jerseys[fmt].img = "";
  saveState();
  renderCustomTab();
  showToast(`${fmt} Base Image cleared — Vector Kit restored!`);
}

function clearHelmetBase() {
  STATE.custom.helmet.img = "";
  saveState();
  renderCustomTab();
  showToast("Helmet image cleared!");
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
    showToast(`${fmt} Base Jersey uploaded cleanly!`);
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

// Helper: draw image cleanly preserving aspect ratio (no squishing!)
function drawImageContain(ctx, img, x, y, maxW, maxH) {
  const ratio = Math.min(maxW / img.width, maxH / img.height);
  const w = img.width * ratio;
  const h = img.height * ratio;
  const dx = x + (maxW - w) / 2;
  const dy = y + (maxH - h) / 2;
  ctx.drawImage(img, dx, dy, w, h);
}


// Helper: Extract First Name only (uppercase) for jersey back
function getJerseyFirstName(fullName) {
  return (fullName || "PLAYER").trim().split(/\s+/)[0].toUpperCase();
}

// Helper: Natural fabric-blended First Name & Jersey Number print strictly inside jersey torso
function drawBlankJerseyWithPrint(ctx, img, player, fmt, kit, spText, W, H) {
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, W, H);

  // Use full canvas cleanly (no clunky dark bottom overlay bar covering the jersey)
  const pad = 4;
  const maxW = W - pad * 2, maxH = H - pad * 2;
  const ratio = Math.min(maxW / img.width, maxH / img.height);
  const dw = img.width * ratio;
  const dh = img.height * ratio;
  const dx = (W - dw) / 2;
  const dy = (H - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);

  // Detect Front+Back wide locker-room jersey photo vs single-jersey photo
  const isWideFrontBack = (img.width / img.height) >= 1.35;
  // Exact center of the right mannequin's back torso
  const backX = isWideFrontBack ? (dx + dw * 0.684) : (dx + dw * 0.50);
  // Strict max width inside torso shoulders so text NEVER overflows off the shirt body
  const maxNameW = isWideFrontBack ? (dw * 0.155) : (dw * 0.36);
  const maxNumW  = isWideFrontBack ? (dw * 0.135) : (dw * 0.30);
  const nameY = dy + dh * 0.375;
  const numY  = dy + dh * 0.575;

  const firstName = getJerseyFirstName(player.name);
  const numStr = String(player.jerseyNo);

  const baseUnit = isWideFrontBack ? (dw * 0.21) : (dw * 0.44);
  const nameFontSize = Math.max(8, Math.min(14, Math.round(baseUnit * (firstName.length > 7 ? 0.22 : 0.26))));
  const numFontSize  = Math.max(20, Math.min(42, Math.round(baseUnit * 0.78)));

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Subtle 3D cylindrical fabric lighting gradient across torso width
  const grad = ctx.createLinearGradient(backX - maxNameW * 0.55, 0, backX + maxNameW * 0.55, 0);

  if (fmt === "Test") {
    // Cream-white Test shirt: multiply blend lets real cotton folds & shadows show through ink
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = 0.88;
    grad.addColorStop(0, "#172652");
    grad.addColorStop(0.5, "#223970");
    grad.addColorStop(1, "#15234a");

    ctx.font = `800 ${nameFontSize}px "Arial Narrow", "Segoe UI", Arial, sans-serif`;
    ctx.fillStyle = grad;
    ctx.fillText(firstName, backX, nameY, maxNameW);

    ctx.font = `900 ${numFontSize}px "Arial Narrow", Impact, Arial, sans-serif`;
    ctx.fillStyle = grad;
    ctx.fillText(numStr, backX, numY, maxNumW);

    // Delicate gold-stitch edge matching front MUSK embroidery
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = "#bfa054";
    ctx.strokeText(numStr, backX, numY, maxNumW);
  } else if (fmt === "T20") {
    // Royal Blue + Green T20 shirt: warm champagne-white fill + subtle muted gold border matching front MUSK
    ctx.globalAlpha = 0.88;
    grad.addColorStop(0, "#c8c2b4");
    grad.addColorStop(0.5, "#ece7da");
    grad.addColorStop(1, "#bfb9aa");

    ctx.font = `800 ${nameFontSize}px "Arial Narrow", "Segoe UI", Arial, sans-serif`;
    ctx.lineWidth = 1.0;
    ctx.strokeStyle = "rgba(196, 162, 78, 0.75)";
    ctx.strokeText(firstName, backX, nameY, maxNameW);
    ctx.fillStyle = grad;
    ctx.fillText(firstName, backX, nameY, maxNameW);

    ctx.font = `900 ${numFontSize}px "Arial Narrow", Impact, Arial, sans-serif`;
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = "rgba(196, 162, 78, 0.80)";
    ctx.strokeText(numStr, backX, numY, maxNumW);
    ctx.fillStyle = grad;
    ctx.fillText(numStr, backX, numY, maxNumW);
  } else {
    // Royal Blue ODI shirt: matte off-white fabric print matching front MUSK (no harsh black border)
    ctx.globalAlpha = 0.87;
    grad.addColorStop(0, "#c5d1e3");
    grad.addColorStop(0.5, "#eef2f8");
    grad.addColorStop(1, "#bdcae0");

    ctx.font = `800 ${nameFontSize}px "Arial Narrow", "Segoe UI", Arial, sans-serif`;
    ctx.fillStyle = grad;
    ctx.fillText(firstName, backX, nameY, maxNameW);

    ctx.font = `900 ${numFontSize}px "Arial Narrow", Impact, Arial, sans-serif`;
    ctx.fillStyle = grad;
    ctx.fillText(numStr, backX, numY, maxNumW);
  }

  ctx.restore();
}

function drawPlayerJersey(player, fmt) {
  const cvs = document.getElementById("j-cvs-" + player.id);
  if (!cvs) return;
  const ctx = cvs.getContext("2d");
  const W = cvs.width, H = cvs.height;
  const kit = STATE.custom.jerseys[fmt];
  ctx.clearRect(0, 0, W, H);

  if (kit.img) {
    const img = new Image();
    img.onload = () => {
      drawBlankJerseyWithPrint(ctx, img, player, fmt, kit, STATE.custom.sponsorText || "MUSK", W, H);
    };
    img.src = kit.img;
    return;
  }

  // Vector Jersey Silhouette (crisp & clean for all 21 players)
  ctx.save();
  ctx.translate((W - 160) / 2, (H - 155) / 2);
  ctx.fillStyle = kit.bg;
  ctx.beginPath();
  ctx.moveTo(46, 14); ctx.lineTo(114, 14); ctx.lineTo(146, 44); ctx.lineTo(128, 66);
  ctx.lineTo(118, 54); ctx.lineTo(118, 146); ctx.lineTo(42, 146); ctx.lineTo(42, 54);
  ctx.lineTo(32, 66); ctx.lineTo(14, 44); ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = kit.accent; ctx.lineWidth = 2; ctx.stroke();

  if (fmt === "T20") {
    ctx.fillStyle = kit.accent;
    ctx.fillRect(42, 54, 8, 92);
    ctx.fillRect(110, 54, 8, 92);
  }
  ctx.fillStyle = kit.accent;
  ctx.fillRect(58, 12, 44, 7);

  // Flag on right chest
  if (STATE.custom.flag) {
    const fl = new Image();
    fl.onload = () => ctx.drawImage(fl, 48, 36, 20, 13);
    fl.src = STATE.custom.flag;
  }
  // Board Logo on left chest
  if (STATE.custom.boardEmblem) {
    const bi = new Image();
    bi.onload = () => ctx.drawImage(bi, 92, 32, 22, 22);
    bi.src = STATE.custom.boardEmblem;
  } else {
    ctx.fillStyle = kit.accent;
    ctx.beginPath(); ctx.arc(103, 43, 7, 0, Math.PI * 2); ctx.fill();
  }

  // Team Sponsor Short Title
  ctx.fillStyle = kit.text;
  ctx.font = "900 12px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText((STATE.custom.sponsorText || "MUSK").slice(0, 14).toUpperCase(), 80, 76);

  // Player Name & Number
  ctx.font = "bold 10px sans-serif";
  ctx.fillText(getJerseyFirstName(player.name).slice(0, 11), 80, 100);
  ctx.font = "900 24px sans-serif";
  ctx.fillStyle = kit.accent;
  ctx.fillText(String(player.jerseyNo), 80, 128);
  ctx.restore();
}

function drawHelmetPreview() {
  const cvs = document.getElementById("helmet-canvas");
  if (!cvs) return;
  const ctx = cvs.getContext("2d");
  const W = cvs.width, H = cvs.height;
  ctx.clearRect(0, 0, W, H);

  if (STATE.custom.helmet.img) {
    const img = new Image();
    img.onload = () => drawImageContain(ctx, img, 4, 4, W - 8, H - 8);
    img.src = STATE.custom.helmet.img;
    return;
  }

  ctx.fillStyle = STATE.custom.helmet.color;
  ctx.beginPath(); ctx.arc(W/2, 52, 34, Math.PI, 0); ctx.lineTo(W/2 + 38, 66); ctx.lineTo(W/2 - 38, 66); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 2;
  ctx.strokeRect(W/2 - 28, 66, 56, 20);
  ctx.beginPath(); ctx.moveTo(W/2 - 28, 76); ctx.lineTo(W/2 + 28, 76); ctx.stroke();

  if (STATE.custom.boardEmblem) {
    const bi = new Image();
    bi.onload = () => ctx.drawImage(bi, W/2 - 11, 24, 22, 22);
    bi.src = STATE.custom.boardEmblem;
  } else {
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath(); ctx.arc(W/2, 35, 8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 9px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText((STATE.custom.sponsorText || "MUSK").slice(0, 12).toUpperCase(), W/2, 60);
}
