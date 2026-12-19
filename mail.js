// File: mail.js
// Board Inbox, Interactive Press Conferences, Sponsor Offers, Injury Replacement Alerts & Milestones

window.MailSystem = (() => {
  function pushMail(type, title, body, meta = null) {
    const state = window.App.state;
    state.mail.unshift({
      id: 'M_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      date: `Season ${state.season} • Wk ${state.week}`,
      type,
      title,
      body,
      read: false,
      actioned: false,
      meta
    });
    if (state.mail.length > 40) state.mail.pop();
    window.App.updateBadges();
  }

  function triggerPostMatchEvent(match, userWon) {
    const state = window.App.state;
    // 1. Press Conference (60% chance after match)
    if (Math.random() < 0.65) {
      pushMail(
        'PRESS',
        `Post-Match Press Conference (${match.teamA.code} vs ${match.teamB.code})`,
        userWon
          ? `Reporter: "Shandaar jeet ke baad dressing room ka mahaul kaisa hai? Kya team title jeetne ke liye taiyaar hai?"`
          : `Reporter: "Is haar ke baad fans niraash hain. Kya playing XI aur tactics mein badlav hoga?"`,
        { userWon }
      );
    }

    // 2. Occasional Injury Replacement Event (18% chance)
    const squad = state.players.filter(p => !p.retired && p.country === state.userNation && p.injuredMatches <= 0);
    if (squad.length > 11 && Math.random() < 0.18) {
      const unlucky = squad[Math.floor(Math.random() * squad.length)];
      unlucky.injuredMatches = 2;
      unlucky.stamina = 45;
      pushMail(
        'INJURY',
        `Injury Alert: ${unlucky.name} sidelined (2 matches)`,
        `Physio Report: ${unlucky.name} ko match ke dauran hamstring strain aaya hai. Aap Custom → Squad mein physio rest de sakte hain ya niche se emergency replacement sign kar sakte hain.`,
        { playerId: unlucky.id }
      );
    }
  }

  function handlePressChoice(mailId, tone) {
    const state = window.App.state;
    const m = state.mail.find(x => x.id === mailId);
    if (!m || m.actioned) return;
    m.read = true;
    m.actioned = true;

    if (tone === 'HUMBLE') {
      state.boardTrust = Math.min(100, state.boardTrust + 4);
      state.morale = Math.min(100, state.morale + 2);
      window.App.toast('Humble answer! Board Trust +4, Morale +2');
    } else if (tone === 'CONFIDENT') {
      state.morale = Math.min(100, state.morale + 5);
      state.fanSupport = Math.min(100, state.fanSupport + 4);
      window.App.toast('Confident answer! Morale +5, Fans +4');
    } else {
      state.fanSupport = Math.min(100, state.fanSupport + 7);
      state.boardTrust = Math.max(20, state.boardTrust - 3);
      window.App.toast('Bold headline! Fans +7, Board Trust -3');
    }
    window.App.saveAndRefreshHeader();
    render();
  }

  function handleSponsor(mailId, accept) {
    const state = window.App.state;
    const m = state.mail.find(x => x.id === mailId);
    if (!m || m.actioned || !m.meta) return;
    m.read = true;
    m.actioned = true;
    if (accept) {
      state.budget += m.meta.upfront;
      state.activeSponsor = {
        name: m.meta.name,
        bonus: m.meta.bonus,
        target: `Win ${m.meta.winsNeeded} matches`,
        winsNeeded: m.meta.winsNeeded,
        winsDone: 0
      };
      window.App.toast(`Signed ${m.meta.name}! +₹${m.meta.upfront} Cr upfront.`);
    } else {
      window.App.toast('Sponsor offer declined.');
    }
    window.App.saveAndRefreshHeader();
    render();
  }

  function signInjuryReplacement(mailId) {
    const state = window.App.state;
    const m = state.mail.find(x => x.id === mailId);
    if (!m || m.actioned) return;
    m.read = true;
    m.actioned = true;
    const rep = {
      id: `REP_${Date.now()}`,
      name: 'Imran Qureshi (Rep)',
      country: state.userNation,
      role: 'AR', style: 'Replacement',
      bat: 78, bowl: 77, ovr: 82, age: 23,
      form: 84, stamina: 100, injuredMatches: 0,
      aclTeam: null, aclPrice: 0, basePrice: 0.5, retired: false,
      career: window.GameData.createEmptyCareer()
    };
    state.players.push(rep);
    window.App.toast(`Emergency replacement ${rep.name} added to squad!`);
    window.App.saveAndRefreshHeader();
    render();
  }

  function markRead(mailId) {
    const m = window.App.state.mail.find(x => x.id === mailId);
    if (m && !m.read) {
      m.read = true;
      window.App.saveAndRefreshHeader();
      render();
    }
  }

  function render() {
    const root = document.getElementById('tab-mail');
    if (!root) return;
    const mails = window.App.state.mail;

    root.innerHTML = `
      <div class="hero">
        <div>
          <h2>Board Inbox, Press Conferences & Events</h2>
          <p>Sponsor offers accept karein, media ke sawalon ka jawab dein aur injury updates track karein.</p>
        </div>
        <button class="btn btn-sm" onclick="window.App.state.mail.forEach(m=>m.read=true);window.App.saveAndRefreshHeader();window.MailSystem.render();">Mark All Read</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px;">
        ${mails.map(m => `
          <div class="mail-item ${m.read ? '' : 'unread'}" onclick="window.MailSystem.markRead('${m.id}')">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <div>
                <span class="pill ${m.type === 'SPONSOR' ? 'pill-gold' : (m.type === 'INJURY' ? 'pill-red' : 'pill-blue')}">${m.type}</span>
                <strong style="margin-left:6px;">${m.title}</strong>
              </div>
              <span class="card-sub">${m.date}</span>
            </div>
            <p style="font-size:12px;color:#cbd5e1;margin-top:8px;line-height:1.45;">${m.body}</p>
            ${!m.actioned && m.type === 'PRESS' ? `
              <div class="btn-group" style="margin-top:10px;">
                <button class="btn btn-sm" onclick="event.stopPropagation();window.MailSystem.handlePressChoice('${m.id}','HUMBLE')">Humble (Board +)</button>
                <button class="btn btn-primary btn-sm" onclick="event.stopPropagation();window.MailSystem.handlePressChoice('${m.id}','CONFIDENT')">Confident (Morale +)</button>
                <button class="btn btn-gold btn-sm" onclick="event.stopPropagation();window.MailSystem.handlePressChoice('${m.id}','BOLD')">Bold Quote (Fans +)</button>
              </div>
            ` : ''}
            ${!m.actioned && m.type === 'SPONSOR' ? `
              <div class="btn-group" style="margin-top:10px;">
                <button class="btn btn-success btn-sm" onclick="event.stopPropagation();window.MailSystem.handleSponsor('${m.id}',true)">Accept Sponsor Deal</button>
                <button class="btn btn-danger btn-sm" onclick="event.stopPropagation();window.MailSystem.handleSponsor('${m.id}',false)">Decline</button>
              </div>
            ` : ''}
            ${!m.actioned && m.type === 'INJURY' ? `
              <div class="btn-group" style="margin-top:10px;">
                <button class="btn btn-primary btn-sm" onclick="event.stopPropagation();window.MailSystem.signInjuryReplacement('${m.id}')">Sign Unsold Replacement (Free)</button>
              </div>
            ` : ''}
          </div>
        `).join('') || '<div class="card"><p class="card-sub">Inbox is empty.</p></div>'}
      </div>
    `;
  }

  return { pushMail, triggerPostMatchEvent, handlePressChoice, handleSponsor, signInjuryReplacement, markRead, render };
})();
