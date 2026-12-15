// ABRISTAN Cricket HQ — 2D Ground Animation (Bat, Ball, Catch, Out-of-Ground) & Reordered Pro Scorecard

function draw2DGround(animEvent) {
  const cvs = document.getElementById("ground-canvas");
  if (!cvs) return;
  const ctx = cvs.getContext("2d");
  const W = cvs.width, H = cvs.height, cx = W / 2, cy = H / 2;

  ctx.clearRect(0, 0, W, H);

  // Outer boundary rope
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(cx, cy, W * 0.44, H * 0.44, 0, 0, Math.PI * 2); ctx.stroke();

  // 30-yard circle
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.ellipse(cx, cy, W * 0.24, H * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);

  // Pitch strip
  ctx.fillStyle = "#d6b98c";
  ctx.fillRect(cx - 10, cy - 28, 20, 56);
  ctx.strokeStyle = "#fff";
  ctx.beginPath();
  ctx.moveTo(cx - 12, cy - 20); ctx.lineTo(cx + 12, cy - 20);
  ctx.moveTo(cx - 12, cy + 20); ctx.lineTo(cx + 12, cy + 20);
  ctx.stroke();

  // 9 Fielders based on field slider (1=Attacking, 5=Defensive)
  const spread = (LIVE_MATCH && LIVE_MATCH.fieldSpread) ? LIVE_MATCH.fieldSpread : 3;
  const rad = 0.20 + spread * 0.045;
  const angles = [0.4, 1.1, 1.8, 2.5, 3.2, 3.9, 4.6, 5.3, 5.9];
  const fielders = angles.map(a => ({ x: cx + Math.cos(a) * W * rad, y: cy + Math.sin(a) * H * rad }));

  fielders.forEach(f => {
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath(); ctx.arc(f.x, f.y, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 1; ctx.stroke();
  });

  // Bowler & Batsman + Visible Bat
  ctx.fillStyle = "#f43f5e";
  ctx.beginPath(); ctx.arc(cx, cy + 26, 4.5, 0, Math.PI * 2); ctx.fill(); // Bowler
  ctx.fillStyle = "#facc15";
  ctx.beginPath(); ctx.arc(cx, cy - 18, 5, 0, Math.PI * 2); ctx.fill();   // Striker

  // Visible Cricket Bat
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(cx + 3, cy - 18);
  ctx.lineTo(cx + 14, cy - 10);
  ctx.stroke();

  // Shot / Ball Animation
  if (animEvent) {
    const angle = animEvent.angle ?? (Math.random() * Math.PI * 2);
    let dist = W * 0.16;
    let ballColor = "#ffffff";
    let label = "";

    if (animEvent.type === "six") {
      dist = W * 0.49; // Out of Ground!
      ballColor = "#f59e0b";
      label = "🚀 6! OUT OF GROUND!";
    } else if (animEvent.type === "four") {
      dist = W * 0.44;
      ballColor = "#34d399";
      label = "🔥 4! BOUNDARY!";
    } else if (animEvent.type === "catch") {
      const f = fielders[Math.floor(Math.random() * fielders.length)];
      ctx.strokeStyle = "rgba(239,68,68,0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, cy - 18); ctx.lineTo(f.x, f.y); ctx.stroke();
      ctx.fillStyle = "#ef4444";
      ctx.beginPath(); ctx.arc(f.x, f.y, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("🙌 CAUGHT OUT!", cx, 18);
      return;
    } else if (animEvent.type === "wicket") {
      ctx.fillStyle = "#ef4444";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("💥 BOWLED / LBW!", cx, 18);
      return;
    } else if (animEvent.runs > 0) {
      dist = W * (0.22 + animEvent.runs * 0.05);
      label = `${animEvent.runs} Run${animEvent.runs > 1 ? 's' : ''}`;
    } else {
      dist = W * 0.12;
      label = "Dot Ball";
    }

    const tx = cx + Math.cos(angle) * dist;
    const ty = cy + Math.sin(angle) * dist;

    // Shot trajectory line
    ctx.strokeStyle = ballColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(cx, cy - 18); ctx.lineTo(tx, ty); ctx.stroke();

    // Visible Cricket Ball
    ctx.fillStyle = "#ef4444";
    ctx.beginPath(); ctx.arc(tx, ty, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.stroke();

    if (label) {
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(label, cx, 18);
    }
  }
}

// Reordered Pro Scorecard: 1. Full All-Innings Scorecard -> 2. Partnerships -> 3. Overs / Race / Both / Balls
let scActiveTab = "full";

function renderProScorecardHTML(match) {
  if (!match) return "";
  const tabs = [
    ["full", "1. All Innings"],
    ["stands", "2. Partnerships"],
    ["overs", "3. Overs"],
    ["race", "4. Race"],
    ["balls", "5. Balls"]
  ];

  let content = "";
  if (scActiveTab === "full") {
    content = match.innings.map((inn, idx) => `
      <div class="card" style="background:var(--card-alt);">
        <div class="card-title">Innings ${idx + 1}: ${inn.batTeam} — ${inn.runs}/${inn.wkts} (${Math.floor(inn.balls/6)}.${inn.balls%6} ov)</div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th><th>Status</th></tr></thead>
            <tbody>
              ${inn.batCard.map(b => `
                <tr>
                  <td><span class="player-name" onclick="openPlayerProfile('${b.id}')">${b.name}</span></td>
                  <td><strong>${b.runs}</strong></td><td>${b.balls}</td><td>${b.fours}</td><td>${b.sixes}</td>
                  <td>${b.balls ? ((b.runs/b.balls)*100).toFixed(1) : '0.0'}</td>
                  <td style="color:var(--muted);">${b.out ? b.dismissal : 'not out'}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        <div class="table-wrap" style="margin-top:8px;">
          <table>
            <thead><tr><th>Bowler</th><th>O</th><th>R</th><th>W</th><th>Econ</th></tr></thead>
            <tbody>
              ${inn.bowlCard.filter(bw => bw.balls > 0).map(bw => `
                <tr>
                  <td><span class="player-name" onclick="openPlayerProfile('${bw.id}')">${bw.name}</span></td>
                  <td>${Math.floor(bw.balls/6)}.${bw.balls%6}</td><td>${bw.runs}</td><td><strong>${bw.wkts}</strong></td>
                  <td>${bw.balls ? ((bw.runs/(bw.balls/6))).toFixed(2) : '0.00'}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `).join("");
  } else if (scActiveTab === "stands") {
    content = match.innings.map((inn, idx) => `
      <div class="card" style="background:var(--card-alt);">
        <div class="card-title">Innings ${idx + 1} Partnerships (${inn.batTeam})</div>
        ${inn.partnerships.map((p, pi) => `
          <div style="margin-bottom:6px;">
            <div style="display:flex;justify-content:space-between;font-size:12px;">
              <span>Wkt ${pi+1}: ${p.p1} & ${p.p2}</span><strong>${p.runs} (${p.balls}b)</strong>
            </div>
            <div style="height:6px;background:#0f172a;border-radius:4px;overflow:hidden;">
              <div style="height:100%;width:${Math.min(100, p.runs)}%;background:var(--accent);"></div>
            </div>
          </div>
        `).join("") || '<div class="player-meta">No partnerships yet.</div>'}
      </div>
    `).join("");
  } else if (scActiveTab === "overs") {
    const inn = match.innings[match.currInn];
    content = `
      <div class="card" style="background:var(--card-alt);">
        <div class="card-title">Runs Per Over (${inn.batTeam})</div>
        <div style="display:flex;align-items:flex-end;gap:4px;height:110px;overflow-x:auto;padding-top:10px;">
          ${inn.overRuns.map((r, i) => `
            <div style="display:flex;flex-direction:column;align-items:center;min-width:18px;">
              <span style="font-size:9px;">${r}</span>
              <div style="width:14px;height:${Math.max(6, r * 4)}px;background:${r>=12?'var(--gold)':'var(--accent)'};border-radius:3px 3px 0 0;"></div>
              <span style="font-size:9px;color:var(--muted);">${i+1}</span>
            </div>
          `).join("") || '<div class="player-meta">No completed overs yet.</div>'}
        </div>
      </div>`;
  } else if (scActiveTab === "race") {
    content = `
      <div class="card" style="background:var(--card-alt);">
        <div class="card-title">Innings Comparison (Race)</div>
        ${match.innings.map((inn, idx) => `
          <div class="player-row">
            <strong>Inn ${idx+1}: ${inn.batTeam}</strong>
            <span>${inn.runs}/${inn.wkts} in ${Math.floor(inn.balls/6)}.${inn.balls%6} ov (RR: ${inn.balls ? (inn.runs/(inn.balls/6)).toFixed(2) : '0.00'})</span>
          </div>
        `).join("")}
      </div>`;
  } else {
    const inn = match.innings[match.currInn];
    content = `
      <div class="card" style="background:var(--card-alt);">
        <div class="card-title">Ball-by-Ball Log (${inn.batTeam})</div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;">
          ${inn.ballLog.slice(-60).map(b => `
            <span class="pill ${b==='W'?'pill-warn':(b==='4'||b==='6'?'pill-ok':'')}">${b}</span>
          `).join("") || '<div class="player-meta">No balls bowled yet.</div>'}
        </div>
      </div>`;
  }

  return `
    <div class="card">
      <div class="card-title">📊 Pro Scorecard</div>
      <div class="sub-tabs">
        ${tabs.map(t => `<button class="sub-btn ${scActiveTab===t[0]?'active':''}" onclick="scActiveTab='${t[0]}';renderLiveMatchUI()">${t[1]}</button>`).join("")}
      </div>
      ${content}
    </div>
  `;
}
