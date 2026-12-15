// ABRISTAN Cricket HQ — 8-Step Tour Creator Wizard (v2.2: 3 Sponsor Types — Short Title Only), 24-Team WC & 10-Team CT

let tourWiz = {
  step: 1,
  oppCode: "IND",
  formats: ["ODI"],
  counts: { T20: 3, ODI: 3, Test: 2 },
  sponsor: "ABRISTAN AIR",
  schedule: [],
  streaming: "SAMAYUN 5G",
  prize: 25,
  signed: false
};

function renderToursTab() {
  const el = document.getElementById("tab-tours");
  const opps = STATE.nations.filter(n => n.code !== "ABR");
  const seriesSponsors = STATE.sponsors.filter(s => s.type === "Match / Series / Tournament");
  const streamSponsors = STATE.sponsors.filter(s => s.type === "Streaming Partner");

  if (seriesSponsors.length && !seriesSponsors.some(s => s.title === tourWiz.sponsor)) {
    tourWiz.sponsor = seriesSponsors[0].title;
  }
  if (streamSponsors.length && !streamSponsors.some(s => s.title === tourWiz.streaming)) {
    tourWiz.streaming = streamSponsors[0].title;
  }

  let stepHtml = "";
  if (tourWiz.step === 1) {
    stepHtml = `
      <div class="card-title">Step 1/8: Select Opposite Team</div>
      <select onchange="tourWiz.oppCode=this.value">
        ${opps.map(o => `<option value="${o.code}" ${tourWiz.oppCode===o.code?'selected':''}>${o.name} (Rank #${o.rank})</option>`).join("")}
      </select>`;
  } else if (tourWiz.step === 2) {
    stepHtml = `
      <div class="card-title">Step 2/8: Select Series Formats (T20 / ODI / Test)</div>
      <div class="grid-3">
        ${["T20","ODI","Test"].map(f => {
          const on = tourWiz.formats.includes(f);
          return `<button class="btn ${on?'':'btn-outline'}" onclick="toggleTourFmt('${f}')">${on?'✅ ':'➕ '}${f}</button>`;
        }).join("")}
      </div>`;
  } else if (tourWiz.step === 3) {
    stepHtml = `
      <div class="card-title">Step 3/8: Matches Count Per Series</div>
      ${tourWiz.formats.map(f => `
        <label>${f} Series Matches</label>
        <input type="number" min="1" max="5" value="${tourWiz.counts[f]}" onchange="tourWiz.counts['${f}']=Math.max(1,Number(this.value))">
      `).join("")}`;
  } else if (tourWiz.step === 4) {
    stepHtml = `
      <div class="card-title">Step 4/8: Select Match / Series / Tournament Sponsor (Title)</div>
      <select onchange="tourWiz.sponsor=this.value">
        ${(seriesSponsors.length ? seriesSponsors : STATE.sponsors).map(s => `<option value="${s.title}" ${tourWiz.sponsor===s.title?'selected':''}>${s.title} (${s.value}M AD)</option>`).join("")}
      </select>`;
  } else if (tourWiz.step === 5) {
    if (tourWiz.schedule.length === 0) buildWizardSchedule();
    stepHtml = `
      <div class="card-title">Step 5/8: Schedule Date & Venue (15 Stadiums)</div>
      ${tourWiz.schedule.map((fx, i) => `
        <div class="player-row" style="flex-direction:column;align-items:stretch;">
          <strong>Match ${i+1} (${fx.format})</strong>
          <div class="grid-2" style="margin-top:4px;">
            <input type="date" value="${fx.date}" onchange="tourWiz.schedule[${i}].date=this.value" style="margin:0;">
            <select onchange="tourWiz.schedule[${i}].venue=this.value" style="margin:0;">
              ${STATE.stadiums.map(st => `<option value="${st.name}" ${fx.venue===st.name?'selected':''}>${st.name} (${st.city})</option>`).join("")}
            </select>
          </div>
        </div>
      `).join("")}`;
  } else if (tourWiz.step === 6) {
    stepHtml = `
      <div class="card-title">Step 6/8: Select Streaming Partner (Title)</div>
      <select onchange="tourWiz.streaming=this.value">
        ${(streamSponsors.length ? streamSponsors : STATE.sponsors).map(s => `<option value="${s.title}" ${tourWiz.streaming===s.title?'selected':''}>${s.title} (${s.value}M AD)</option>`).join("")}
      </select>`;
  } else if (tourWiz.step === 7) {
    stepHtml = `
      <div class="card-title">Step 7/8: Set Prize Money (in Million AD)</div>
      <input type="number" min="1" max="200" value="${tourWiz.prize}" onchange="tourWiz.prize=Number(this.value)">`;
  } else if (tourWiz.step === 8) {
    const opp = STATE.nations.find(n => n.code === tourWiz.oppCode);
    stepHtml = `
      <div class="card-title">Step 8/8: Official Pact Sign (MoU)</div>
      <div class="stat-box" style="text-align:left;margin-bottom:10px;">
        <div><strong>Tour:</strong> ${tourWiz.sponsor} ${opp.name} Tour of Abristan</div>
        <div><strong>Series:</strong> ${tourWiz.formats.map(f => `${tourWiz.counts[f]} ${f}`).join(" + ")}</div>
        <div><strong>Series Sponsor:</strong> ${tourWiz.sponsor}</div>
        <div><strong>Streaming Partner:</strong> ${tourWiz.streaming}</div>
        <div><strong>Team Sponsor:</strong> ${STATE.custom.sponsorText || 'MUSK'}</div>
        <div><strong>Prize Pool:</strong> ${tourWiz.prize}.00M AD</div>
      </div>
      <button class="btn btn-gold" style="width:100%;" onclick="signAndCreateTour()">✍️ Sign Pact & Launch Tour</button>`;
  }

  el.innerHTML = `
    <div class="card">
      <div class="card-title">✈️ 8-Step Bilateral Tour Creator</div>
      <div class="step-bar">
        ${[1,2,3,4,5,6,7,8].map(s => `<div class="step-dot ${s<tourWiz.step?'done':(s===tourWiz.step?'curr':'')}"></div>`).join("")}
      </div>
      ${stepHtml}
      <div style="display:flex;justify-content:space-between;margin-top:10px;">
        <button class="btn-sm btn-outline" onclick="wizPrev()" ${tourWiz.step===1?'disabled':''}>⬅️ Back</button>
        ${tourWiz.step < 8 ? `<button class="btn-sm btn" onclick="wizNext()">Next ➡️</button>` : ''}
      </div>
    </div>

    <div class="card">
      <div class="card-title">📅 Active Tours (${STATE.tours.length})</div>
      ${STATE.tours.length === 0 ? `<div class="player-meta">No active tours. Create one above or accept an Away Offer in Mail!</div>` : STATE.tours.map((t, ti) => `
        <div class="card" style="background:var(--card-alt);">
          <div class="card-title">${t.title} <span class="pill pill-c">${t.sponsor}</span></div>
          <div class="player-meta" style="margin-bottom:6px;">Streaming: <strong>${t.streaming}</strong> • Prize: ${fmtAD(t.prize)}</div>
          ${t.fixtures.map((fx, fi) => `
            <div class="player-row">
              <div>
                <strong>M${fi+1} (${fx.format}): ${fx.home} vs ${fx.away}</strong>
                <div class="player-meta">${fx.date} • ${fx.venue} ${fx.played ? `• <strong>${fx.result}</strong>` : ''}</div>
              </div>
              ${fx.played ? `<span class="pill pill-ok">Done</span>` : `<button class="btn-sm btn" onclick="playTourMatch(${ti},${fi})">▶️ Play</button>`}
            </div>
          `).join("")}
        </div>
      `).join("")}
    </div>
  `;
}

function toggleTourFmt(f) {
  if (tourWiz.formats.includes(f)) {
    if (tourWiz.formats.length > 1) tourWiz.formats = tourWiz.formats.filter(x => x !== f);
  } else tourWiz.formats.push(f);
  tourWiz.schedule = [];
  renderToursTab();
}

function buildWizardSchedule() {
  tourWiz.schedule = [];
  let dayOffset = 2;
  tourWiz.formats.forEach(f => {
    for (let i = 0; i < tourWiz.counts[f]; i++) {
      const d = new Date(Date.now() + dayOffset * 86400000).toISOString().slice(0, 10);
      tourWiz.schedule.push({
        format: f,
        date: d,
        venue: STATE.stadiums[(dayOffset) % STATE.stadiums.length].name
      });
      dayOffset += (f === "Test" ? 6 : 3);
    }
  });
}

function wizPrev() { if (tourWiz.step > 1) { tourWiz.step--; renderToursTab(); } }
function wizNext() {
  if (tourWiz.step === 3) buildWizardSchedule();
  if (tourWiz.step < 8) { tourWiz.step++; renderToursTab(); }
}

function signAndCreateTour() {
  const opp = STATE.nations.find(n => n.code === tourWiz.oppCode);
  const fixtures = tourWiz.schedule.map((s, idx) => ({
    id: "fx_" + Date.now() + "_" + idx,
    matchNo: idx + 1,
    format: s.format,
    home: "ABR",
    away: opp.code,
    date: s.date,
    venue: s.venue,
    played: false,
    result: ""
  }));

  STATE.tours.unshift({
    id: "tour_" + Date.now(),
    title: `${tourWiz.sponsor} ${opp.name} Tour of Abristan`,
    oppCode: opp.code,
    sponsor: tourWiz.sponsor,
    streaming: tourWiz.streaming,
    prize: tourWiz.prize * 1000000,
    isAway: false,
    signed: true,
    fixtures
  });

  pushBoardMail(
    "ACB Secretariat <board@abristancricket.ab>",
    `✍️ Pact Signed: ${tourWiz.sponsor} ${opp.name} Tour`,
    `Official MoU signed with ${opp.name}. Series Sponsor: ${tourWiz.sponsor}, Streaming Partner: ${tourWiz.streaming}, Prize Pool: ${tourWiz.prize}.00M AD.`
  );

  tourWiz.step = 1;
  tourWiz.schedule = [];
  saveState();
  renderToursTab();
  showToast("Tour Pact Signed & Scheduled!");
}

function playTourMatch(ti, fi) {
  const t = STATE.tours[ti];
  const fx = t.fixtures[fi];
  startMatchFlow({
    title: `${t.title} — M${fi+1}`,
    teamA: "ABR",
    teamB: t.oppCode,
    format: fx.format,
    venue: fx.venue,
    onComplete: res => {
      fx.played = true;
      fx.result = res.resultText;
      if (res.winner === "ABR") STATE.funds += Math.floor(t.prize / t.fixtures.length);
    }
  });
}

// 24-Team 5-Stage World Cup & 10-Team Champions Trophy
let cupTabView = "wcODI";

function renderCupsTab() {
  const el = document.getElementById("tab-cups");
  const activeCup = STATE.tournaments[cupTabView];

  el.innerHTML = `
    <div class="sub-tabs">
      <button class="sub-btn ${cupTabView==='wcODI'?'active':''}" onclick="cupTabView='wcODI';renderCupsTab()">🏆 24-Team ODI WC</button>
      <button class="sub-btn ${cupTabView==='wcT20'?'active':''}" onclick="cupTabView='wcT20';renderCupsTab()">🔥 24-Team T20 WC</button>
      <button class="sub-btn ${cupTabView==='ctODI'?'active':''}" onclick="cupTabView='ctODI';renderCupsTab()">🥇 10-Team CT</button>
    </div>

    ${!activeCup ? `
      <div class="card" style="text-align:center;">
        <div class="card-title" style="justify-content:center;">Launch ${cupTabView==='ctODI'?'10-Team Champions Trophy':'24-Team 5-Stage World Cup'}</div>
        <p class="player-meta" style="margin-bottom:10px;">
          ${cupTabView==='ctODI'
            ? 'Top 10 Teams → 2 Groups of 5 (Top 4 seeded 2-2) → Top 2 to Semifinals → Final.'
            : 'Pot Seeding (Top 8: 2/grp, #9–12: 1/grp, #13–24: 3/grp) → 4 Groups of 6 → Super 12 (4 Groups of 3) → QF → SF → Final.'}
        </p>
        <button class="btn btn-gold" onclick="launchCup('${cupTabView}')">🚀 Start Tournament</button>
      </div>
    ` : renderCupView(activeCup, cupTabView)}
  `;
}

function launchCup(key) {
  const sorted = [...STATE.nations].sort((a, b) => a.rank - b.rank);
  const fmt = key === "wcT20" ? "T20" : "ODI";
  let groups = {};
  let fixtures = [];

  if (key === "ctODI") {
    const top10 = sorted.slice(0, 10);
    groups = { A: [top10[0].code, top10[3].code, top10[4].code, top10[6].code, top10[8].code], B: [top10[1].code, top10[2].code, top10[5].code, top10[7].code, top10[9].code] };
  } else {
    const p1 = sorted.slice(0, 8), p2 = sorted.slice(8, 12), p3 = sorted.slice(12, 24);
    groups = { A: [], B: [], C: [], D: [] };
    ["A","B","C","D"].forEach((g, gi) => {
      groups[g].push(p1[gi*2].code, p1[gi*2+1].code, p2[gi].code, p3[gi*3].code, p3[gi*3+1].code, p3[gi*3+2].code);
    });
  }

  let mNo = 1;
  Object.entries(groups).forEach(([gName, teams]) => {
    for (let i = 0; i < teams.length; i++) {
      for (let j = i + 1; j < teams.length; j++) {
        fixtures.push({
          id: `cm_${mNo}`, matchNo: mNo, stage: "Group " + gName,
          t1: teams[i], t2: teams[j],
          venue: STATE.stadiums[mNo % STATE.stadiums.length].name,
          played: false, winner: null, result: ""
        });
        mNo++;
      }
    }
  });

  STATE.tournaments[key] = { key, fmt, stageName: "Group Stage", groups, fixtures, champion: null };
  saveState();
  renderCupsTab();
  showToast("Tournament Launched!");
}

function renderCupView(cup, key) {
  return `
    <div class="card">
      <div class="card-title">
        <span>${cup.stageName} (${cup.fmt})</span>
        <button class="btn-sm btn-danger" onclick="STATE.tournaments['${key}']=null;saveState();renderCupsTab()">Reset</button>
      </div>
      <div class="grid-2" style="margin-bottom:10px;">
        ${Object.entries(cup.groups).map(([g, teams]) => `
          <div class="stat-box" style="text-align:left;">
            <strong>Group ${g}</strong>
            <div class="player-meta">${teams.join(", ")}</div>
          </div>
        `).join("")}
      </div>
      <div style="max-height:360px;overflow-y:auto;">
        ${cup.fixtures.map((fx, idx) => `
          <div class="player-row">
            <div>
              <strong>M${fx.matchNo} [${fx.stage}]: ${fx.t1} vs ${fx.t2}</strong>
              <div class="player-meta">${fx.venue} ${fx.played ? `• <strong>${fx.result}</strong>` : ''}</div>
            </div>
            ${fx.played ? `<span class="pill pill-ok">${fx.winner}</span>` : `
              <div style="display:flex;gap:4px;">
                <button class="btn-sm btn" onclick="playCupMatch('${key}',${idx})">▶️</button>
                <button class="btn-sm btn-blue" onclick="simCupMatch('${key}',${idx})">⚡</button>
              </div>
            `}
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

function playCupMatch(key, idx) {
  const cup = STATE.tournaments[key];
  const fx = cup.fixtures[idx];
  startMatchFlow({
    title: `${key.toUpperCase()} M${fx.matchNo}`,
    teamA: fx.t1, teamB: fx.t2, format: cup.fmt, venue: fx.venue,
    onComplete: res => { fx.played = true; fx.winner = res.winner; fx.result = res.resultText; }
  });
}

function simCupMatch(key, idx) {
  const cup = STATE.tournaments[key];
  const fx = cup.fixtures[idx];
  fx.played = true;
  fx.winner = Math.random() < 0.5 ? fx.t1 : fx.t2;
  fx.result = `${fx.winner} won (Sim)`;
  saveState();
  renderCupsTab();
}
