// ABRISTAN Cricket HQ — Record Book (All 3 Formats Separate: 4s, 6s, 5W, 10W) & Player Profile Modal

let recFormat = "ODI";
let recMetric = "runs";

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
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <div>
          <strong style="font-size:16px;">${p.name} #${p.jerseyNo}</strong>
          <div class="player-meta">${p.role} • ${p.batStyle} • <strong>${p.bowlSub}</strong></div>
        </div>
        <div style="text-align:right;">
          <span class="pill pill-ok">BAT ${p.bat}</span>
          <span class="pill pill-vc">BOWL ${p.bowl}</span>
        </div>
      </div>
      <div style="margin-top:8px;">
        <span class="pill pill-warn">Bat Weak: ${p.batWeakPoint}</span>
        <span class="pill pill-ok">Bowl Weak: ${p.bowlWeakPoint}</span>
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
}
