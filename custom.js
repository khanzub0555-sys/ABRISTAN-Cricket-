// File: custom.js
// Squad Skills Editor (12 RHB/LHB Shots + Off-Spin/Leg-Spin/Fast/Medium Variations per player),
// Custom Player Creator with Skills, 2D Jersey Color Editor & Youth Academy Trials.

window.CustomUI = (() => {
  let subTab = 'squad';
  let scoutBatch = [];
  let editingPlayerId = null;

  function setSubTab(t) { subTab = t; render(); }

  function restPlayer(pid) {
    const p = window.App.state.players.find(x => x.id === pid);
    if (!p) return;
    p.stamina = 100; p.injuredMatches = 0;
    window.App.toast(`${p.name} rested & 100% fit!`);
    window.App.saveAndRefreshHeader();
    render();
  }

  function openSkillEditor(pid) {
    const p = window.App.state.players.find(x => x.id === pid);
    if (!p) return;
    window.GameData.assignDefaultSkills(p);
    editingPlayerId = pid;
    renderSkillEditorModal();
  }

  function renderSkillEditorModal() {
    const p = window.App.state.players.find(x => x.id === editingPlayerId);
    if (!p) return;
    const shots = window.GameData.getShotCatalog(p.batHand);
    const vars = window.GameData.getBowlerVariations(p.bowlType);

    const html = `
      <div class="stat-box">
        <strong>${p.name}</strong> <span class="card-sub">(${p.country} • ${p.role} • OVR ${p.ovr})</span>
        <div class="grid-2" style="margin-top:8px;">
          <div class="form-row" style="margin-bottom:0;">
            <label>Batting Hand (Shot Map)</label>
            <select onchange="window.CustomUI.updateEditHand(this.value)">
              <option value="RHB" ${p.batHand === 'RHB' ? 'selected' : ''}>Right-Handed (RHB)</option>
              <option value="LHB" ${p.batHand === 'LHB' ? 'selected' : ''}>Left-Handed (LHB)</option>
            </select>
          </div>
          <div class="form-row" style="margin-bottom:0;">
            <label>Bowler Variation Category</label>
            <select onchange="window.CustomUI.updateEditBowlType(this.value)">
              ${Object.entries(window.GameData.BOWLER_TYPE_LABELS).map(([k, lbl]) => `
                <option value="${k}" ${p.bowlType === k ? 'selected' : ''}>${lbl}</option>
              `).join('')}
            </select>
          </div>
        </div>
      </div>

      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
          <span class="stat-label">Batting Shots (${p.batHand} • ${p.batSkills.length}/12)</span>
          <div class="btn-group">
            <button class="btn btn-sm" onclick="window.CustomUI.presetBatSkills(2)">Basic (2)</button>
            <button class="btn btn-sm" onclick="window.CustomUI.presetBatSkills(6)">Pro (6)</button>
            <button class="btn btn-success btn-sm" onclick="window.CustomUI.presetBatSkills(12)">All 12 Shots</button>
          </div>
        </div>
        <div class="skill-check-grid">
          ${shots.map(s => {
            const on = p.batSkills.includes(s.id);
            return `
              <label class="skill-check-item ${on ? 'on' : ''}">
                <input type="checkbox" ${on ? 'checked' : ''} onchange="window.CustomUI.togglePlayerSkill('bat',${s.id})" />
                <div><strong>#${s.id} ${s.name}</strong><div class="card-sub" style="font-size:10px;">${s.desc}</div></div>
              </label>
            `;
          }).join('')}
        </div>
      </div>

      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
          <span class="stat-label">Bowling Variations (${p.bowlType} • ${p.bowlSkills.length}/${vars.length})</span>
          <div class="btn-group">
            <button class="btn btn-sm" onclick="window.CustomUI.presetBowlSkills(2)">Basic (2)</button>
            <button class="btn btn-success btn-sm" onclick="window.CustomUI.presetBowlSkills(99)">All Variations</button>
          </div>
        </div>
        <div class="skill-check-grid">
          ${vars.map(v => {
            const on = p.bowlSkills.includes(v.id);
            return `
              <label class="skill-check-item ${on ? 'on' : ''}">
                <input type="checkbox" ${on ? 'checked' : ''} onchange="window.CustomUI.togglePlayerSkill('bowl',${v.id})" />
                <div><strong>#${v.id} ${v.name}</strong> <span class="card-sub">(${v.kmh} km/h)</span><div class="card-sub" style="font-size:10px;">${v.desc}</div></div>
              </label>
            `;
          }).join('')}
        </div>
      </div>

      <div class="btn-group">
        <button class="btn btn-primary" style="flex:1;" onclick="window.CustomUI.finishSkillEdit()">Save Skills & Close</button>
        <button class="btn" onclick="window.ScorecardUI.openPlayerProfile('${p.id}')">View Saved Maps</button>
      </div>
    `;
    window.App.openModal(`Edit Skills — ${p.name}`, html);
  }

  function updateEditHand(hand) {
    const p = window.App.state.players.find(x => x.id === editingPlayerId);
    if (!p) return;
    p.batHand = hand;
    window.App.saveAndRefreshHeader();
    renderSkillEditorModal();
  }

  function updateEditBowlType(bType) {
    const p = window.App.state.players.find(x => x.id === editingPlayerId);
    if (!p) return;
    p.bowlType = bType;
    const maxV = window.GameData.getBowlerVariations(bType).length;
    p.bowlSkills = p.bowlSkills.filter(id => id <= maxV);
    if (p.bowlSkills.length === 0) p.bowlSkills = [1, 2];
    window.App.saveAndRefreshHeader();
    renderSkillEditorModal();
  }

  function togglePlayerSkill(kind, id) {
    const p = window.App.state.players.find(x => x.id === editingPlayerId);
    if (!p) return;
    const arr = kind === 'bat' ? p.batSkills : p.bowlSkills;
    const idx = arr.indexOf(id);
    if (idx >= 0) {
      if (arr.length <= 1) { window.App.toast('Kam se kam 1 skill active rehni chahiye!'); renderSkillEditorModal(); return; }
      arr.splice(idx, 1);
    } else {
      arr.push(id);
      arr.sort((a, b) => a - b);
    }
    window.App.saveAndRefreshHeader();
    renderSkillEditorModal();
  }

  function presetBatSkills(count) {
    const p = window.App.state.players.find(x => x.id === editingPlayerId);
    if (!p) return;
    const order = [1, 2, 3, 4, 6, 10, 5, 8, 7, 11, 9, 12];
    p.batSkills = order.slice(0, Math.min(12, count)).sort((a, b) => a - b);
    window.App.saveAndRefreshHeader();
    renderSkillEditorModal();
  }

  function presetBowlSkills(count) {
    const p = window.App.state.players.find(x => x.id === editingPlayerId);
    if (!p) return;
    const vars = window.GameData.getBowlerVariations(p.bowlType);
    p.bowlSkills = vars.slice(0, Math.min(vars.length, count)).map(v => v.id);
    window.App.saveAndRefreshHeader();
    renderSkillEditorModal();
  }

  function finishSkillEdit() {
    window.App.closeModal();
    window.App.toast('Player skills saved!');
    render();
    if (window.MatchEngine.hasActiveMatch()) window.MatchEngine.render();
  }

  function createPlayer() {
    const state = window.App.state;
    const name = document.getElementById('cp-name').value.trim();
    const country = document.getElementById('cp-country').value;
    const role = document.getElementById('cp-role').value;
    const batHand = document.getElementById('cp-hand').value;
    const bowlType = document.getElementById('cp-bowltype').value;
    const skillPreset = document.getElementById('cp-skillpreset').value;
    const bat = Math.max(25, Math.min(99, parseInt(document.getElementById('cp-bat').value, 10) || 82));
    const bowl = Math.max(25, Math.min(99, parseInt(document.getElementById('cp-bowl').value, 10) || 65));
    const age = Math.max(16, Math.min(40, parseInt(document.getElementById('cp-age').value, 10) || 21));
    if (!name) { window.App.toast('Enter player name!'); return; }

    const ovr = role === 'AR' ? Math.round((bat + bowl) * 0.54) : (role === 'PACE' || role === 'SPIN' ? bowl : bat);
    const maxV = window.GameData.getBowlerVariations(bowlType).length;

    let batSkills = [1, 2], bowlSkills = [1, 2];
    if (skillPreset === 'ALL') {
      batSkills = [1,2,3,4,5,6,7,8,9,10,11,12];
      bowlSkills = Array.from({ length: maxV }, (_, i) => i + 1);
    } else if (skillPreset === 'PRO') {
      batSkills = [1,2,3,4,6,10];
      bowlSkills = Array.from({ length: Math.min(maxV, 5) }, (_, i) => i + 1);
    }

    const newP = {
      id: `P_CUST_${Date.now()}`, name, country, role, style: 'Custom Pro',
      batHand, bowlType, bat, bowl, ovr: Math.min(99, ovr), age,
      form: 88, stamina: 100, injuredMatches: 0,
      aclTeam: null, aclPrice: 0, basePrice: 1, retired: false,
      batSkills, bowlSkills, career: window.GameData.createEmptyCareer()
    };
    state.players.push(newP);
    window.App.toast(`Player ${name} (${batHand}, ${bowlType}) added!`);
    window.App.saveAndRefreshHeader();
    openSkillEditor(newP.id);
    render();
  }

  function saveTeamStyle() {
    const state = window.App.state;
    const id = document.getElementById('ct-select').value;
    const name = document.getElementById('ct-name').value.trim();
    const code = document.getElementById('ct-code').value.trim().toUpperCase().slice(0, 4);
    const color = document.getElementById('ct-color').value;
    const accent = document.getElementById('ct-accent').value;

    const target = state.nations.find(n => n.id === id) || state.aclTeams.find(t => t.id === id);
    if (!target) return;
    if (name) target.name = name;
    if (code) target.code = code;
    target.color = color;
    target.accent = accent;
    window.App.toast(`${target.name} jersey & name updated!`);
    window.App.saveAndRefreshHeader();
    render();
  }

  function loadSelectedTeamIntoForm() {
    const state = window.App.state;
    const id = document.getElementById('ct-select').value;
    const target = state.nations.find(n => n.id === id) || state.aclTeams.find(t => t.id === id);
    if (!target) return;
    document.getElementById('ct-name').value = target.name;
    document.getElementById('ct-code').value = target.code;
    document.getElementById('ct-color').value = target.color;
    document.getElementById('ct-accent').value = target.accent || '#facc15';
  }

  function scoutYouth() {
    const first = ['Arhaan', 'Zain', 'Reyansh', 'Hamza', 'Aamir', 'Samar', 'Yusuf', 'Rizwan', 'Dev', 'Kabeer'];
    const last = ['Khan', 'Mirza', 'Shaikh', 'Raza', 'Malik', 'Verma', 'Ali', 'Qureshi', 'Pathan', 'Baig'];
    const roles = ['BAT', 'WK', 'AR', 'PACE', 'SPIN'];
    scoutBatch = [0, 1, 2].map(i => {
      const role = roles[Math.floor(Math.random() * roles.length)];
      const bat = role === 'BAT' || role === 'WK' ? 76 + Math.floor(Math.random() * 16) : (role === 'AR' ? 70 + Math.floor(Math.random() * 14) : 38 + Math.floor(Math.random() * 18));
      const bowl = role === 'PACE' || role === 'SPIN' ? 76 + Math.floor(Math.random() * 16) : (role === 'AR' ? 70 + Math.floor(Math.random() * 14) : 28 + Math.floor(Math.random() * 15));
      const ovr = role === 'AR' ? Math.round((bat + bowl) * 0.54) : Math.max(bat, bowl);
      const p = {
        id: `YOUTH_${Date.now()}_${i}`,
        name: `${first[Math.floor(Math.random() * first.length)]} ${last[Math.floor(Math.random() * last.length)]}`,
        country: window.App.state.userNation, role, style: 'Youth Wonderkid',
        bat, bowl, ovr: Math.min(95, ovr), age: 17 + Math.floor(Math.random() * 3),
        form: 85, stamina: 100, injuredMatches: 0,
        aclTeam: null, aclPrice: 0, basePrice: 0.5, retired: false,
        batSkills: [], bowlSkills: [], career: window.GameData.createEmptyCareer()
      };
      return window.GameData.assignDefaultSkills(p);
    });
    render();
  }

  function signYouth(idx) {
    const state = window.App.state;
    const p = scoutBatch[idx];
    if (!p) return;
    if (state.budget < 5) { window.App.toast('Need ₹5 Cr budget to sign youth talent!'); return; }
    state.budget -= 5;
    state.players.push(p);
    scoutBatch.splice(idx, 1);
    window.App.toast(`Signed ${p.name} (Age ${p.age}, OVR ${p.ovr}) to ${state.userNation}!`);
    window.App.saveAndRefreshHeader();
    render();
  }

  function render() {
    const root = document.getElementById('tab-custom');
    if (!root) return;
    const state = window.App.state;
    const mySquad = state.players.filter(p => !p.retired && p.country === state.userNation).sort((a, b) => b.ovr - a.ovr);
    const allTeams = [...state.nations, ...state.aclTeams];

    root.innerHTML = `
      <div class="subtabs">
        <button class="subtab ${subTab === 'squad' ? 'active' : ''}" onclick="window.CustomUI.setSubTab('squad')">Squad, Skills & Maps</button>
        <button class="subtab ${subTab === 'player' ? 'active' : ''}" onclick="window.CustomUI.setSubTab('player')">Create Player</button>
        <button class="subtab ${subTab === 'team' ? 'active' : ''}" onclick="window.CustomUI.setSubTab('team')">Team & 2D Jersey</button>
        <button class="subtab ${subTab === 'academy' ? 'active' : ''}" onclick="window.CustomUI.setSubTab('academy')">Youth Academy</button>
      </div>

      ${subTab === 'squad' ? `
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">${state.userNation} Squad — Skills, Shot Maps & Fitness (${mySquad.length})</div>
              <div class="card-sub">Kisi bhi player ki Batting Shots (#1-#12) ya Bowling Variations customize karein ya Saved Maps dekhein.</div>
            </div>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Player</th><th>Style</th><th>Skills</th><th class="num">OVR</th><th class="num">Form</th><th>Manage</th></tr></thead>
              <tbody>
                ${mySquad.map(p => {
                  window.GameData.assignDefaultSkills(p);
                  const maxV = window.GameData.getBowlerVariations(p.bowlType).length;
                  const fCls = p.form >= 80 ? 'form-up' : (p.form <= 58 ? 'form-down' : 'form-mid');
                  const fArrow = p.form >= 80 ? '▲' : (p.form <= 58 ? '▼' : '●');
                  return `<tr>
                    <td>
                      <strong>${p.name}</strong> <span class="card-sub">(${p.age}y)</span>
                      ${p.injuredMatches > 0 ? '<span class="pill pill-red">INJ</span>' : ''}
                    </td>
                    <td>
                      <span class="mini-tag ${p.batHand === 'LHB' ? 'lhb' : 'rhb'}">${p.batHand}</span>
                      <span class="mini-tag ${p.bowlType === 'FAST' ? 'fast' : (p.bowlType === 'MEDIUM' ? 'med' : 'spin')}">${p.bowlType}</span>
                    </td>
                    <td>
                      <span class="pill pill-blue">Bat ${p.batSkills.length}/12</span>
                      <span class="pill pill-purple">Bowl ${p.bowlSkills.length}/${maxV}</span>
                    </td>
                    <td class="num"><strong>${p.ovr}</strong></td>
                    <td class="num ${fCls}">${fArrow}${Math.round(p.form)}</td>
                    <td>
                      <div class="btn-group">
                        <button class="btn btn-primary btn-sm" onclick="window.CustomUI.openSkillEditor('${p.id}')">Skills</button>
                        <button class="btn btn-gold btn-sm" onclick="window.ScorecardUI.openPlayerProfile('${p.id}')">Maps</button>
                        <button class="btn btn-sm" onclick="window.CustomUI.restPlayer('${p.id}')">Rest</button>
                      </div>
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}

      ${subTab === 'player' ? `
        <div class="card">
          <div class="card-header"><div class="card-title">Custom Player Creator (With Shot & Variation Skills)</div></div>
          <div class="grid-2">
            <div class="form-row"><label>Player Name</label><input id="cp-name" type="text" placeholder="e.g., Shaan Jr." /></div>
            <div class="form-row"><label>Country</label>
              <select id="cp-country">${state.nations.map(n => `<option value="${n.id}" ${n.id === state.userNation ? 'selected' : ''}>${n.name}</option>`).join('')}</select>
            </div>
            <div class="form-row"><label>Role</label>
              <select id="cp-role"><option value="BAT">Batsman</option><option value="WK">Wicketkeeper</option><option value="AR">All-Rounder</option><option value="PACE">Fast Bowler</option><option value="SPIN">Spinner</option></select>
            </div>
            <div class="form-row"><label>Batting Hand (Shot Map)</label>
              <select id="cp-hand"><option value="RHB">Right-Handed (RHB)</option><option value="LHB">Left-Handed (LHB)</option></select>
            </div>
            <div class="form-row"><label>Bowler Variation Type</label>
              <select id="cp-bowltype">
                ${Object.entries(window.GameData.BOWLER_TYPE_LABELS).map(([k, lbl]) => `<option value="${k}">${lbl}</option>`).join('')}
              </select>
            </div>
            <div class="form-row"><label>Starting Skills Pack</label>
              <select id="cp-skillpreset">
                <option value="BASIC">Basic (2 Shots + 2 Variations)</option>
                <option value="PRO" selected>Pro (6 Shots + 5 Variations)</option>
                <option value="ALL">Legend (All 12 Shots + All Variations)</option>
              </select>
            </div>
            <div class="form-row"><label>Age</label><input id="cp-age" type="number" value="21" min="16" max="38" /></div>
            <div class="form-row"><label>Batting Rating (25-99)</label><input id="cp-bat" type="number" value="88" min="25" max="99" /></div>
            <div class="form-row"><label>Bowling Rating (25-99)</label><input id="cp-bowl" type="number" value="72" min="25" max="99" /></div>
          </div>
          <button class="btn btn-primary btn-block" onclick="window.CustomUI.createPlayer()">Create Player & Customize Exact Skills</button>
        </div>
      ` : ''}

      ${subTab === 'team' ? `
        <div class="card">
          <div class="card-header"><div class="card-title">Edit Nation / ACL Franchise Name & 2D Dot Jersey Colors</div></div>
          <div class="form-row">
            <label>Select Team</label>
            <select id="ct-select" onchange="window.CustomUI.loadSelectedTeamIntoForm()">
              ${allTeams.map(t => `<option value="${t.id}">${t.name} (${t.code})</option>`).join('')}
            </select>
          </div>
          <div class="grid-2">
            <div class="form-row"><label>Team Name</label><input id="ct-name" type="text" value="${allTeams[0].name}" /></div>
            <div class="form-row"><label>Short Code</label><input id="ct-code" type="text" value="${allTeams[0].code}" maxlength="4" /></div>
            <div class="form-row"><label>Primary Dot Color</label><input id="ct-color" type="color" value="${allTeams[0].color}" /></div>
            <div class="form-row"><label>Accent Ring Color</label><input id="ct-accent" type="color" value="${allTeams[0].accent || '#facc15'}" /></div>
          </div>
          <button class="btn btn-primary btn-block" onclick="window.CustomUI.saveTeamStyle()">Save Team & Jersey Colors</button>
        </div>
      ` : ''}

      ${subTab === 'academy' ? `
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Abristan Youth Academy Trials</div>
              <div class="card-sub">Scout 17–19 yr old wonderkids and sign them to your national squad (₹5 Cr fee).</div>
            </div>
            <button class="btn btn-gold" onclick="window.CustomUI.scoutYouth()">Run New Trials</button>
          </div>
          <div class="grid-3">
            ${scoutBatch.map((p, i) => `
              <div class="stat-box">
                <div style="display:flex;justify-content:space-between;"><strong>${p.name}</strong><span class="pill pill-blue">${p.role} • ${p.batHand}</span></div>
                <div class="card-sub" style="margin:6px 0;">Age ${p.age} • OVR <strong>${p.ovr}</strong> • ${p.bowlType} • Skills: ${p.batSkills.length}B/${p.bowlSkills.length}W</div>
                <button class="btn btn-success btn-sm btn-block" onclick="window.CustomUI.signYouth(${i})">Sign Talent (₹5 Cr)</button>
              </div>
            `).join('') || '<p class="card-sub">Tap "Run New Trials" to discover 3 young local talents!</p>'}
          </div>
        </div>
      ` : ''}
    `;
  }

  return {
    setSubTab, restPlayer, openSkillEditor, updateEditHand, updateEditBowlType,
    togglePlayerSkill, presetBatSkills, presetBowlSkills, finishSkillEdit,
    createPlayer, saveTeamStyle, loadSelectedTeamIntoForm, scoutYouth, signYouth, render
  };
})();
