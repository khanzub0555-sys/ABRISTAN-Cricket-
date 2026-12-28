// File: contracts_module.js (v1.01.32 — Player Central Contracts & 8 Legendary Staff Roles x 5 Retired World Legends Each — 1-Season/1-Year Agreements!)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  const HQ = window.AbristanHQ;

  const CONTRACT_GRADES = {
    "A+": { label: "Grade A+ (All-Format Star)", salaryCr: 15, color: "#facc15" },
    "A":  { label: "Grade A (Senior Core)",      salaryCr: 10, color: "#34d399" },
    "B":  { label: "Grade B (Regular XI)",       salaryCr: 6,  color: "#38bdf8" },
    "C":  { label: "Grade C (Squad Player)",     salaryCr: 3,  color: "#cbd5e1" },
    "U":  { label: "Uncapped / Regional",        salaryCr: 1,  color: "#a78bfa" }
  };

  // 8 Staff Roles × 5 Retired Cricket Legends / Elite Specialists from Top Countries
  const COACH_ROLES = [
    {
      key: "mentor",
      title: "Team Mentor",
      icon: "👑",
      bonusDesc: "+3% Big-Match Composure & Team Morale",
      candidates: [
        { name: "MS Dhoni",          country: "IND", tier: "Legend", salaryCr: 14, rating: 96, spec: "Captain Cool · Finishing & Pressure Mastery" },
        { name: "Sachin Tendulkar",  country: "IND", tier: "Legend", salaryCr: 15, rating: 97, spec: "Master Blaster · Batting Aura & Mentorship" },
        { name: "Ricky Ponting",     country: "AUS", tier: "Legend", salaryCr: 13, rating: 95, spec: "Aggressive Mindset & World Cup Pedigree" },
        { name: "Imran Khan",        country: "PAK", tier: "Legend", salaryCr: 13, rating: 95, spec: "Cornered Tigers Leadership & Grit" },
        { name: "Kumar Sangakkara",  country: "SRL", tier: "Legend", salaryCr: 12, rating: 93, spec: "Tactical Intelligence & Calm Guidance" }
      ]
    },
    {
      key: "headCoach",
      title: "Head Coach",
      icon: "🎯",
      bonusDesc: "+3% Match Confidence & Tactical Discipline",
      candidates: [
        { name: "Rahul Dravid",      country: "IND", tier: "Legend", salaryCr: 13, rating: 94, spec: "The Wall · Process & All-Format Structure" },
        { name: "Stephen Fleming",   country: "NZL", tier: "Legend", salaryCr: 13, rating: 95, spec: "IPL / T20 Franchise Mastermind" },
        { name: "Gary Kirsten",      country: "RSA", tier: "Legend", salaryCr: 12, rating: 93, spec: "World Cup Winning Coach · Calm Planner" },
        { name: "Andy Flower",       country: "ZIM", tier: "Legend", salaryCr: 11, rating: 92, spec: "Match-Ups, Data & Knockout Tactics" },
        { name: "Justin Langer",     country: "AUS", tier: "Legend", salaryCr: 11, rating: 91, spec: "High Intensity & Hard-Nosed Cricket" }
      ]
    },
    {
      key: "assistantCoach",
      title: "Assistant Coach",
      icon: "📋",
      bonusDesc: "-10% Match Fatigue & Gameplan Support",
      candidates: [
        { name: "VVS Laxman",        country: "IND", tier: "Legend", salaryCr: 9,  rating: 91, spec: "NCA Pathway & Crisis Strategy" },
        { name: "Mike Hussey",       country: "AUS", tier: "Legend", salaryCr: 10, rating: 93, spec: "Mr. Cricket · Middle-Overs & Chase Brain" },
        { name: "Mahela Jayawardene",country: "SRL", tier: "Legend", salaryCr: 10, rating: 93, spec: "Modern T20 Matchups & Dugout Planning" },
        { name: "Jacques Kallis",    country: "RSA", tier: "Legend", salaryCr: 11, rating: 94, spec: "Greatest All-Rounder · Bat & Bowl Balance" },
        { name: "Brendon McCullum",  country: "NZL", tier: "Legend", salaryCr: 10, rating: 92, spec: "Fearless Attacking Intent (Bazball)" }
      ]
    },
    {
      key: "battingCoach",
      title: "Batting Coach",
      icon: "🏏",
      bonusDesc: "+2% Batting Form Rhythm in Matches & Nets",
      candidates: [
        { name: "Brian Lara",        country: "WIN", tier: "Legend", salaryCr: 13, rating: 96, spec: "Prince of Trinidad · Backlift & Big Hundreds" },
        { name: "AB de Villiers",    country: "RSA", tier: "Legend", salaryCr: 13, rating: 96, spec: "Mr. 360° · Power Hitting & Shot Innovation" },
        { name: "Inzamam-ul-Haq",    country: "PAK", tier: "Legend", salaryCr: 10, rating: 92, spec: "Subcontinent Spin Play & Timing" },
        { name: "Matthew Hayden",    country: "AUS", tier: "Legend", salaryCr: 11, rating: 93, spec: "Powerplay Dominance & Bounce Handling" },
        { name: "Kevin Pietersen",   country: "ENG", tier: "Legend", salaryCr: 11, rating: 92, spec: "Switch-Hit & Counter-Attacking Flair" }
      ]
    },
    {
      key: "fastBowlingCoach",
      title: "Fast Bowling Coach",
      icon: "⚡",
      bonusDesc: "+2% Pace, Swing & Death-Over Yorkers",
      candidates: [
        { name: "Shoaib Akhtar",     country: "PAK", tier: "Legend", salaryCr: 12, rating: 95, spec: "Rawalpindi Express · Express Pace & Bouncers" },
        { name: "Wasim Akram",       country: "PAK", tier: "Legend", salaryCr: 14, rating: 97, spec: "Sultan of Swing · Reverse Swing & Yorkers" },
        { name: "Glenn McGrath",     country: "AUS", tier: "Legend", salaryCr: 13, rating: 96, spec: "Metronome · 4th-Stump Line & Seam Trap" },
        { name: "Dale Steyn",        country: "RSA", tier: "Legend", salaryCr: 13, rating: 95, spec: "Steyn Gun · Outswing at 150 km/h" },
        { name: "Brett Lee",         country: "AUS", tier: "Legend", salaryCr: 11, rating: 93, spec: "High-Speed Rhythm & Death Execution" }
      ]
    },
    {
      key: "spinBowlingCoach",
      title: "Spin Bowling Coach",
      icon: "🌀",
      bonusDesc: "+2% Spin Turn, Flight & Variation Control",
      candidates: [
        { name: "Muttiah Muralitharan", country: "SRL", tier: "Legend", salaryCr: 14, rating: 97, spec: "800 Test Wkts · Doosra & Turn Master" },
        { name: "Shane Warne",          country: "AUS", tier: "Legend", salaryCr: 14, rating: 97, spec: "King of Spin · Flipper, Drift & Mind Games" },
        { name: "Anil Kumble",          country: "IND", tier: "Legend", salaryCr: 12, rating: 94, spec: "Jumbo · Bounce, Accuracy & Fighting Spirit" },
        { name: "Saqlain Mushtaq",      country: "PAK", tier: "Legend", salaryCr: 11, rating: 93, spec: "Inventor of the Doosra & White-Ball Choke" },
        { name: "Daniel Vettori",       country: "NZL", tier: "Legend", salaryCr: 10, rating: 91, spec: "Left-Arm Orthodox Control & Economy" }
      ]
    },
    {
      key: "fieldingCoach",
      title: "Fielding Coach",
      icon: "🧤",
      bonusDesc: "Sharper Catching, Ground Saves & Direct Hits",
      candidates: [
        { name: "Jonty Rhodes",         country: "RSA", tier: "Legend", salaryCr: 11, rating: 97, spec: "Greatest Fielder · Backward Point & Run-Outs" },
        { name: "Suresh Raina",         country: "IND", tier: "Legend", salaryCr: 9,  rating: 92, spec: "Inner-Ring Agility, Slip Catching & Energy" },
        { name: "Paul Collingwood",     country: "ENG", tier: "Legend", salaryCr: 9,  rating: 91, spec: "Flying Catches & Tactical Fielding Angles" },
        { name: "Andrew Symonds",       country: "AUS", tier: "Legend", salaryCr: 10, rating: 93, spec: "Rocket Arm Direct Hits & Boundary Saving" },
        { name: "Tillakaratne Dilshan", country: "SRL", tier: "Legend", salaryCr: 8,  rating: 90, spec: "Close-In Reflexes & Safe Outfield Hands" }
      ]
    },
    {
      key: "physio",
      title: "Team Physio",
      icon: "🩺",
      bonusDesc: "-18% Match Fatigue & Rapid Injury/Fitness Recovery",
      candidates: [
        { name: "Patrick Farhart",  country: "AUS", tier: "Elite",  salaryCr: 8, rating: 95, spec: "Ex-India & IPL Lead Physio · Workload Pro" },
        { name: "Nitin Patel",      country: "IND", tier: "Elite",  salaryCr: 8, rating: 94, spec: "NCA Sports Science & Fast Rehab Specialist" },
        { name: "Alex Kountouris",  country: "AUS", tier: "Elite",  salaryCr: 8, rating: 94, spec: "Cricket Australia Fast-Bowler Load Expert" },
        { name: "Andrew Leipus",    country: "AUS", tier: "Senior", salaryCr: 7, rating: 91, spec: "Long-Tour Stamina & Recovery Architecture" },
        { name: "Tommy Simsek",     country: "NZL", tier: "Senior", salaryCr: 7, rating: 90, spec: "High-Performance Conditioning & Mobility" }
      ]
    }
  ];

  let activeSub = "COACHES"; // "COACHES" | "PLAYERS"

  function makeStaffRecord(role, candIdx, seasonYear) {
    const idx = Math.max(0, Math.min((role.candidates.length - 1), Number(candIdx) || 0));
    const cand = role.candidates[idx];
    const yr = Number(seasonYear) || 1;
    return {
      roleKey: role.key,
      roleTitle: role.title,
      name: cand.name,
      country: cand.country || "INT",
      tier: cand.tier,
      rating: cand.rating,
      spec: cand.spec,
      salaryCr: cand.salaryCr,
      startSeason: yr,
      endSeason: yr,
      durationYears: 1,
      status: "ACTIVE"
    };
  }

  function suggestGradeForPlayer(p, isUncapped) {
    if (isUncapped) return "U";
    const star = Math.max(p.batSkill || 65, p.bowlSkill || 35);
    if (p.isCaptain || star >= 88) return "A+";
    if (p.isVC || star >= 85) return "A";
    if (p.inXI || star >= 82) return "B";
    return "C";
  }

  function formatSeasonRange(yearNum) {
    const y = Number(yearNum) || 1;
    const calStart = 2025 + y;
    return "Season " + y + " (" + calStart + "–" + String(calStart + 1).slice(-2) + " · 1 Year)";
  }

  function ensureContractsState(state) {
    if (!state.boardContracts || typeof state.boardContracts !== "object") {
      state.boardContracts = {
        seasonYear: 1,
        coaches: {},
        players: {}
      };
    }
    const bc = state.boardContracts;
    if (!bc.seasonYear || bc.seasonYear < 1) bc.seasonYear = 1;
    if (!bc.coaches) bc.coaches = {};
    if (!bc.players) bc.players = {};

    // Cleanly migrate legacy single 'bowlingCoach' key if present
    if (bc.coaches.bowlingCoach && !bc.coaches.fastBowlingCoach) {
      delete bc.coaches.bowlingCoach;
    }

    // Seed all 8 Staff Roles (Mentor, Head, Assistant, Batting, Fast Bowling, Spin Bowling, Fielding, Physio)
    COACH_ROLES.forEach((role) => {
      if (!bc.coaches[role.key]) {
        bc.coaches[role.key] = makeStaffRecord(role, 0, bc.seasonYear);
      } else if (!bc.coaches[role.key].country) {
        const match = role.candidates.find((x) => x.name === bc.coaches[role.key].name);
        bc.coaches[role.key].country = match ? match.country : "INT";
      }
    });

    const abrNat = (state.playersByCountry && state.playersByCountry["ABR"]) || [];
    const abrAca = (state.academyPool || []).filter((ap) => !abrNat.some((np) => np.id === ap.id));

    abrNat.forEach((p) => {
      if (!p || !p.id) return;
      if (!bc.players[p.id]) {
        const g = suggestGradeForPlayer(p, false);
        bc.players[p.id] = {
          playerId: p.id, name: p.fullName, isUncapped: false,
          grade: g, salaryCr: CONTRACT_GRADES[g].salaryCr,
          startSeason: bc.seasonYear, endSeason: bc.seasonYear, durationYears: 1, status: "ACTIVE"
        };
      } else {
        bc.players[p.id].name = p.fullName;
        bc.players[p.id].isUncapped = false;
      }
    });

    abrAca.forEach((p) => {
      if (!p || !p.id) return;
      if (!bc.players[p.id]) {
        bc.players[p.id] = {
          playerId: p.id, name: p.fullName, isUncapped: true,
          grade: "U", salaryCr: CONTRACT_GRADES["U"].salaryCr,
          startSeason: bc.seasonYear, endSeason: bc.seasonYear, durationYears: 1, status: "ACTIVE"
        };
      } else {
        bc.players[p.id].name = p.fullName;
      }
    });

    return bc;
  }

  function getActiveStaffBonuses(state) {
    const bc = ensureContractsState(state);
    const yr = bc.seasonYear;
    const isAct = (k) => bc.coaches[k] && bc.coaches[k].status === "ACTIVE" && bc.coaches[k].endSeason >= yr;
    return {
      mentorActive: isAct("mentor"),
      headActive: isAct("headCoach"),
      assistantActive: isAct("assistantCoach"),
      battingActive: isAct("battingCoach"),
      fastBowlingActive: isAct("fastBowlingCoach"),
      spinBowlingActive: isAct("spinBowlingCoach"),
      fieldingActive: isAct("fieldingCoach"),
      physioActive: isAct("physio"),
      confBonus: (isAct("headCoach") ? 2 : 0) + (isAct("mentor") ? 2 : 0),
      fatigueDiscountPct: (isAct("assistantCoach") ? 10 : 0) + (isAct("physio") ? 18 : 0),
      batFormBonus: isAct("battingCoach") ? 2 : 0,
      bowlFormBonus: (isAct("fastBowlingCoach") ? 1 : 0) + (isAct("spinBowlingCoach") ? 1 : 0)
    };
  }

  function computeAnnualPayroll(state) {
    const bc = ensureContractsState(state);
    const yr = bc.seasonYear;
    let coachTotal = 0, playerTotal = 0, activeCoaches = 0, activePlayers = 0;
    COACH_ROLES.forEach((role) => {
      const c = bc.coaches[role.key];
      if (c && c.status === "ACTIVE" && c.endSeason >= yr) {
        coachTotal += Number(c.salaryCr) || 0;
        activeCoaches++;
      }
    });
    Object.values(bc.players).forEach((p) => {
      if (p && p.status === "ACTIVE" && p.endSeason >= yr) {
        playerTotal += Number(p.salaryCr) || 0;
        activePlayers++;
      }
    });
    return { coachTotal, playerTotal, grandTotal: coachTotal + playerTotal, activeCoaches, activePlayers };
  }

  function renameCoach(state, roleKey, newName) {
    const bc = ensureContractsState(state);
    const clean = String(newName || "").trim();
    if (!clean || !bc.coaches[roleKey]) return false;
    bc.coaches[roleKey].name = clean;
    return true;
  }

  function rolloverNewSeason(state, showToast) {
    const bc = ensureContractsState(state);
    bc.seasonYear += 1;
    const yr = bc.seasonYear;
    COACH_ROLES.forEach((role) => {
      const c = bc.coaches[role.key];
      if (c && c.status === "ACTIVE" && c.endSeason < yr) c.status = "EXPIRED";
    });
    Object.values(bc.players).forEach((p) => {
      if (p && p.status === "ACTIVE" && p.endSeason < yr) p.status = "EXPIRED";
    });
    if (showToast) {
      showToast("Naya Contract Year (" + formatSeasonRange(yr) + ") shuru! Expired Staff & Players ke 1-Year Agreements renew karein.");
    }
  }

  function render({ container, state, saveState, showToast, renderAll }) {
    if (!container) return;
    const bc = ensureContractsState(state);
    const yr = bc.seasonYear;
    const pay = computeAnnualPayroll(state);
    const inrGrand = Number((pay.grandTotal * 0.5).toFixed(1));
    const rerender = () => render({ container, state, saveState, showToast, renderAll });

    const chargeFund = (label, costCr) => {
      if (costCr <= 0) return true;
      if (HQ.TournamentsSeries && HQ.TournamentsSeries.addFinanceEntry) {
        HQ.TournamentsSeries.addFinanceEntry(state, label, -costCr);
      } else {
        state.fundMillions = Math.max(0, Math.round((state.fundMillions || 0) - costCr));
      }
      return true;
    };

    const headHtml = '<div class="section-title" style="margin-bottom:8px;">'
      + '<span>Board Central Contracts &amp; Legendary Coaching Staff (8 Roles × 5 Legends · 1-Year Pact)</span>'
      + '<div style="display:flex;gap:5px;flex-wrap:wrap;">'
      + '<span class="ser-tba-pill">' + formatSeasonRange(yr) + '</span>'
      + '<button class="btn btn-gold btn-sm" id="btnContractNextYear" type="button">Next Season Year →</button>'
      + '</div></div>'
      + '<div class="kpi-grid" style="margin-bottom:10px;">'
      + '<div class="kpi-box"><div class="k-label">Staff Signed</div><div class="k-val green">' + pay.activeCoaches + ' / ' + COACH_ROLES.length + '</div><div class="k-sub">' + pay.coachTotal + ' Cr ZED/yr</div></div>'
      + '<div class="kpi-box"><div class="k-label">Players Contracted</div><div class="k-val gold">' + pay.activePlayers + '</div><div class="k-sub">' + pay.playerTotal + ' Cr ZED/yr</div></div>'
      + '<div class="kpi-box"><div class="k-label">Total Annual Payroll</div><div class="k-val blue">' + pay.grandTotal + ' Cr ZED</div><div class="k-sub">≈ ₹' + inrGrand + ' Cr INR</div></div>'
      + '<div class="kpi-box"><div class="k-label">Physio &amp; Staff Boost</div><div class="k-val green">-' + getActiveStaffBonuses(state).fatigueDiscountPct + '% Fat</div><div class="k-sub">+' + getActiveStaffBonuses(state).confBonus + '% Conf</div></div>'
      + '</div>'
      + '<div class="pill-row" id="contractSubPills" style="margin-bottom:10px;">'
      + '<button class="pill ' + (activeSub === "COACHES" ? "active" : "") + '" data-cs="COACHES" type="button">1. Mentor, Coaches &amp; Physio (8 Roles × 5 Legends)</button>'
      + '<button class="pill ' + (activeSub === "PLAYERS" ? "active" : "") + '" data-cs="PLAYERS" type="button">2. Player Central Contracts (' + Object.keys(bc.players).length + ')</button>'
      + '</div>';

    let bodyHtml = "";

    if (activeSub === "COACHES") {
      bodyHtml = '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">'
        + '<span class="muted" style="font-size:0.71rem;">Har staff role (Mentor, Head, Assistant, Batting, <b>Fast Bowling</b>, <b>Spin Bowling</b>, Fielding, <b>Physio</b>) me <b>5 Retired World Legends / Specialists</b> ke options hain (1-Season / 1-Year Agreement).</span>'
        + '<button class="btn btn-primary btn-sm" id="btnRenewAllCoaches" type="button">Renew All 8 Staff (1 Yr)</button>'
        + '</div>'
        + '<div class="ach-grid">'
        + COACH_ROLES.map((role) => {
            const c = bc.coaches[role.key];
            const isAct = c && c.status === "ACTIVE" && c.endSeason >= yr;
            const statusBadge = isAct
              ? '<span class="fmt-pill-tag T20I" style="font-size:0.58rem;">ACTIVE · S' + c.endSeason + ' (1 YR)</span>'
              : '<span class="fmt-pill-tag" style="background:rgba(239,68,68,0.25);color:#fca5a5;font-size:0.58rem;">EXPIRED / VACANT</span>';
            const fImg = (c && c.country && HQ.Flags) ? HQ.Flags.flagImgHTML(c.country, 15) : "";
            const candOpts = role.candidates.map((cand, ci) =>
              '<option value="' + ci + '"' + (c && c.name === cand.name ? " selected" : "") + '>' + cand.name + ' [' + cand.country + '] · ' + cand.salaryCr + ' Cr ZED/yr</option>'
            ).join("");
            return '<div class="ach-card ' + (isAct ? "unlocked" : "") + '">'
              + '<div class="ach-head"><span class="ach-cat">' + role.icon + ' ' + role.title + '</span>' + statusBadge + '</div>'
              + '<b style="font-size:0.85rem;display:flex;align-items:center;gap:5px;margin-top:4px;">' + fImg + ' <span>' + (c ? c.name : "Vacant") + '</span></b>'
              + '<div class="muted" style="font-size:0.67rem;margin:2px 0 6px;">' + (c ? (c.spec + ' · Rtg <b>' + c.rating + '</b> · <b class="gold">' + c.salaryCr + ' Cr ZED/yr</b> (₹' + (c.salaryCr * 0.5) + ' Cr)') : "No staff signed") + '</div>'
              + '<div class="green" style="font-size:0.65rem;font-weight:700;margin-bottom:7px;">Boost: ' + role.bonusDesc + '</div>'
              + '<div style="display:flex;gap:5px;margin-bottom:6px;">'
              + '<select class="coach-cand-sel" data-rk="' + role.key + '" style="flex:1;background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:6px;padding:4px 6px;font-size:0.68rem;">' + candOpts + '</select>'
              + '</div>'
              + '<div style="display:flex;gap:5px;flex-wrap:wrap;">'
              + '<button class="btn btn-gold btn-sm coach-sign-btn" data-rk="' + role.key + '" type="button" style="flex:1;">' + (isAct ? "Renew / Switch (1 Yr)" : "Sign 1-Year Pact") + '</button>'
              + '<button class="btn btn-sm coach-rename-btn" data-rk="' + role.key + '" type="button" title="Rename Staff">✏️</button>'
              + (isAct ? '<button class="btn btn-danger btn-sm coach-rel-btn" data-rk="' + role.key + '" type="button">×</button>' : '')
              + '</div></div>';
          }).join("")
        + '</div>';
    }

    if (activeSub === "PLAYERS") {
      const abrNat = (state.playersByCountry && state.playersByCountry["ABR"]) || [];
      const abrAca = (state.academyPool || []).filter((ap) => !abrNat.some((np) => np.id === ap.id));
      const allOrdered = [
        ...abrNat.map((p) => ({ p, isUncap: false })),
        ...abrAca.map((p) => ({ p, isUncap: true }))
      ];

      const rows = allOrdered.map(({ p, isUncap }, idx) => {
        const ct = bc.players[p.id];
        const isAct = ct && ct.status === "ACTIVE" && ct.endSeason >= yr;
        const gObj = CONTRACT_GRADES[ct ? ct.grade : "C"] || CONTRACT_GRADES["C"];
        const gradeOpts = Object.entries(CONTRACT_GRADES).map(([gk, gv]) =>
          '<option value="' + gk + '"' + (ct && ct.grade === gk ? " selected" : "") + '>' + gk + ' (' + gv.salaryCr + ' Cr)</option>'
        ).join("");
        return '<tr>'
          + '<td>' + (idx + 1) + '</td>'
          + '<td><b>' + p.fullName + '</b> ' + (isUncap ? '<span class="fmt-pill-tag ODI" style="font-size:0.56rem;">UNCAPPED</span>' : '')
          + '<div class="muted" style="font-size:0.64rem;">' + (p.role || "Player") + ' · BAT ' + (p.batSkill || 65) + ' / BWL ' + (p.bowlSkill || 30) + '</div></td>'
          + '<td><select class="pl-grade-sel" data-pid="' + p.id + '" style="background:#050e1c;color:' + gObj.color + ';font-weight:800;border:1px solid var(--border);border-radius:6px;padding:3px 5px;font-size:0.7rem;">' + gradeOpts + '</select></td>'
          + '<td><span class="' + (isAct ? "green" : "red") + '" style="font-size:0.68rem;font-weight:800;">' + (isAct ? ("ACTIVE (S" + ct.endSeason + " · 1 Yr)") : "EXPIRED") + '</span></td>'
          + '<td><div style="display:flex;gap:4px;">'
          + '<button class="lc-mini-btn on pl-sign-btn" data-pid="' + p.id + '" type="button">' + (isAct ? "Renew 1Y" : "Sign 1Y") + '</button>'
          + (isAct ? '<button class="lc-mini-btn danger pl-rel-btn" data-pid="' + p.id + '" type="button">×</button>' : '')
          + '</div></td></tr>';
      }).join("");

      bodyHtml = '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">'
        + '<span class="muted" style="font-size:0.7rem;">Grades: <b class="gold">A+ 15Cr</b> · <b class="green">A 10Cr</b> · <b class="blue">B 6Cr</b> · <b>C 3Cr</b> · <b>Uncapped 1Cr ZED / 1 Year</b></span>'
        + '<div style="display:flex;gap:5px;flex-wrap:wrap;">'
        + '<button class="btn btn-gold btn-sm" id="btnAutoGradeAll" type="button">Auto-Grade All</button>'
        + '<button class="btn btn-primary btn-sm" id="btnRenewAllPlayers" type="button">Sign/Renew All (1 Yr)</button>'
        + '</div></div>'
        + '<div class="table-wrap" style="max-height:360px;overflow-y:auto;"><table class="sq-list-table">'
        + '<thead><tr><th>#</th><th>Player</th><th>Central Grade</th><th>1-Year Status</th><th>Action</th></tr></thead>'
        + '<tbody>' + rows + '</tbody></table></div>';
    }

    container.innerHTML = headHtml + bodyHtml;

    container.querySelectorAll("#contractSubPills .pill").forEach((b) => {
      b.onclick = () => { activeSub = b.dataset.cs; rerender(); };
    });
    document.getElementById("btnContractNextYear").onclick = () => {
      rolloverNewSeason(state, showToast);
      saveState(true);
      rerender();
    };

    if (activeSub === "COACHES") {
      container.querySelectorAll(".coach-sign-btn").forEach((btn) => {
        btn.onclick = () => {
          const rk = btn.dataset.rk;
          const role = COACH_ROLES.find((r) => r.key === rk);
          const sel = container.querySelector('.coach-cand-sel[data-rk="' + rk + '"]');
          const ci = Number(sel ? sel.value : 0);
          bc.coaches[rk] = makeStaffRecord(role, ci, yr);
          chargeFund("Staff 1-Yr Pact: " + role.title + " (" + bc.coaches[rk].name + ")", bc.coaches[rk].salaryCr);
          saveState(true);
          if (renderAll) renderAll(); else rerender();
          showToast(role.title + " Signed: " + bc.coaches[rk].name + " (1 Year · " + bc.coaches[rk].salaryCr + " Cr ZED)!");
        };
      });
      container.querySelectorAll(".coach-rel-btn").forEach((btn) => {
        btn.onclick = () => {
          const rk = btn.dataset.rk;
          if (bc.coaches[rk]) bc.coaches[rk].status = "EXPIRED";
          saveState(true); rerender();
          showToast("Staff released! Naya legend sign kar sakte hain.");
        };
      });
      container.querySelectorAll(".coach-rename-btn").forEach((btn) => {
        btn.onclick = () => {
          const rk = btn.dataset.rk;
          const c = bc.coaches[rk];
          if (!c) return;
          const modal = document.getElementById("renameVenueModal");
          if (!modal) return;
          document.getElementById("renameVenueModalTitle").textContent = "Rename " + c.roleTitle;
          document.getElementById("renameVenueNameInput").value = c.name;
          document.getElementById("renameVenueCityInput").value = c.spec || c.roleTitle;
          modal.dataset.mode = "COACH_RENAME";
          modal.dataset.targetId = rk;
          modal.classList.add("open");
        };
      });
      const btnRenewAllC = document.getElementById("btnRenewAllCoaches");
      if (btnRenewAllC) {
        btnRenewAllC.onclick = () => {
          let totalFee = 0;
          COACH_ROLES.forEach((role) => {
            const c = bc.coaches[role.key];
            if (c) {
              c.startSeason = yr;
              c.endSeason = yr;
              c.status = "ACTIVE";
              totalFee += Number(c.salaryCr) || 0;
            }
          });
          chargeFund("All 8 Coaching & Physio Staff 1-Yr Pacts (S" + yr + ")", totalFee);
          saveState(true);
          if (renderAll) renderAll(); else rerender();
          showToast("Sabhi 8 Staff (Mentor, Coaches & Physio) ke 1-Year Agreements renew ho gaye (" + totalFee + " Cr ZED)!");
        };
      }
    }

    if (activeSub === "PLAYERS") {
      container.querySelectorAll(".pl-grade-sel").forEach((sel) => {
        sel.onchange = (e) => {
          const pid = sel.dataset.pid;
          const g = e.target.value;
          if (bc.players[pid] && CONTRACT_GRADES[g]) {
            bc.players[pid].grade = g;
            bc.players[pid].salaryCr = CONTRACT_GRADES[g].salaryCr;
            saveState(true); rerender();
          }
        };
      });
      container.querySelectorAll(".pl-sign-btn").forEach((btn) => {
        btn.onclick = () => {
          const ct = bc.players[btn.dataset.pid];
          if (!ct) return;
          ct.startSeason = yr; ct.endSeason = yr; ct.durationYears = 1; ct.status = "ACTIVE";
          chargeFund("Central Contract (1 Yr): " + ct.name + " [" + ct.grade + "]", ct.salaryCr);
          saveState(true);
          if (renderAll) renderAll(); else rerender();
          showToast(ct.name + " Central Contract Signed: Grade " + ct.grade + " (" + ct.salaryCr + " Cr ZED / 1 Year)!");
        };
      });
      container.querySelectorAll(".pl-rel-btn").forEach((btn) => {
        btn.onclick = () => {
          const ct = bc.players[btn.dataset.pid];
          if (ct) ct.status = "EXPIRED";
          saveState(true); rerender();
          showToast("Player contract expired/released.");
        };
      });
      const btnAutoG = document.getElementById("btnAutoGradeAll");
      if (btnAutoG) {
        btnAutoG.onclick = () => {
          const abrNat = (state.playersByCountry && state.playersByCountry["ABR"]) || [];
          abrNat.forEach((p) => {
            if (bc.players[p.id]) {
              const g = suggestGradeForPlayer(p, false);
              bc.players[p.id].grade = g;
              bc.players[p.id].salaryCr = CONTRACT_GRADES[g].salaryCr;
            }
          });
          saveState(true); rerender();
          showToast("Sabhi players ko skill ke hisaab se Central Contract Grades assign ho gaye!");
        };
      }
      const btnRenewAllP = document.getElementById("btnRenewAllPlayers");
      if (btnRenewAllP) {
        btnRenewAllP.onclick = () => {
          let cnt = 0, fee = 0;
          Object.values(bc.players).forEach((ct) => {
            if (ct.status !== "ACTIVE" || ct.endSeason < yr) {
              ct.startSeason = yr; ct.endSeason = yr; ct.status = "ACTIVE";
              fee += Number(ct.salaryCr) || 0; cnt++;
            }
          });
          if (cnt === 0) return showToast("Sabhi players ke 1-Year Central Contracts pehle se Active hain!");
          chargeFund("Batch Player Central Contracts (" + cnt + " Players · S" + yr + ")", fee);
          saveState(true);
          if (renderAll) renderAll(); else rerender();
          showToast(cnt + " Players ke 1-Year Central Contracts sign ho gaye (" + fee + " Cr ZED)!");
        };
      }
    }
  }

  window.AbristanHQ.ContractsModule = {
    CONTRACT_GRADES,
    COACH_ROLES,
    makeStaffRecord,
    ensureContractsState,
    getActiveStaffBonuses,
    computeAnnualPayroll,
    renameCoach,
    rolloverNewSeason,
    render
  };
})();
