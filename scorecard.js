// File: scorecard.js
// Complete Scorecards, Exact RHB/LHB 12-Shot Wagon Wheel, 22-Yard Bowler Pitch Map Heatmap & Player Profile Modal

window.ScorecardUI = (() => {
  function fmtOvers(balls) { return `${Math.floor(balls / 6)}.${balls % 6}`; }

  function renderInningsCard(inn, teamName) {
    if (!inn) return '<p class="card-sub">Innings not started yet.</p>';
    const sr = (r, b) => (b > 0 ? ((r / b) * 100).toFixed(1) : '0.0');
    const econ = (r, b) => (b > 0 ? ((r / b) * 6).toFixed(2) : '0.00');

    const batRows = inn.battingOrder.map(p => {
      const st = inn.batStats[p.id];
      if (!st || (!st.batted && !st.out)) return '';
      const activeTag = st.onCrease ? ' *' : '';
      const status = st.out ? st.dismissal : (st.onCrease ? 'not out' : 'dnb');
      return `
        <tr>
          <td style="cursor:pointer;" onclick="window.ScorecardUI.openPlayerProfile('${p.id}')">
            <strong style="color:#38bdf8;">${p.name}${activeTag}</strong> <span class="mini-tag ${p.batHand === 'LHB' ? 'lhb' : 'rhb'}">${p.batHand || 'RHB'}</span><br/>
            <span style="color:#94a3b8;font-size:10px;">${status}</span>
          </td>
          <td class="num"><strong>${st.runs}</strong></td>
          <td class="num">${st.balls}</td>
          <td class="num">${st.fours}</td>
          <td class="num">${st.sixes}</td>
          <td class="num">${sr(st.runs, st.balls)}</td>
        </tr>
      `;
    }).join('');

    const bowlRows = inn.bowlingOrder.map(p => {
      const st = inn.bowlStats[p.id];
      if (!st || st.balls === 0) return '';
      return `
        <tr>
          <td style="cursor:pointer;" onclick="window.ScorecardUI.openPlayerProfile('${p.id}')">
            <strong style="color:#38bdf8;">${p.name}</strong> <span style="color:#94a3b8;font-size:10px;">(${p.bowlType || p.role})</span>
          </td>
          <td class="num">${fmtOvers(st.balls)}</td>
          <td class="num">${st.maidens}</td>
          <td class="num">${st.runs}</td>
          <td class="num"><strong>${st.wickets}</strong></td>
          <td class="num">${econ(st.runs, st.balls)}</td>
        </tr>
      `;
    }).join('');

    const fowHtml = inn.fow.length > 0
      ? inn.fow.map((f, i) => `<span class="pill pill-red" style="margin:2px;">${i + 1}-${f.score} (${f.player}, ${f.over})</span>`).join(' ')
      : '<span class="card-sub">No wickets fallen.</span>';

    return `
      <div class="card" style="margin-bottom:10px;">
        <div class="card-header">
          <div class="card-title">${teamName} — ${inn.runs}/${inn.wickets} (${fmtOvers(inn.balls)} ov)</div>
          <span class="pill pill-blue">Extras: ${inn.extras} • Tap player for Shot/Pitch Maps</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Batter</th><th class="num">R</th><th class="num">B</th><th class="num">4s</th><th class="num">6s</th><th class="num">SR</th></tr></thead>
            <tbody>${batRows || '<tr><td colspan="6">No batting data</td></tr>'}</tbody>
          </table>
        </div>
        <div style="margin-top:10px;">
          <div class="card-sub" style="margin-bottom:4px;"><strong>Fall of Wickets:</strong></div>
          <div>${fowHtml}</div>
        </div>
        <div class="table-wrap" style="margin-top:10px;">
          <table>
            <thead><tr><th>Bowler</th><th class="num">O</th><th class="num">M</th><th class="num">R</th><th class="num">W</th><th class="num">Econ</th></tr></thead>
            <tbody>${bowlRows || '<tr><td colspan="6">No bowling data</td></tr>'}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderFullScorecard(match) {
    if (!match || !match.innings || match.innings.length === 0) {
      return '<div class="card"><p class="card-sub">No match scorecard available yet.</p></div>';
    }
    return match.innings.map((inn, idx) => {
      const label = match.format === 'TEST' ? `${inn.batTeam.name} (Inn ${idx + 1})` : `${inn.batTeam.name} Innings`;
      return renderInningsCard(inn, label);
    }).join('');
  }

  function drawWagonWheel(canvasId, shots, batHand = 'RHB', unlockedIds = null) {
    const c = document.getElementById(canvasId);
    if (!c) return;
    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    const cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.41;

    ctx.fillStyle = '#0b1324';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#14532d';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2; ctx.stroke();

    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.50, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#d6b88a';
    ctx.fillRect(cx - 5, cy - 18, 10, 36);
    const batY = cy - 14;

    const catalog = window.GameData.getShotCatalog(batHand);
    const unlockedSet = Array.isArray(unlockedIds) ? new Set(unlockedIds) : null;
    catalog.forEach(sh => {
      const rad = (sh.deg * Math.PI) / 180;
      const bx = cx + Math.cos(rad) * (r * 0.88);
      const by = cy + Math.sin(rad) * (r * 0.88);
      const isUnlocked = !unlockedSet || unlockedSet.has(sh.id);
      ctx.fillStyle = isUnlocked ? 'rgba(2, 132, 199, 0.88)' : 'rgba(51, 65, 85, 0.45)';
      ctx.beginPath(); ctx.arc(bx, by, 8.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = isUnlocked ? '#ffffff' : '#94a3b8';
      ctx.font = 'bold 8.5px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(sh.id), bx, by + 0.5);
    });

    (shots || []).forEach(s => {
      const dist = s.runs === 6 ? r * 0.99 : (s.runs === 4 ? r * 0.93 : r * (0.36 + (s.runs || 1) * 0.16));
      const ex = cx + Math.cos(s.angle) * dist;
      const ey = cy + Math.sin(s.angle) * dist;
      ctx.strokeStyle = s.runs === 6 ? '#facc15' : (s.runs === 4 ? '#38bdf8' : 'rgba(241,245,249,0.68)');
      ctx.lineWidth = s.runs >= 4 ? 2.2 : 1.3;
      ctx.beginPath(); ctx.moveTo(cx, batY); ctx.lineTo(ex, ey); ctx.stroke();
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 10px Segoe UI, sans-serif';
    ctx.fillText(batHand === 'LHB' ? 'LEG-SIDE' : 'OFF-SIDE', 10, 18);
    ctx.textAlign = 'right';
    ctx.fillText(batHand === 'LHB' ? 'OFF-SIDE' : 'LEG-SIDE', w - 10, 18);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8'; ctx.fillText('■ 4s', 10, h - 10);
    ctx.fillStyle = '#facc15'; ctx.fillText('■ 6s', 48, h - 10);
    ctx.fillStyle = '#cbd5e1'; ctx.fillText(`■ 1-3s (${(shots || []).length} shots • ${batHand})`, 88, h - 10);
  }

  function drawPitchMap(canvasId, pitchPoints) {
    const c = document.getElementById(canvasId);
    if (!c) return;
    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    ctx.fillStyle = '#0b1324';
    ctx.fillRect(0, 0, w, h);

    const px = 90, py = 24, pw = w - 180, ph = h - 54;
    ctx.fillStyle = '#14532d';
    ctx.fillRect(px - 24, py - 10, pw + 48, ph + 20);
    ctx.fillStyle = '#d6b88a';
    ctx.fillRect(px, py, pw, ph);

    const zones = [
      { id: 'YORKER', label: 'YORKER', y0: 0.00, y1: 0.18, col: 'rgba(239, 68, 68, 0.16)' },
      { id: 'FULL',   label: 'FULL',   y0: 0.18, y1: 0.38, col: 'rgba(56, 189, 248, 0.14)' },
      { id: 'GOOD',   label: 'GOOD',   y0: 0.38, y1: 0.64, col: 'rgba(34, 197, 94, 0.16)' },
      { id: 'SHORT',  label: 'SHORT',  y0: 0.64, y1: 1.00, col: 'rgba(250, 204, 21, 0.14)' }
    ];
    zones.forEach(z => {
      const zy = py + ph * z.y0;
      const zh = ph * (z.y1 - z.y0);
      ctx.fillStyle = z.col;
      ctx.fillRect(px, zy, pw, zh);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px, zy); ctx.lineTo(px + pw, zy); ctx.stroke();

      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 9.5px Segoe UI, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(z.label, px - 28, zy + zh / 2 + 3);
    });

    const cx = px + pw / 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.setLineDash([4, 4]);
    [-pw * 0.24, 0, pw * 0.24].forEach(dx => {
      ctx.beginPath(); ctx.moveTo(cx + dx, py); ctx.lineTo(cx + dx, py + ph); ctx.stroke();
    });
    ctx.setLineDash([]);

    ctx.fillStyle = '#fde68a';
    [-10, 0, 10].forEach(dx => ctx.fillRect(cx + dx - 1.5, py - 6, 3, 10));

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 9px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OFF', cx - pw * 0.24, py - 12);
    ctx.fillText('MID', cx, py - 12);
    ctx.fillText('LEG', cx + pw * 0.24, py - 12);

    const pts = pitchPoints || [];
    pts.forEach((pt, idx) => {
      const lenFrac = pt.length === 'YORKER' ? 0.09 : (pt.length === 'FULL' ? 0.28 : (pt.length === 'SHORT' ? 0.78 : 0.51));
      const lineFrac = pt.line === 'OFF' ? -0.24 : (pt.line === 'LEG' ? 0.24 : 0);
      const jx = (((idx * 37) % 19) - 9) * 1.4;
      const jy = (((idx * 53) % 17) - 8) * 1.2;
      const bx = cx + pw * lineFrac + jx;
      const by = py + ph * lenFrac + jy;

      ctx.fillStyle = pt.outcome === 'W' ? '#ef4444'
        : (pt.outcome >= 4 ? '#facc15' : (pt.outcome === 0 ? '#38bdf8' : '#ffffff'));
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(bx, by, pt.outcome === 'W' ? 5.2 : 4.2, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    });

    ctx.textAlign = 'left';
    ctx.font = 'bold 10px Segoe UI, sans-serif';
    ctx.fillStyle = '#ef4444'; ctx.fillText('● Wkt', 12, h - 10);
    ctx.fillStyle = '#38bdf8'; ctx.fillText('● Dot', 62, h - 10);
    ctx.fillStyle = '#ffffff'; ctx.fillText('● 1-3', 108, h - 10);
    ctx.fillStyle = '#facc15'; ctx.fillText(`● 4/6  (${pts.length} balls saved)`, 154, h - 10);
  }

  function drawManhattan(canvasId, inn) {
    const c = document.getElementById(canvasId);
    if (!c || !inn) return;
    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    ctx.fillStyle = '#0b1324';
    ctx.fillRect(0, 0, w, h);

    const overs = inn.overRuns || [];
    if (overs.length === 0) {
      ctx.fillStyle = '#94a3b8'; ctx.font = '12px sans-serif';
      ctx.fillText('Play at least 1 over to view Manhattan chart.', 24, h / 2);
      return;
    }

    const pad = 28;
    const maxR = Math.max(12, ...overs.map(o => o.runs));
    const barW = Math.max(8, Math.min(28, (w - pad * 2) / overs.length - 4));

    overs.forEach((o, i) => {
      const bh = ((h - pad * 2) * o.runs) / maxR;
      const x = pad + i * (barW + 4);
      const y = h - pad - bh;
      ctx.fillStyle = o.runs >= 15 ? '#facc15' : '#0284c7';
      ctx.fillRect(x, y, barW, bh);

      for (let wIdx = 0; wIdx < o.wickets; wIdx++) {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(x + barW / 2, y - 6 - wIdx * 9, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), x + barW / 2, h - 10);
    });
  }

  function drawWorm(canvasId, match) {
    const c = document.getElementById(canvasId);
    if (!c || !match || !match.innings.length) return;
    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    ctx.fillStyle = '#0b1324';
    ctx.fillRect(0, 0, w, h);

    const inn1 = match.innings[0];
    const inn2 = match.innings[1];
    const maxOvers = Math.max(1, inn1.overRuns.length, inn2 ? inn2.overRuns.length : 0);
    const maxRuns = Math.max(20, inn1.runs, inn2 ? inn2.runs : 0);
    const pad = 28;

    const plotLine = (inn, color) => {
      if (!inn || inn.overRuns.length === 0) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      let cum = 0;
      ctx.moveTo(pad, h - pad);
      inn.overRuns.forEach((o, i) => {
        cum += o.runs;
        const x = pad + ((i + 1) / maxOvers) * (w - pad * 2);
        const y = h - pad - (cum / maxRuns) * (h - pad * 2);
        ctx.lineTo(x, y);
      });
      ctx.stroke();
    };

    plotLine(inn1, '#38bdf8');
    if (inn2) plotLine(inn2, '#facc15');

    ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 11px sans-serif';
    ctx.fillText(`— ${inn1.batTeam.code}`, 14, 16);
    if (inn2) {
      ctx.fillStyle = '#facc15';
      ctx.fillText(`— ${inn2.batTeam.code}`, 90, 16);
    }
  }

  function openPlayerProfile(playerId) {
    const p = window.App.state.players.find(x => x.id === playerId);
    if (!p) return;
    window.GameData.assignDefaultSkills(p);

    const shots = window.GameData.getShotCatalog(p.batHand);
    const vars = window.GameData.getBowlerVariations(p.bowlType);
    const unlockedShots = shots.filter(s => p.batSkills.includes(s.id));
    const unlockedVars = vars.filter(v => p.bowlSkills.includes(v.id));

    const varCounts = {};
    (p.career.pitchMap || []).forEach(pt => {
      const k = pt.varName || 'Stock';
      if (!varCounts[k]) varCounts[k] = { balls: 0, wkts: 0, runs: 0 };
      varCounts[k].balls += 1;
      if (pt.outcome === 'W') varCounts[k].wkts += 1;
      else if (typeof pt.outcome === 'number') varCounts[k].runs += pt.outcome;
    });
    const varSummaryHtml = Object.keys(varCounts).length > 0
      ? Object.entries(varCounts).map(([k, v]) => `<span class="pill pill-blue" style="margin:2px;">${k}: ${v.balls}b • ${v.wkts}W • ${v.runs}R</span>`).join('')
      : '<span class="card-sub">Match mein bowling karne par har variation ka data yahan save hoga.</span>';

    const html = `
      <div class="stat-box">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
          <div>
            <strong style="font-size:16px;">${p.name}</strong>
            <span class="mini-tag ${p.batHand === 'LHB' ? 'lhb' : 'rhb'}">${p.batHand}</span>
            <span class="mini-tag ${p.bowlType === 'FAST' ? 'fast' : (p.bowlType === 'MEDIUM' ? 'med' : 'spin')}">${window.GameData.BOWLER_TYPE_LABELS[p.bowlType] || p.bowlType}</span>
          </div>
          <span class="pill pill-gold">OVR ${p.ovr}</span>
        </div>
        <div class="card-sub" style="margin-top:5px;">
          ${p.country} • ${p.role} • Age ${p.age} • BAT ${p.bat} • BWL ${p.bowl} • Career: ${p.career.runs}R / ${p.career.wickets}W (${p.career.matches}M)
        </div>
      </div>

      <div class="stat-box">
        <div class="stat-label">Unlocked Batting Shots (${unlockedShots.length}/12)</div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:5px;">
          ${unlockedShots.map(s => `<span class="pill pill-blue">#${s.id} ${s.name}</span>`).join('')}
        </div>
        <div class="stat-label" style="margin-top:10px;">Unlocked Bowling Variations (${unlockedVars.length}/${vars.length})</div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:5px;">
          ${unlockedVars.map(v => `<span class="pill pill-purple">#${v.id} ${v.name}</span>`).join('')}
        </div>
      </div>

      <div class="stat-box">
        <div class="stat-label" style="margin-bottom:6px;">Saved Batter Shot Map (${p.batHand} • ${(p.career.shotMap || []).length} shots)</div>
        <canvas id="prof-wagon" class="analytics-canvas" width="360" height="290"></canvas>
      </div>

      <div class="stat-box">
        <div class="stat-label" style="margin-bottom:6px;">Saved Bowler Pitch Map (${(p.career.pitchMap || []).length} balls)</div>
        <canvas id="prof-pitch" class="analytics-canvas" width="360" height="230"></canvas>
        <div style="margin-top:8px;">${varSummaryHtml}</div>
      </div>

      <div class="btn-group">
        <button class="btn btn-primary" style="flex:1;" onclick="window.CustomUI.openSkillEditor('${p.id}')">Edit Player Skills</button>
        <button class="btn" onclick="window.App.closeModal()">Close</button>
      </div>
    `;

    window.App.openModal(`${p.name} — Skills & Saved Maps`, html);
    setTimeout(() => {
      drawWagonWheel('prof-wagon', p.career.shotMap || [], p.batHand, p.batSkills);
      drawPitchMap('prof-pitch', p.career.pitchMap || []);
    }, 30);
  }

  return { fmtOvers, renderFullScorecard, drawWagonWheel, drawPitchMap, drawManhattan, drawWorm, openPlayerProfile };
})();
