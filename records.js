// ABRISTAN Cricket HQ — Record Book v2.4 (All 3 Formats Separate: 4s, 6s, 5W, 10W) & Player Profile with Jersey + Bat Viewer

let recFormat = "ODI";
let recMetric = "runs";
let profileKitFmt = "ODI";

const NATION_COLORS = {
  ABR: { bg: "#1d4ed8", accent: "#eab308", text: "#ffffff" },
  IND: { bg: "#0284c7", accent: "#f97316", text: "#ffffff" },
  AUS: { bg: "#eab308", accent: "#15803d", text: "#0f172a" },
  ENG: { bg: "#1e3a8a", accent: "#ef4444", text: "#ffffff" },
  PAK: { bg: "#15803d", accent: "#84cc16", text: "#ffffff" },
  SA:  { bg: "#166534", accent: "#facc15", text: "#ffffff" },
  NZ:  { bg: "#111827", accent: "#38bdf8", text: "#ffffff" },
  SL:  { bg: "#1d4ed8", accent: "#facc15", text: "#ffffff" },
  WI:  { bg: "#7f1d1d", accent: "#facc15", text: "#ffffff" },
  AFG: { bg: "#2563eb", accent: "#ef4444", text: "#ffffff" },
  BAN: { bg: "#15803d", accent: "#dc2626", text: "#ffffff" }
};

function renderRecordsTab() {
  const el = document.getElementById("tab-records");
  const sorted = [...STATE.players].sort((a, b) => (b.stats[recFormat][recMetric] || 0) - (a.stats[recFormat][recMetric] || 0)).slice(0, 25);

  el.innerHTML = `
    <div class="card">
      <div class="card-title">📜 Global Record Book (Up to 2026)</div>
      <div class="sub-tabs">
        ${["Test","ODI","T20","T10"].map(f => `<button class="sub-btn ${recFormat===f?'active':''}" onclick="recFormat='${f}';renderRecordsTab()">${f}</button>`).join("")}
      </div>
      <div class="sub-tabs">
        ${[
          ["runs","Most Runs"], ["wkts","Most Wickets"],
          ["fours","Most 4s"], ["sixes","Most 6s"],
          ["w5","Most 5W"], ["w10","Most 10W"]
        ].map(m => `<button class="sub-btn ${recMetric===m[0]?'active':''}" onclick="recMetric='${m[0]}';renderRecordsTab()">${m[1]}</button>`).join("")}
      </div>

      <div class="table-wrap">
        <table>
          <thead><tr><th>#</th><th>Player</th><th>Team</th><th>M</th><th>Runs</th><th>4s</th><th>6s</th><th>Wkts</th><th>5W</th><th>10W</th></tr></thead>
          <tbody>
            ${sorted.map((p, i) => {
              const s = p.stats[recFormat];
              return `
                <tr>
                  <td>${i+1}</td>
                  <td><span class="player-name" onclick="openPlayerProfile('${p.id}')">${p.name}</span></td>
                  <td>${p.nation}</td>
                  <td>${s.m}</td><td><strong>${s.runs}</strong></td><td>${s.fours}</td><td>${s.sixes}</td>
                  <td><strong>${s.wkts}</strong></td><td>${s.w5}</td><td>${s.w10}</td>
                </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function openPlayerProfile(id) {
  const p = STATE.players.find(x => x.id === id);
  if (!p) return;
  document.getElementById("profile-modal-title").textContent = `👤 ${p.name} (${p.nation})`;
  const body = document.getElementById("profile-modal-body");

  body.innerHTML = `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div>
          <strong style="font-size:16px;">${p.name} #${p.jerseyNo}</strong>
          <div class="player-meta">${p.role} • ${p.batStyle} (<strong>${p.batType || 'Balanced'}</strong>)</div>
          <div class="player-meta">Bowling: <strong>${p.bowlSub || "Doesn't Bowl"}</strong></div>
        </div>
        <div style="text-align:right;">
          <span class="pill pill-ok">BAT ${p.bat}</span>
          <span class="pill pill-vc">BOWL ${p.bowl}</span><br>
          <button class="btn-sm btn-purple" style="margin-top:6px;" onclick="openEditPlayerModal('${p.id}')">✏️ Edit Player</button>
        </div>
      </div>
      <div style="margin-top:8px;">
        <span class="pill pill-warn">Bat Weak: ${p.batWeakPoint}</span>
        <span class="pill pill-ok">Bowl Weak: ${p.bowlWeakPoint}</span>
      </div>
    </div>

    <!-- Player Jersey & Cricket Bat Showcase -->
    <div class="card">
      <div class="card-title">
        <span>👕 Official Jersey & 🏏 Cricket Bat</span>
        <div style="display:flex;gap:4px;">
          ${["Test","ODI","T20"].map(f => `<button class="sub-btn ${profileKitFmt===f?'active':''}" onclick="profileKitFmt='${f}';openPlayerProfile('${p.id}')">${f}</button>`).join("")}
        </div>
      </div>
      <div style="display:flex;justify-content:center;align-items:center;gap:14px;background:var(--card-alt);border:1px solid var(--border);border-radius:10px;padding:10px;">
        <div style="text-align:center;">
          <canvas id="prof-jersey-cvs" width="165" height="165" style="border-radius:8px;background:#0f172a;"></canvas>
          <div class="player-meta">${profileKitFmt} Jersey (#${p.jerseyNo})</div>
        </div>
        <div style="text-align:center;">
          <canvas id="prof-bat-cvs" width="95" height="165" style="border-radius:8px;background:#0f172a;"></canvas>
          <div class="player-meta">Signature Bat</div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">📊 Career Stats (All Formats — 4s, 6s, 5W, 10W)</div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Fmt</th><th>M</th><th>Runs</th><th>HS</th><th>4s</th><th>6s</th><th>Wkts</th><th>5W</th><th>10W</th></tr></thead>
          <tbody>
            ${["Test","ODI","T20","T10"].map(f => {
              const s = p.stats[f];
              return `<tr><td><strong>${f}</strong></td><td>${s.m}</td><td>${s.runs}</td><td>${s.hs}</td><td>${s.fours}</td><td>${s.sixes}</td><td>${s.wkts}</td><td>${s.w5}</td><td>${s.w10}</td></tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-title">🗓️ Match-by-Match History Log</div>
      ${p.logs.length === 0 ? `<div class="player-meta">No matches recorded yet. Play matches to log history!</div>` : p.logs.map(l => `
        <div class="player-row">
          <div><strong>${l.match}</strong> (${l.fmt})<div class="player-meta">${l.date}</div></div>
          <div>Bat: <strong>${l.bat}</strong> | Bowl: <strong>${l.bowl}</strong></div>
        </div>
      `).join("")}
    </div>
  `;

  document.getElementById("profile-modal").classList.remove("hidden");
  setTimeout(() => {
    drawProfileJersey(p, profileKitFmt);
    drawProfileBat(p, profileKitFmt);
  }, 20);
}

function drawProfileJersey(player, fmt) {
  const cvs = document.getElementById("prof-jersey-cvs");
  if (!cvs) return;
  const ctx = cvs.getContext("2d");
  const W = cvs.width, H = cvs.height;
  ctx.clearRect(0, 0, W, H);

  const isAbr = player.nation === "ABR";
  const kit = isAbr
    ? STATE.custom.jerseys[fmt]
    : (fmt === "Test"
        ? { bg: "#f8fafc", accent: (NATION_COLORS[player.nation]?.bg || "#1d4ed8"), text: "#0f172a", img: "" }
        : { ...(NATION_COLORS[player.nation] || { bg: "#334155", accent: "#f59e0b", text: "#ffffff" }), img: "" });

  const spText = isAbr ? (STATE.custom.sponsorText || "MUSK") : player.nation;

  if (isAbr && kit.img) {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, W, H);
    const img = new Image();
    img.onload = () => {
      const maxW = W - 8, maxH = H - 42;
      const ratio = Math.min(maxW / img.width, maxH / img.height);
      const dw = img.width * ratio, dh = img.height * ratio;
      ctx.drawImage(img, (W - dw) / 2, 4 + (maxH - dh) / 2, dw, dh);

      ctx.fillStyle = "rgba(15, 23, 42, 0.95)";
      ctx.fillRect(0, H - 36, W, 36);
      ctx.strokeStyle = kit.accent; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, H - 36); ctx.lineTo(W, H - 36); ctx.stroke();

      ctx.fillStyle = "#f8fafc"; ctx.font = "bold 10px sans-serif"; ctx.textAlign = "left";
      ctx.fillText(player.name.toUpperCase().slice(0, 14), 8, H - 20);
      ctx.fillStyle = "#94a3b8"; ctx.font = "bold 8px sans-serif";
      ctx.fillText(spText.slice(0, 12).toUpperCase() + " • " + fmt, 8, H - 7);
      ctx.fillStyle = kit.accent; ctx.font = "900 18px sans-serif"; ctx.textAlign = "right";
      ctx.fillText("#" + player.jerseyNo, W - 8, H - 12);
    };
    img.src = kit.img;
    return;
  }

  // Vector Jersey
  ctx.fillStyle = kit.bg;
  ctx.beginPath();
  ctx.moveTo(48, 16); ctx.lineTo(117, 16); ctx.lineTo(150, 46); ctx.lineTo(132, 68);
  ctx.lineTo(122, 56); ctx.lineTo(122, 152); ctx.lineTo(43, 152); ctx.lineTo(43, 56);
  ctx.lineTo(33, 68); ctx.lineTo(15, 46); ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = kit.accent; ctx.lineWidth = 2; ctx.stroke();

  if (fmt === "T20") {
    ctx.fillStyle = kit.accent;
    ctx.fillRect(43, 56, 8, 96);
    ctx.fillRect(114, 56, 8, 96);
  }
  ctx.fillStyle = kit.accent;
  ctx.fillRect(60, 14, 45, 7);

  if (isAbr && STATE.custom.flag) {
    const fl = new Image();
    fl.onload = () => ctx.drawImage(fl, 50, 38, 20, 13);
    fl.src = STATE.custom.flag;
  }
  if (isAbr && STATE.custom.boardEmblem) {
    const bi = new Image();
    bi.onload = () => ctx.drawImage(bi, 95, 34, 22, 22);
    bi.src = STATE.custom.boardEmblem;
  } else {
    ctx.fillStyle = kit.accent;
    ctx.beginPath(); ctx.arc(106, 45, 7, 0, Math.PI * 2); ctx.fill();
  }

  ctx.fillStyle = kit.text;
  ctx.font = "900 12px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(spText.slice(0, 14).toUpperCase(), W / 2, 78);

  ctx.font = "bold 10px sans-serif";
  ctx.fillText(player.name.toUpperCase().slice(0, 14), W / 2, 104);
  ctx.font = "900 25px sans-serif";
  ctx.fillStyle = kit.accent;
  ctx.fillText(String(player.jerseyNo), W / 2, 134);
}

function drawProfileBat(player, fmt) {
  const cvs = document.getElementById("prof-bat-cvs");
  if (!cvs) return;
  const ctx = cvs.getContext("2d");
  const W = cvs.width, H = cvs.height;
  ctx.clearRect(0, 0, W, H);

  const isAbr = player.nation === "ABR";
  const accent = isAbr ? (STATE.custom.jerseys[fmt]?.accent || "#eab308") : (NATION_COLORS[player.nation]?.accent || "#f59e0b");
  const primary = isAbr ? "#1d4ed8" : (NATION_COLORS[player.nation]?.bg || "#1e3a8a");
  const brand = isAbr ? (STATE.custom.sponsorText || "MUSK") : player.nation;

  // Handle & Grip
  ctx.fillStyle = primary;
  ctx.fillRect(W/2 - 5, 10, 10, 38);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  for (let y = 14; y < 46; y += 6) {
    ctx.beginPath(); ctx.moveTo(W/2 - 5, y); ctx.lineTo(W/2 + 5, y); ctx.stroke();
  }
  // Rubber top cap
  ctx.fillStyle = accent;
  ctx.fillRect(W/2 - 6, 8, 12, 4);

  // Wooden Blade (English Willow)
  const grad = ctx.createLinearGradient(W/2 - 18, 48, W/2 + 18, 154);
  grad.addColorStop(0, "#f5deb3");
  grad.addColorStop(0.5, "#e6c280");
  grad.addColorStop(1, "#d4a76a");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(W/2 - 5, 48);
  ctx.lineTo(W/2 - 16, 56);
  ctx.lineTo(W/2 - 16, 146);
  ctx.quadraticCurveTo(W/2, 156, W/2 + 16, 146);
  ctx.lineTo(W/2 + 16, 56);
  ctx.lineTo(W/2 + 5, 48);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#a16207";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Center spine ridge
  ctx.strokeStyle = "rgba(161,98,7,0.35)";
  ctx.beginPath(); ctx.moveTo(W/2, 52); ctx.lineTo(W/2, 148); ctx.stroke();

  // Bat Sticker (Upper Blade)
  ctx.fillStyle = primary;
  ctx.fillRect(W/2 - 13, 64, 26, 42);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(W/2 - 13, 64, 26, 42);

  // Vertical Brand / Sponsor Title on Bat Sticker
  ctx.save();
  ctx.translate(W/2, 85);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 8px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(brand.slice(0, 8).toUpperCase(), 0, 3);
  ctx.restore();

  // Player Jersey # near toe of bat
  ctx.fillStyle = primary;
  ctx.font = "900 10px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("#" + player.jerseyNo, W/2, 134);
}
