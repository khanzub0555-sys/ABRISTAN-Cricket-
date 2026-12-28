// File: contracts_module.js (v1.01.31 — Player Central Contracts & 5 Coaching Staff 1-Year / 1-Season Agreements!)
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

  const COACH_ROLES = [
    {
      key: "headCoach",
      title: "Head Coach",
      icon: "🎯",
      bonusDesc: "+3% Match Confidence & Team Morale",
      candidates: [
        { name: "Javed Miandad Khan",    tier: "Elite",  salaryCr: 12, rating: 92, spec: "Tactics & Big-Match Composure" },
        { name: "Tariq Mahmood (ABR)",   tier: "Senior", salaryCr: 8,  rating: 85, spec: "ABRISTAN Home Conditions Master" },
        { name: "Stephen Fleming Style", tier: "Pro",    salaryCr: 10, rating: 89, spec: "Calm Leadership & Chase Planner" }
      ]
    },
    {
      key: "assistantCoach",
      title: "Assistant Coach",
      icon: "📋",
      bonusDesc: "-12% Match Fatigue & Faster Recovery",
      candidates: [
        { name: "Imran Farhat (ABR)",    tier: "Senior", salaryCr: 6, rating: 84, spec: "Workload & Fitness Management" },
        { name: "Rashid Latif Style",    tier: "Pro",    salaryCr: 7, rating: 87, spec: "Tactical Support & Wicketkeeping" },
        { name: "Salman Butt (ABR)",     tier: "Local",  salaryCr: 4, rating: 80, spec: "Regional Pathway Coordinator" }
      ]
    },
    {
      key: "battingCoach",
      title: "Batting Coach",
      icon: "🏏",
      bonusDesc: "+2% Batting Form Rhythm in Nets & Matches",
      candidates: [
        { name: "Younis Khan Style",     tier: "Elite",  salaryCr: 9, rating: 91, spec: "Middle-Overs Anchoring & Spin Play" },
        { name: "Fawad Alam (ABR)",      tier: "Senior", salaryCr: 6, rating: 85, spec: "Powerplay & Death-Over Hitting" },
        { name: "Vikram Rathour Style",  tier: "Pro",    salaryCr: 8, rating: 88, spec: "Technical Shot-Map Specialist" }
      ]
    },
    {
      key: "bowlingCoach",
      title: "Bowling Coach",
      icon: "🔥",
      bonusDesc: "+2% Bowling Control & Variation Discipline",
      candidates: [
        { name: "Wasim Akram Style",     tier: "Elite",  salaryCr: 10, rating: 93, spec: "Reverse Swing & Death Yorkers" },
        { name: "Saqlain Mushtaq Style", tier: "Pro",    salaryCr: 8,  rating: 89, spec: "Spin Variations & Doosra Master" },
        { name: "Umar Gul (ABR)",        tier: "Senior", salaryCr: 6,  rating: 84, spec: "T10/T20I Pace Control" }
      ]
    },
    {
      key: "fieldingCoach",
      title: "Fielding Coach",
      icon: "🧤",
      bonusDesc: "Sharper Catching, Ground Saves & Direct Hits",
      candidates: [
        { name: "Jonty Rhodes Style",    tier: "Elite",  salaryCr: 8, rating: 92, spec: "Inner-Ring Agility & Direct Hits" },
        { name: "T. Dilip Style",        tier: "Pro",    salaryCr: 6, rating: 87, spec: "High-Catching & Slip Cordon" },
        { name: "Kamran Akmal (ABR)",    tier: "Local",  salaryCr: 4, rating: 81, spec: "Boundary Relay & WK Drills" }
      ]
    }
  ];

  let activeSub = "COACHES"; // "COACHES" | "PLAYERS"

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

    // Seed default 1-Year Agreements for all 5 Coaching Staff roles if empty
    COACH_ROLES.forEach((role) => {
      if (!bc.coaches[role.key]) {
        const defC = role.candidates[0];
        bc.coaches[role.key] = {
          roleKey: role.key,
          roleTitle: role.title,
          name: defC.name,
          tier: defC.tier,
          rating: defC.rating,
          spec: defC.spec,
          salaryCr: defC.salaryCr,
          startSeason: bc.seasonYear,
          endSeason: bc.seasonYear, // 1 Season = 1 Year Agreement
          durationYears: 1,
          status: "ACTIVE"
        };
      }
    });

    // Sync every ABRISTAN National + Uncapped Academy player into Central Contracts
    const abrNat = (state.playersByCountry && state.playersByCountry["ABR"]) || [];
    const abrAca = (state.academyPool || []).filter((ap) => !abrNat.some((np) => np.id === ap.id));

    abrNat.forEach((p) => {
      if (!p || !p.id) return;
      if (!bc.players[p.id]) {
        const g = suggestGradeForPlayer(p, false);
        bc.players[p.id] = {
          playerId: p.id,
          name: p.fullName,
          isUncapped: false,
          grade: g,
          salaryCr: CONTRACT_GRADES[g].salaryCr,
          startSeason: bc.seasonYear,
          endSeason: bc.seasonYear,
          durationYears: 1,
          status: "ACTIVE"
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
          playerId: p.id,
          name: p.fullName,
          isUncapped: true,
          grade: "U",
          salaryCr: CONTRACT_GRADES["U"].salaryCr,
          startSeason: bc.seasonYear,
          endSeason: bc.seasonYear,
          durationYears: 1,
          status: "ACTIVE"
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
      headActive: isAct("headCoach"),
      assistantActive: isAct("assistantCoach"),
      battingActive: isAct("battingCoach"),
      bowlingActive: isAct("bowlingCoach"),
      fieldingActive: isAct("fieldingCoach"),
      confBonus: isAct("headCoach") ? 3 : 0,
      fatigueDiscountPct: isAct("assistantCoach") ? 12 : 0,
      batFormBonus: isAct("battingCoach") ? 2 : 0,
      bowlFormBonus: isAct("bowlingCoach") ? 2 : 0
    };
  }

  function computeAnnualPayroll(state) {
    const bc = ensureContractsState(state);
    const yr = bc.seasonYear;
    let coachTotal = 0, playerTotal = 0, activeCoaches = 0, activePlayers = 0;
    Object.values(bc.coaches).forEach((c) => {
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
    Object.values(bc.coaches).forEach((c) => {
      if (c && c.status === "ACTIVE" && c.endSeason < yr) c.status = "EXPIRED";
    });
    Object.values(bc.players).forEach((p) => {
      if (p && p.status === "ACTIVE" && p.endSeason < yr) p.status = "EXPIRED";
    });
    if (showToast) {
      showToast("Naya Contract Year (" + formatSeasonRange(yr) + ") shuru! Expired Coaches & Players ke 1-Year Agreements renew karein.");
    }
  }

  function render({ container, state, saveState, showToast, renderAll }) {
    if (!container) return;
    const bc = ensureContractsState(state);
    const yr = bc.seasonYear;
    const pay = computeAnnualPayroll(state);
    const inrGrand = Number((pay.grandTotal * 0.5).toFixed(1)); // 100 ZED = 50 INR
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
      + '<span>Board Central Contracts &amp; Coaching Staff (1-Season / 1-Year Agreements)</span>'
      + '<div style="display:flex;gap:5px;flex-wrap:wrap;">'
      + '<span class="ser-tba-pill">' + formatSeasonRange(yr) + '</span>'
      + '<button class="btn btn-gold btn-sm" id="btnContractNextYear" type="button">Next Season Year →</button>'
      + '</div></div>'
      + '<div class="kpi-grid" style="margin-bottom:10px;">'
      + '<div class="kpi-box"><div class="k-label">Coaches Signed</div><div class="k-val green">' + pay.activeCoaches + ' / 5</div><div class="k-sub">' + pay.coachTotal + ' Cr ZED/yr</div></div>'
      + '<div class="kpi-box"><div class="k-label">Players Contracted</div><div class="k-val gold">' + pay.activePlayers + '</div><div class="k-sub">' + pay.playerTotal + ' Cr ZED/yr</div></div>'
      + '<div class="kpi-box"><div class="k-label">Total Annual Payroll</div><div class="k-val blue">' + pay.grandTotal + ' Cr ZED</div><div class="k-sub">≈ ₹' + inrGrand + ' Cr INR</div></div>'
      + '<div class="kpi-box"><div class="k-label">Agreement Term</div><div class="k-val">1 Season</div><div class="k-sub">1 Year Auto-Track</div></div>'
      + '</div>'
      + '<div class="pill-row" id="contractSubPills" style="margin-bottom:10px;">'
      + '<button class="pill ' + (activeSub === "COACHES" ? "active" : "") + '" data-cs="COACHES" type="button">1. Coaching Staff Agreements (5 Roles)</button>'
      + '<button class="pill ' + (activeSub === "PLAYERS" ? "active" : "") + '" data-cs="PLAYERS" type="button">2. Player Central Contracts (' + Object.keys(bc.players).length + ')</button>'
      + '</div>';

    let bodyHtml = "";

    // ==================== SUB 1: 5 COACHING STAFF 1-YEAR AGREEMENTS ====================
    if (activeSub === "COACHES") {
      bodyHtml = '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">'
        + '<span class="muted" style="font-size:0.71rem;">Har coach (Head, Assistant, Batting, Bowling, Fielding) ka <b>1 Season / 1 Year</b> official agreement hai — active coaches match aur training me real boost dete hain!</span>'
        + '<button class="btn btn-primary btn-sm" id="btnRenewAllCoaches" type="button">Renew All 5 Coaches (1 Yr)</button>'
        + '</div>'
        + '<div class="ach-grid">'
        + COACH_ROLES.map((role) => {
            const c = bc.coaches[role.key];
            const isAct = c && c.status === "ACTIVE" && c.endSeason >= yr;
            const statusBadge = isAct
              ? '<span class="fmt-pill-tag T20I" style="font-size:0.6rem;">ACTIVE · S' + c.endSeason + ' (1 YR)</span>'
              : '<span class="fmt-pill-tag" style="background:rgba(239,68,68,0.25);color:#fca5a5;font-size:0.6rem;">EXPIRED / VACANT</span>';
            const candOpts = role.candidates.map((cand, ci) =>
              '<option value="' + ci + '"' + (c && c.name === cand.name ? " selected" : "") + '>' + cand.name + ' (' + cand.tier + ' · ' + cand.salaryCr + ' Cr ZED/yr)</option>'
            ).join("");
            return '<div class="ach-card ' + (isAct ? "unlocked" : "") + '">'
              + '<div class="ach-head"><span class="ach-cat">' + role.icon + ' ' + role.title + '</span>' + statusBadge + '</div>'
              + '<b style="font-size:0.86rem;display:block;margin-top:4px;">' + (c ? c.name : "Vacant") + '</b>'
              + '<div class="muted" style="font-size:0.68rem;margin:2px 0 6px;">' + (c ? (c.spec + ' · Rating <b>' + c.rating + '</b> · Fee: <b class="gold">' + c.salaryCr + ' Cr ZED/yr</b> (₹' + (c.salaryCr * 0.5) + ' Cr)') : "No coach signed") + '</div>'
              + '<div class="green" style="font-size:0.66rem;font-weight:700;margin-bottom:7px;">Boost: ' + role.bonusDesc + '</div>'
              + '<div style="display:flex;gap:5px;margin-bottom:6px;">'
              + '<select class="coach-cand-sel" data-rk="' + role.key + '" style="flex:1;background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:6px;padding:4px 6px;font-size:0.68rem;">' + candOpts + '</select>'
              + '</div>'
              + '<div style="display:flex;gap:5px;flex-wrap:wrap;">'
              + '<button class="btn btn-gold btn-sm coach-sign-btn" data-rk="' + role.key + '" type="button" style="flex:1;">' + (isAct ? "Renew / Switch (1 Yr)" : "Sign 1-Year Pact") + '</button>'
              + '<button class="btn btn-sm coach-rename-btn" data-rk="' + role.key + '" type="button" title="Rename Coach">✏️</button>'
              + (isAct ? '<button class="btn btn-danger btn-sm coach-rel-btn" data-rk="' + role.key + '" type="button">Release</button>' : '')
              + '</div></div>';
          }).join("")
        + '</div>';
    }

    // ==================== SUB 2: PLAYER CENTRAL CONTRACTS (1-SEASON / 1-YEAR) ====================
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

    // Wire Sub-Pills & Rollover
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
          const cand = role && role.candidates[Number(sel ? sel.value : 0)] || role.candidates[0];
          bc.coaches[rk] = {
            roleKey: rk,
            roleTitle: role.title,
            name: cand.name,
            tier: cand.tier,
            rating: cand.rating,
            spec: cand.spec,
            salaryCr: cand.salaryCr,
            startSeason: yr,
            endSeason: yr,
            durationYears: 1,
            status: "ACTIVE"
          };
          chargeFund("Coach 1-Yr Pact: " + role.title + " (" + cand.name + ")", cand.salaryCr);
          saveState(true);
          if (renderAll) renderAll(); else rerender();
          showToast(role.title + " Agreement Signed: " + cand.name + " (1 Year · " + cand.salaryCr + " Cr ZED)!");
        };
      });
      container.querySelectorAll(".coach-rel-btn").forEach((btn) => {
        btn.onclick = () => {
          const rk = btn.dataset.rk;
          if (bc.coaches[rk]) bc.coaches[rk].status = "EXPIRED";
          saveState(true); rerender();
          showToast("Coach released! Naya coach sign kar sakte hain.");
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
          chargeFund("All 5 Coaching Staff 1-Yr Agreements (S" + yr + ")", totalFee);
          saveState(true);
          if (renderAll) renderAll(); else rerender();
          showToast("Sabhi 5 Coaches ka 1-Year Agreement sign/renew ho gaya (" + totalFee + " Cr ZED)!");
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
            saveState(true);
            rerender();
          }
        };
      });
      container.querySelectorAll(".pl-sign-btn").forEach((btn) => {
        btn.onclick = () => {
          const pid = btn.dataset.pid;
          const ct = bc.players[pid];
          if (!ct) return;
          ct.startSeason = yr;
          ct.endSeason = yr;
          ct.durationYears = 1;
          ct.status = "ACTIVE";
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
              ct.startSeason = yr;
              ct.endSeason = yr;
              ct.status = "ACTIVE";
              fee += Number(ct.salaryCr) || 0;
              cnt++;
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
    ensureContractsState,
    getActiveStaffBonuses,
    computeAnnualPayroll,
    renameCoach,
    rolloverNewSeason,
    render
  };
})();
