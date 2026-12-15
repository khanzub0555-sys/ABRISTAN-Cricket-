// ABRISTAN Cricket HQ — Official Board Mail & External Away Tour Offers

function pushBoardMail(from, subject, body, type = "board", offerData = null) {
  STATE.mails.unshift({
    id: "m_" + Date.now() + "_" + Math.floor(Math.random() * 999),
    from, subject, body,
    date: new Date().toISOString().slice(0, 10),
    type,
    read: false,
    offerData,
    status: offerData ? "pending" : null
  });
  saveState();
  updateMailBadge();
}

function updateMailBadge() {
  const unread = STATE.mails.filter(m => !m.read).length;
  const b = document.getElementById("mail-badge");
  if (!b) return;
  if (unread > 0) { b.textContent = unread; b.classList.remove("hidden"); }
  else b.classList.add("hidden");
}

function generateExternalAwayOffer() {
  const opps = STATE.nations.filter(n => n.code !== "ABR");
  const opp = opps[Math.floor(Math.random() * opps.length)];
  const fmts = [["ODI", 3], ["T20", 3], ["Test", 2]];
  const pick = fmts[Math.floor(Math.random() * fmts.length)];
  const prize = (12 + Math.floor(Math.random() * 25)) * 1000000;
  const extSp = opp.extSponsor || (opp.name + " Telecom");

  pushBoardMail(
    `${opp.name} Cricket Board <tours@${opp.code.toLowerCase()}cricket.org>`,
    `✈️ Away Tour Offer: Abristan Tour of ${opp.name} (${pick[1]} ${pick[0]}s)`,
    `${opp.name} Cricket Board invites Abristan for an Away Series of ${pick[1]} ${pick[0]} matches. Hosted & sponsored exclusively by ${extSp}. Offered Tour Fee / Prize: ${fmtAD(prize)}.`,
    "offer",
    { oppCode: opp.code, oppName: opp.name, format: pick[0], matches: pick[1], extSponsor: extSp, prize }
  );
  renderMailTab();
  showToast(`New Away Offer from ${opp.name}!`);
}

function handleOfferDecision(mailId, accept) {
  const m = STATE.mails.find(x => x.id === mailId);
  if (!m || !m.offerData || m.status !== "pending") return;
  m.read = true;
  if (accept) {
    m.status = "accepted";
    const o = m.offerData;
    const fixtures = [];
    for (let i = 1; i <= o.matches; i++) {
      fixtures.push({
        id: "fx_" + Date.now() + "_" + i,
        matchNo: i,
        format: o.format,
        home: o.oppCode,
        away: "ABR",
        date: `Day ${i * 3}`,
        venue: `${o.oppName} National Ground (Away)`,
        played: false,
        result: ""
      });
    }
    STATE.tours.unshift({
      id: "tour_" + Date.now(),
      title: `Abristan Tour of ${o.oppName} (Away)`,
      oppCode: o.oppCode,
      sponsor: o.extSponsor,
      streaming: o.extSponsor,
      prize: o.prize,
      isAway: true,
      signed: true,
      fixtures
    });
    STATE.funds += Math.floor(o.prize * 0.25); // Signing advance
    pushBoardMail(
      "ACB Secretariat <board@abristancricket.ab>",
      `✅ Away Tour Accepted: ${o.oppName}`,
      `You accepted ${o.oppName}'s Away Tour offer (Sponsor: ${o.extSponsor}). 25% signing advance credited. Check Tours tab to play matches.`
    );
    showToast("Away Tour Offer Accepted & Scheduled!");
  } else {
    m.status = "rejected";
    showToast("Away Tour Offer Rejected.");
  }
  saveState();
  updateHeaderBranding();
  renderMailTab();
}

function markMailRead(id) {
  const m = STATE.mails.find(x => x.id === id);
  if (m) { m.read = true; saveState(); updateMailBadge(); renderMailTab(); }
}

function renderMailTab() {
  const el = document.getElementById("tab-mail");
  el.innerHTML = `
    <div class="card">
      <div class="card-title">
        <span>📧 Official Board Mail (board@abristancricket.ab)</span>
        <button class="btn-sm btn-gold" onclick="generateExternalAwayOffer()">📩 Check Away Offers</button>
      </div>
      ${STATE.mails.length === 0 ? `<div class="player-meta">No messages in inbox.</div>` : STATE.mails.map(m => `
        <div class="mail-item ${m.read ? '' : 'unread'}" onclick="markMailRead('${m.id}')">
          <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted);">
            <span>${m.from}</span><span>${m.date}</span>
          </div>
          <div style="font-weight:700;margin:4px 0;">${m.read ? '' : '🔵 '}${m.subject}</div>
          <div style="font-size:12px;color:#cbd5e1;">${m.body}</div>
          ${m.offerData ? `
            <div style="margin-top:8px;display:flex;gap:8px;align-items:center;">
              ${m.status === "pending" ? `
                <button class="btn-sm btn" onclick="event.stopPropagation();handleOfferDecision('${m.id}',true)">✅ Accept Offer</button>
                <button class="btn-sm btn-danger" onclick="event.stopPropagation();handleOfferDecision('${m.id}',false)">❌ Reject</button>
              ` : `<span class="pill ${m.status==='accepted'?'pill-ok':'pill-warn'}">${m.status.toUpperCase()}</span>`}
            </div>
          ` : ''}
        </div>
      `).join("")}
    </div>
  `;
}
