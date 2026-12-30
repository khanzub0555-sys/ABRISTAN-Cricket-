// File: acl_module.js (v1.01.30 — Ultra-Fast ACL T10 Interface, Season 1 No-RTM/No-Retention, Skip & Resume Any Pool, Pick Any Player to Auction, 1000 Cr ZED, Unlimited Overseas & IPL Playoffs/Caps!)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  const HQ = window.AbristanHQ;
  const ACL_VER = "1.01.36";
  const MAX_SQUAD = 16;
  const MIN_SQUAD = 11;
  const INITIAL_PURSE_CR = 1000; // 1000 Crore ZED (= ₹500 Crore INR)
  const ZED_TO_INR = 0.5;        // 100 ZED = 50 INR
  const MAX_RETENTIONS = 4;
  const RETENTION_SLABS = [40, 30, 20, 15]; // Cr ZED (Season 2+ only)
  const INITIAL_RTM_CARDS = 2;              // Season 2+ only

  let cheersSoundOn = true;
  let cheerAudioCtx = null;
  let cheerBurstTimer = null;
  let poolDisplayLimit = 36;
  let quickPickQuery = "";
  let shortlistSearch = "";
  let shortlistCountry = "ALL";
  let shortlistPool = "ALL";
  let shortlistDisplayLimit = 50;
  let shortlistDraftIds = null;
  let armedAutoAction = null; // "POOL" | "ALL" | null (2-Tap Safety Lock!)
  let armedAutoTimer = null;

  // Exact 6 teams in requested order (IDs synced with flags.js: SM, AB, KH, AN, ZN, PR)
  const CANONICAL_ACL_TEAMS = [
    { id: "ACL1", name: "Samayun",  region: "Samayun",   city: "Samayun City",     homeVenueId: "ST_SAM_01", budget: INITIAL_PURSE_CR, rating: 86 },
    { id: "ACL2", name: "Abriyah",  region: "Samayun",   city: "Abriyah",          homeVenueId: "ST_SAM_03", budget: INITIAL_PURSE_CR, rating: 84 },
    { id: "ACL4", name: "Kohistan", region: "Kohistan",  city: "Koh-E-Qaf",        homeVenueId: "ST_KOH_01", budget: INITIAL_PURSE_CR, rating: 82 },
    { id: "ACL5", name: "Al Noor",  region: "Al Nooriz", city: "Madinat-Ul-Fatah", homeVenueId: "ST_ALN_01", budget: INITIAL_PURSE_CR, rating: 85 },
    { id: "ACL6", name: "Zanooriz", region: "Zanooriz",  city: "Arabian City",     homeVenueId: "ST_ZAN_02", budget: INITIAL_PURSE_CR, rating: 81 },
    { id: "ACL3", name: "Paristan", region: "Paristan",  city: "Mohammaddan",      homeVenueId: "ST_PAR_02", budget: INITIAL_PURSE_CR, rating: 83 }
  ];

  const CANONICAL_ORDER = ["ACL1", "ACL2", "ACL4", "ACL5", "ACL6", "ACL3"];

  const POOL_META = [
    { order: 1, short: "P1 Bat",  label: "Pool 1: Batting" },
    { order: 2, short: "P2 WK",   label: "Pool 2: Wicket-Keeper" },
    { order: 3, short: "P3 AR",   label: "Pool 3: All-Rounder" },
    { order: 4, short: "P4 Spin", label: "Pool 4: Spin Bowlers" },
    { order: 5, short: "P5 Fast", label: "Pool 5: Fast Bowlers" },
    { order: 6, short: "P6 ABR",  label: "Pool 6: Abristan Uncapped & Academy" }
  ];

  function roundZed(val) {
    return Number((Number(val) || 0).toFixed(2));
  }

  function formatZed(cr, compact) {
    const v = roundZed(cr);
    if (v <= 0) return compact ? "0" : "0 ZED";
    if (v < 1) {
      const lakh = Number((v * 100).toFixed(1));
      return compact ? (lakh + "L") : (lakh + " Lakh ZED");
    }
    const str = Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2)));
    return compact ? (str + " Cr") : (str + " Cr ZED");
  }

  function formatInrFromZed(cr) {
    const inrCr = Number(((Number(cr) || 0) * ZED_TO_INR).toFixed(3));
    if (inrCr <= 0) return "₹0 INR";
    if (inrCr < 1) {
      const lakh = Number((inrCr * 100).toFixed(1));
      return "₹" + lakh + " Lakh INR";
    }
    const str = Number.isInteger(inrCr) ? String(inrCr) : String(Number(inrCr.toFixed(2)));
    return "₹" + str + " Cr INR";
  }

  function getPlayerTierAndBase(star, isAcademy) {
    const s = Number(star) || 65;
    if (isAcademy || s < 80) return { tier: "LOWER", tierLabel: "Lower · 50L ZED", basePrice: 0.5 };
    if (s < 88) return { tier: "MEDIUM", tierLabel: "Medium · 1 Cr ZED", basePrice: 1 };
    return { tier: "HIGH", tierLabel: "High · 5 Cr ZED", basePrice: 5 };
  }

  function playSoldCheers(isMegaBuy) {
    if (!cheersSoundOn) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!cheerAudioCtx) cheerAudioCtx = new AC();
      if (cheerAudioCtx.state === "suspended") cheerAudioCtx.resume();
      const ctx = cheerAudioCtx;
      const now = ctx.currentTime;

      [0, 0.13].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(idx === 0 ? 190 : 155, now + offset);
        osc.frequency.exponentialRampToValueAtTime(55, now + offset + 0.09);
        g.gain.setValueAtTime(0.28, now + offset);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.10);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.11);
      });

      const notes = isMegaBuy ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i === notes.length - 1 ? "sine" : "triangle";
        const t0 = now + 0.18 + i * 0.075;
        osc.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.14, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.30);
      });

      const dur = isMegaBuy ? 1.8 : 1.3;
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        const clapPulse = (Math.sin(i / (ctx.sampleRate * 0.018)) > 0.7 ? 1.25 : 0.85);
        data[i] = (b0 + b1 + b2 + white * 0.14) * clapPulse;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(950, now + 0.15);
      filter.frequency.linearRampToValueAtTime(1450, now + 0.65);
      filter.frequency.linearRampToValueAtTime(800, now + dur);
      filter.Q.value = 0.85;

      const cGain = ctx.createGain();
      cGain.gain.setValueAtTime(0.001, now + 0.12);
      cGain.gain.linearRampToValueAtTime(isMegaBuy ? 0.22 : 0.16, now + 0.42);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.12);

      noise.connect(filter);
      filter.connect(cGain);
      cGain.connect(ctx.destination);
      noise.start(now + 0.12);
      noise.stop(now + dur + 0.15);
    } catch {}
  }

  function triggerVisualCheerBurst() {
    try {
      const existing = document.getElementById("aclCheerOverlayBurst");
      if (existing) existing.remove();
      const wrap = document.createElement("div");
      wrap.id = "aclCheerOverlayBurst";
      wrap.className = "acl-cheer-burst";
      const icons = ["🎉", "👏", "🏏", "🔥", "🎊", "🙌", "🏆", "⭐"];
      let html = "";
      for (let i = 0; i < 14; i++) {
        const left = 6 + Math.floor(Math.random() * 88);
        const delay = (Math.random() * 0.3).toFixed(2);
        const dur = (1.0 + Math.random() * 0.55).toFixed(2);
        html += '<span class="acl-cheer-particle" style="left:' + left + '%;animation-delay:' + delay + 's;animation-duration:' + dur + 's;">' + icons[i % icons.length] + '</span>';
      }
      wrap.innerHTML = html;
      document.body.appendChild(wrap);
      clearTimeout(cheerBurstTimer);
      cheerBurstTimer = setTimeout(() => {
        if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
      }, 1900);
    } catch {}
  }

  function normalizeTeamName(id, rawName) {
    const clean = String(rawName || "").trim();
    if (id === "ACL5" && (!clean || clean === "Al Nooriz")) return "Al Noor";
    if (id === "ACL5" && clean === "Al Nooriz Stars") return "Al Noor Stars";
    const def = CANONICAL_ACL_TEAMS.find((c) => c.id === id);
    return clean || (def ? def.name : id);
  }

  function orderTeamsCanonical(list) {
    return [...(list || [])].sort((a, b) => {
      const ia = CANONICAL_ORDER.indexOf(a.id);
      const ib = CANONICAL_ORDER.indexOf(b.id);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }


  function getCoachRolesCatalog() {
    if (HQ.ContractsModule && Array.isArray(HQ.ContractsModule.COACH_ROLES)) {
      return HQ.ContractsModule.COACH_ROLES;
    }
    return [];
  }

  function ensureTeamLeadershipAndStaff(team, teamIdx, seasonNum) {
    if (!team) return;
    const yr = Number(seasonNum) || 1;
    if (!team.staff || typeof team.staff !== "object") team.staff = {};
    const roles = getCoachRolesCatalog();
    roles.forEach((role, rIdx) => {
      if (!team.staff[role.key]) {
        const pickIdx = (teamIdx + rIdx) % role.candidates.length;
        if (HQ.ContractsModule && HQ.ContractsModule.makeStaffRecord) {
          team.staff[role.key] = HQ.ContractsModule.makeStaffRecord(role, pickIdx, yr);
        } else {
          const cand = role.candidates[pickIdx] || role.candidates[0];
          team.staff[role.key] = {
            roleKey: role.key, roleTitle: role.title, name: cand.name, country: cand.country || "INT",
            tier: cand.tier, rating: cand.rating, spec: cand.spec, salaryCr: cand.salaryCr,
            startSeason: yr, endSeason: yr, durationYears: 1, status: "ACTIVE"
          };
        }
      }
    });
    // Validate Captain & Vice-Captain IDs against current squad
    const sq = Array.isArray(team.squad) ? team.squad : [];
    if (team.captainId && !sq.some((p) => p.id === team.captainId)) team.captainId = null;
    if (team.viceCaptainId && !sq.some((p) => p.id === team.viceCaptainId)) team.viceCaptainId = null;
    if (team.captainId && team.viceCaptainId && team.captainId === team.viceCaptainId) team.viceCaptainId = null;
    if (!team.captainId && sq.length >= 1) {
      const best = [...sq].sort((a, b) => Math.max(b.batSkill || 0, b.bowlSkill || 0) - Math.max(a.batSkill || 0, a.bowlSkill || 0));
      team.captainId = best[0].id;
    }
    if (!team.viceCaptainId && sq.length >= 2) {
      const best2 = [...sq].filter((p) => p.id !== team.captainId).sort((a, b) => Math.max(b.batSkill || 0, b.bowlSkill || 0) - Math.max(a.batSkill || 0, a.bowlSkill || 0));
      if (best2[0]) team.viceCaptainId = best2[0].id;
    }
  }

  function setTeamCaptain(acl, teamId, playerId) {
    const tm = (acl.teams || []).find((x) => x.id === teamId);
    if (!tm || !(tm.squad || []).some((p) => p.id === playerId)) return false;
    tm.captainId = playerId;
    if (tm.viceCaptainId === playerId) tm.viceCaptainId = null;
    return true;
  }

  function setTeamViceCaptain(acl, teamId, playerId) {
    const tm = (acl.teams || []).find((x) => x.id === teamId);
    if (!tm || !(tm.squad || []).some((p) => p.id === playerId)) return false;
    tm.viceCaptainId = playerId;
    if (tm.captainId === playerId) tm.captainId = null;
    return true;
  }

  function renameAclTeamStaff(acl, teamId, roleKey, newName) {
    const clean = String(newName || "").trim();
    if (!clean) return false;
    const tm = (acl.teams || []).find((x) => x.id === teamId);
    if (!tm || !tm.staff || !tm.staff[roleKey]) return false;
    tm.staff[roleKey].name = clean;
    return true;
  }
  function ensureTransfersLog(acl) {
    if (!Array.isArray(acl.transfersLog)) acl.transfersLog = [];
    return acl.transfersLog;
  }

  function removeSquadPlayer(acl, teamId, playerId, mode, refundPurse) {
    const tmIdx = (acl.teams || []).findIndex((x) => x.id === teamId);
    if (tmIdx === -1) return { ok: false, msg: "Team nahi mili." };
    const tm = acl.teams[tmIdx];
    const pIdx = (tm.squad || []).findIndex((p) => p.id === playerId);
    if (pIdx === -1) return { ok: false, msg: "Player squad mein nahi mila." };

    const removed = tm.squad.splice(pIdx, 1)[0];
    const doRefund = refundPurse !== false;
    const paidPrice = roundZed(Number(removed.price) || 0);
    const refundAmt = doRefund ? paidPrice : 0;
    if (refundAmt > 0) {
      tm.budget = roundZed((Number(tm.budget) || 0) + refundAmt);
    }

    const isDelete = mode === "DELETE";
    const poolIdx = (acl.auctionPool || []).findIndex((x) => x.id === playerId);
    if (isDelete) {
      if (poolIdx !== -1) acl.auctionPool.splice(poolIdx, 1);
      if (acl.currentLotId === playerId) acl.currentLotId = null;
      if (shortlistDraftIds && shortlistDraftIds.has(playerId)) shortlistDraftIds.delete(playerId);
    } else {
      // RELEASE back into live auction pool as available for bidding again!
      if (poolIdx !== -1) {
        acl.auctionPool[poolIdx].soldTo = null;
        acl.auctionPool[poolIdx].soldPrice = 0;
        acl.auctionPool[poolIdx].isAccelerated = false;
      } else {
        const star = Math.max(removed.batSkill || 65, removed.bowlSkill || 35);
        const ti = getPlayerTierAndBase(star, !!removed.manualAbr && star < 80);
        const cat = classifyAuctionPool({
          role: removed.role,
          bowlingStyle: removed.bowlingStyle,
          countryCode: removed.countryCode,
          batSkill: removed.batSkill,
          bowlSkill: removed.bowlSkill
        });
        acl.auctionPool.push({
          id: removed.id,
          name: removed.name,
          countryCode: removed.countryCode || "ABR",
          role: removed.role || "Batsman",
          battingHand: removed.battingHand || "RHB",
          bowlingStyle: removed.bowlingStyle || "None (Non-Bowler)",
          batSkill: removed.batSkill || 65,
          bowlSkill: removed.bowlSkill || 35,
          age: removed.age || 24,
          isUncappedAcademy: false,
          poolOrder: cat.order,
          poolLabel: cat.label,
          perfTier: ti.tier,
          perfLabel: ti.tierLabel,
          basePrice: ti.basePrice,
          soldTo: null,
          soldPrice: 0
        });
      }
      acl.auctionDone = false;
    }

    if (tm.captainId === playerId) tm.captainId = null;
    if (tm.viceCaptainId === playerId) tm.viceCaptainId = null;
    ensureTeamLeadershipAndStaff(tm, tmIdx, acl.seasonNumber || 1);
    resetLot(acl);

    const logText = isDelete
      ? ("DELETED 🗑 " + removed.name + " from " + tm.name + (refundAmt > 0 ? (" (+" + formatZed(refundAmt, true) + " refund)") : ""))
      : ("RELEASED ↩ " + removed.name + " from " + tm.name + " -> Auction Pool" + (refundAmt > 0 ? (" (+" + formatZed(refundAmt, true) + " refund)") : ""));
    if (!Array.isArray(acl.bidLog)) acl.bidLog = [];
    acl.bidLog.unshift(logText);
    if (acl.bidLog.length > 24) acl.bidLog.length = 24;

    ensureTransfersLog(acl).unshift({
      ts: Date.now(),
      type: isDelete ? "DELETE" : "RELEASE",
      player: removed.name,
      countryCode: removed.countryCode || "ABR",
      fromTeam: tm.name,
      toTeam: isDelete ? "Deleted" : "Auction Pool",
      fee: refundAmt
    });
    if (acl.transfersLog.length > 40) acl.transfersLog.length = 40;

    return { ok: true, removed, refunded: refundAmt, mode: isDelete ? "DELETE" : "RELEASE", msg: logText };
  }

  function transferSquadPlayer(acl, fromTeamId, playerId, toTeamId, feeCr, swapPlayerId) {
    if (fromTeamId === toTeamId) return { ok: false, msg: "Do alag teams select karein!" };
    const fromIdx = (acl.teams || []).findIndex((x) => x.id === fromTeamId);
    const toIdx = (acl.teams || []).findIndex((x) => x.id === toTeamId);
    if (fromIdx === -1 || toIdx === -1) return { ok: false, msg: "Team nahi mili." };

    const fromTm = acl.teams[fromIdx];
    const toTm = acl.teams[toIdx];
    const pIdx = (fromTm.squad || []).findIndex((p) => p.id === playerId);
    if (pIdx === -1) return { ok: false, msg: "Player selling team mein nahi mila." };

    const fee = Math.max(0, roundZed(Number(feeCr) || 0));
    const hasSwap = !!(swapPlayerId && String(swapPlayerId).trim());

    if (!hasSwap && toTm.squad.length >= MAX_SQUAD) {
      return { ok: false, msg: toTm.name + " squad full (" + MAX_SQUAD + "/" + MAX_SQUAD + ")! Swap option use karein ya pehle wahan se 1 player remove karein." };
    }
    if ((Number(toTm.budget) || 0) < fee) {
      return { ok: false, msg: toTm.name + " ke paas " + formatZed(fee) + " purse nahi hai! (Available: " + formatZed(toTm.budget) + ")" };
    }

    let swapObj = null;
    if (hasSwap) {
      const sIdx = (toTm.squad || []).findIndex((p) => p.id === swapPlayerId);
      if (sIdx === -1) return { ok: false, msg: "Swap player target team mein nahi mila." };
      swapObj = toTm.squad.splice(sIdx, 1)[0];
    }

    const movingPlayer = fromTm.squad.splice(pIdx, 1)[0];
    movingPlayer.retained = false;
    movingPlayer.viaRtm = false;
    movingPlayer.viaTransfer = true;
    movingPlayer.price = hasSwap ? (Number(movingPlayer.price) || 0) : fee;
    toTm.squad.push(movingPlayer);

    if (swapObj) {
      swapObj.retained = false;
      swapObj.viaRtm = false;
      swapObj.viaTransfer = true;
      fromTm.squad.push(swapObj);
    }

    if (fee > 0) {
      toTm.budget = Math.max(0, roundZed((Number(toTm.budget) || 0) - fee));
      fromTm.budget = roundZed((Number(fromTm.budget) || 0) + fee);
    }

    // Sync auctionPool soldTo/soldPrice
    const pPool = (acl.auctionPool || []).find((x) => x.id === movingPlayer.id);
    if (pPool) {
      pPool.soldTo = toTm.id;
      if (!hasSwap) pPool.soldPrice = fee;
    }
    if (swapObj) {
      const sPool = (acl.auctionPool || []).find((x) => x.id === swapObj.id);
      if (sPool) sPool.soldTo = fromTm.id;
    }

    // Sync season playerStats team label if player has already played matches
    if (acl.records && acl.records.playerStats) {
      if (acl.records.playerStats[movingPlayer.name]) {
        acl.records.playerStats[movingPlayer.name].teamId = toTm.id;
        acl.records.playerStats[movingPlayer.name].teamName = toTm.name;
      }
      if (swapObj && acl.records.playerStats[swapObj.name]) {
        acl.records.playerStats[swapObj.name].teamId = fromTm.id;
        acl.records.playerStats[swapObj.name].teamName = fromTm.name;
      }
    }

    if (fromTm.captainId === movingPlayer.id) fromTm.captainId = null;
    if (fromTm.viceCaptainId === movingPlayer.id) fromTm.viceCaptainId = null;
    if (swapObj) {
      if (toTm.captainId === swapObj.id) toTm.captainId = null;
      if (toTm.viceCaptainId === swapObj.id) toTm.viceCaptainId = null;
    }
    ensureTeamLeadershipAndStaff(fromTm, fromIdx, acl.seasonNumber || 1);
    ensureTeamLeadershipAndStaff(toTm, toIdx, acl.seasonNumber || 1);

    const logText = swapObj
      ? ("SWAP ⇄ " + movingPlayer.name + " (" + fromTm.name + "→" + toTm.name + ") ⇄ " + swapObj.name + (fee > 0 ? (" + " + formatZed(fee, true)) : " (Direct)"))
      : ("TRANSFER ⇄ " + movingPlayer.name + ": " + fromTm.name + " → " + toTm.name + " (" + (fee > 0 ? formatZed(fee, true) : "Free") + ")");

    if (!Array.isArray(acl.bidLog)) acl.bidLog = [];
    acl.bidLog.unshift(logText);
    if (acl.bidLog.length > 24) acl.bidLog.length = 24;

    ensureTransfersLog(acl).unshift({
      ts: Date.now(),
      type: swapObj ? "SWAP" : "TRANSFER",
      player: movingPlayer.name + (swapObj ? (" ⇄ " + swapObj.name) : ""),
      countryCode: movingPlayer.countryCode || "ABR",
      fromTeam: fromTm.name,
      toTeam: toTm.name,
      fee
    });
    if (acl.transfersLog.length > 40) acl.transfersLog.length = 40;

    return { ok: true, msg: logText, moved: movingPlayer, swapped: swapObj };
  }

  function openPlayerActionModal({ acl, teamId, playerId, initialMode, saveState, showToast, onDone }) {
    const modal = document.getElementById("aclPlayerActionModal");
    if (!modal) return;
    const fromTm = (acl.teams || []).find((x) => x.id === teamId);
    if (!fromTm) return;
    const p = (fromTm.squad || []).find((x) => x.id === playerId);
    if (!p) return;

    const otherTeams = (acl.teams || []).filter((x) => x.id !== teamId);
    if (!otherTeams.length) return;

    let activeMode = initialMode === "REMOVE" ? "REMOVE" : "TRANSFER";
    const boughtPrice = roundZed(Number(p.price) || 0);
    const fImg = HQ.Flags ? HQ.Flags.flagImgHTML(p.countryCode || "ABR", 22) : "";

    const renderModalBody = () => {
      const targetSelPrev = document.getElementById("aclPaTargetTeam");
      const selToId = (targetSelPrev && otherTeams.some((x) => x.id === targetSelPrev.value))
        ? targetSelPrev.value
        : (otherTeams.find((x) => x.squad.length < MAX_SQUAD)?.id || otherTeams[0].id);
      const toTm = otherTeams.find((x) => x.id === selToId) || otherTeams[0];

      const titleEl = document.getElementById("aclPaTitle");
      if (titleEl) titleEl.textContent = "Manage Bought Player — " + p.name;

      const infoEl = document.getElementById("aclPaPlayerInfo");
      if (infoEl) {
        infoEl.innerHTML = '<div style="display:flex;align-items:center;gap:8px;">'
          + fImg
          + '<div style="min-width:0;flex:1;">'
          + '<b style="font-size:0.9rem;color:#fff;">' + p.name + '</b> '
          + '<span class="muted" style="font-size:0.7rem;">[' + (p.countryCode || "ABR") + ' · ' + (p.role || "Player") + ']</span>'
          + '<div class="muted" style="font-size:0.7rem;margin-top:2px;">Team: <b class="gold">' + fromTm.name + '</b> · Bought: <b class="green">' + (boughtPrice > 0 ? formatZed(boughtPrice) : "Free / ABR") + '</b> · BAT ' + (p.batSkill || 70) + ' / BWL ' + (p.bowlSkill || 35) + '</div>'
          + '</div></div>';
      }

      const modePills = document.getElementById("aclPaModePills");
      if (modePills) {
        modePills.querySelectorAll(".pill").forEach((b) => {
          b.classList.toggle("active", b.dataset.pam === activeMode);
        });
      }

      const pane = document.getElementById("aclPaBody");
      if (!pane) return;

      if (activeMode === "TRANSFER") {
        const feeInputPrev = document.getElementById("aclPaFeeInput");
        const swapPrev = document.getElementById("aclPaSwapSel");
        const curFeeVal = feeInputPrev ? feeInputPrev.value : String(boughtPrice);
        const curSwapVal = (swapPrev && (toTm.squad || []).some((x) => x.id === swapPrev.value)) ? swapPrev.value : "";

        const teamOpts = otherTeams.map((t) =>
          '<option value="' + t.id + '"' + (t.id === toTm.id ? " selected" : "") + '>'
          + t.name + ' (Sq ' + t.squad.length + '/' + MAX_SQUAD + ' · Purse ' + formatZed(t.budget, true) + ' ZED)</option>'
        ).join("");
        const swapOpts = '<option value="">None — Straight Transfer (Cash/Free)</option>'
          + (toTm.squad || []).map((sp) =>
              '<option value="' + sp.id + '"' + (sp.id === curSwapVal ? " selected" : "") + '>'
              + sp.name + ' [' + sp.countryCode + ' · ' + (sp.role || "").split(" ")[0] + ' · ' + (sp.price ? formatZed(sp.price, true) : "ABR") + ']</option>'
            ).join("");

        const feeNum = Math.max(0, roundZed(Number(curFeeVal) || 0));
        const destFullNoSwap = !curSwapVal && toTm.squad.length >= MAX_SQUAD;
        const lowPurse = feeNum > (Number(toTm.budget) || 0);
        const canConfirm = !destFullNoSwap && !lowPurse;

        pane.innerHTML = '<div class="field"><label>Transfer To Franchise (Destination Team)</label>'
          + '<select id="aclPaTargetTeam">' + teamOpts + '</select></div>'
          + '<div class="field"><label>Swap Player (Optional — 1-for-1 Swap)</label>'
          + '<select id="aclPaSwapSel">' + swapOpts + '</select></div>'
          + '<div class="field"><label>' + (curSwapVal ? ('Extra Cash Fee Paid by ' + toTm.name + ' → ' + fromTm.name + ' (Cr ZED)') : ('Transfer Fee (Cr ZED) — Paid by ' + toTm.name)) + '</label>'
          + '<input type="number" id="aclPaFeeInput" min="0" step="0.25" value="' + curFeeVal + '" />'
          + '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">'
          + '<button type="button" class="btn btn-sm acl-pa-qf" data-fee="0">Free (0 Cr)</button>'
          + '<button type="button" class="btn btn-sm acl-pa-qf" data-fee="' + roundZed(boughtPrice * 0.5) + '">Half (' + formatZed(boughtPrice * 0.5, true) + ')</button>'
          + '<button type="button" class="btn btn-sm acl-pa-qf" data-fee="' + boughtPrice + '">Bought (' + formatZed(boughtPrice, true) + ')</button>'
          + '</div></div>'
          + '<div class="acl-pa-preview">'
          + '<div><b>' + fromTm.name + ':</b> ' + formatZed(fromTm.budget, true) + ' → <b class="green">' + formatZed(roundZed(fromTm.budget + feeNum), true) + '</b> (Sq ' + (curSwapVal ? fromTm.squad.length : Math.max(0, fromTm.squad.length - 1)) + '/' + MAX_SQUAD + ')</div>'
          + '<div><b>' + toTm.name + ':</b> ' + formatZed(toTm.budget, true) + ' → <b class="' + (lowPurse ? "red" : "gold") + '">' + formatZed(roundZed(toTm.budget - feeNum), true) + '</b> (Sq ' + (curSwapVal ? toTm.squad.length : toTm.squad.length + 1) + '/' + MAX_SQUAD + ')</div>'
          + (destFullNoSwap ? '<div class="red" style="font-weight:800;margin-top:4px;">⚠ ' + toTm.name + ' squad full (16/16)! Swap chunein ya dusri team.</div>' : '')
          + (lowPurse ? '<div class="red" style="font-weight:800;margin-top:4px;">⚠ ' + toTm.name + ' ke paas itna purse nahi hai!</div>' : '')
          + '</div>'
          + '<div class="dialog-actions" style="margin-top:12px;">'
          + '<button type="button" class="btn" id="btnAclPaCancel">Cancel</button>'
          + '<button type="button" class="btn btn-gold" id="btnAclPaConfirmTransfer"' + (canConfirm ? "" : " disabled") + '>' + (curSwapVal ? "⇄ Confirm Swap" : "⇄ Confirm Transfer") + '</button>'
          + '</div>';

        document.getElementById("aclPaTargetTeam").onchange = () => {
          const sw = document.getElementById("aclPaSwapSel");
          if (sw) sw.value = "";
          renderModalBody();
        };
        document.getElementById("aclPaSwapSel").onchange = () => {
          const sw = document.getElementById("aclPaSwapSel");
          const fi = document.getElementById("aclPaFeeInput");
          if (sw && fi) {
            if (sw.value) fi.value = "0";
            else if (fi.value === "0") fi.value = String(boughtPrice);
          }
          renderModalBody();
        };
        document.getElementById("aclPaFeeInput").oninput = () => {
          const fNum = Math.max(0, roundZed(Number(document.getElementById("aclPaFeeInput").value) || 0));
          const swVal = document.getElementById("aclPaSwapSel").value;
          const fullNoSwap = !swVal && toTm.squad.length >= MAX_SQUAD;
          const lPurse = fNum > (Number(toTm.budget) || 0);
          const prevBox = pane.querySelector(".acl-pa-preview");
          if (prevBox) {
            prevBox.innerHTML = '<div><b>' + fromTm.name + ':</b> ' + formatZed(fromTm.budget, true) + ' → <b class="green">' + formatZed(roundZed(fromTm.budget + fNum), true) + '</b> (Sq ' + (swVal ? fromTm.squad.length : Math.max(0, fromTm.squad.length - 1)) + '/' + MAX_SQUAD + ')</div>'
              + '<div><b>' + toTm.name + ':</b> ' + formatZed(toTm.budget, true) + ' → <b class="' + (lPurse ? "red" : "gold") + '">' + formatZed(roundZed(toTm.budget - fNum), true) + '</b> (Sq ' + (swVal ? toTm.squad.length : toTm.squad.length + 1) + '/' + MAX_SQUAD + ')</div>'
              + (fullNoSwap ? '<div class="red" style="font-weight:800;margin-top:4px;">⚠ ' + toTm.name + ' squad full (16/16)! Swap chunein ya dusri team.</div>' : '')
              + (lPurse ? '<div class="red" style="font-weight:800;margin-top:4px;">⚠ ' + toTm.name + ' ke paas itna purse nahi hai!</div>' : '');
          }
          const cBtn = document.getElementById("btnAclPaConfirmTransfer");
          if (cBtn) cBtn.disabled = fullNoSwap || lPurse;
        };
        pane.querySelectorAll(".acl-pa-qf").forEach((b) => {
          b.onclick = () => {
            document.getElementById("aclPaFeeInput").value = b.dataset.fee;
            document.getElementById("aclPaFeeInput").oninput();
          };
        });
        document.getElementById("btnAclPaCancel").onclick = () => modal.classList.remove("open");
        document.getElementById("btnAclPaConfirmTransfer").onclick = () => {
          const destId = document.getElementById("aclPaTargetTeam").value;
          const swId = document.getElementById("aclPaSwapSel").value || "";
          const feeVal = Number(document.getElementById("aclPaFeeInput").value) || 0;
          const out = transferSquadPlayer(acl, teamId, playerId, destId, feeVal, swId);
          if (out.ok) {
            modal.classList.remove("open");
            saveState(true);
            showToast(out.msg);
            if (typeof onDone === "function") onDone();
          } else {
            showToast(out.msg);
          }
        };
      } else {
        // REMOVE / DELETE PANE
        pane.innerHTML = '<div style="background:rgba(15,23,42,0.85);border:1px solid var(--border);border-radius:9px;padding:10px;margin-bottom:10px;">'
          + '<label style="display:flex;align-items:center;gap:8px;font-size:0.78rem;cursor:pointer;">'
          + '<input type="checkbox" id="aclPaRefundChk" checked style="width:16px;height:16px;accent-color:#10b981;" />'
          + '<span><b>Purse Refund karein</b> (' + fromTm.name + ' ko <b class="green">+' + formatZed(boughtPrice) + '</b> wapas milega)</span>'
          + '</label></div>'
          + '<div class="acl-pa-choice-box">'
          + '<div><b class="gold">↩ Release to Auction Pool</b><div class="muted" style="font-size:0.7rem;">Player <b>' + fromTm.name + '</b> squad se hat jayega aur wapas Auction Pool me aa jayega (dubara bid kar sakte hain).</div></div>'
          + '<button type="button" class="btn btn-gold btn-sm" id="btnAclPaRelease" style="width:100%;margin-top:7px;">↩ Release Player to Pool</button>'
          + '</div>'
          + '<div class="acl-pa-choice-box danger">'
          + '<div><b class="red">🗑 Permanent Delete from ACL</b><div class="muted" style="font-size:0.7rem;">Player squad aur live Auction Pool dono se delete hoga (baad me <b>Select Players</b> list se wapas la sakte hain; international stats safe rahenge).</div></div>'
          + '<button type="button" class="btn btn-danger btn-sm" id="btnAclPaDelete" style="width:100%;margin-top:7px;">🗑 Delete Player from ACL</button>'
          + '</div>'
          + '<div class="dialog-actions" style="margin-top:10px;">'
          + '<button type="button" class="btn" id="btnAclPaCancel">Cancel</button>'
          + '</div>';

        document.getElementById("btnAclPaCancel").onclick = () => modal.classList.remove("open");
        document.getElementById("btnAclPaRelease").onclick = () => {
          const doRef = document.getElementById("aclPaRefundChk").checked;
          const out = removeSquadPlayer(acl, teamId, playerId, "RELEASE", doRef);
          if (out.ok) {
            modal.classList.remove("open");
            saveState(true);
            showToast(out.msg);
            if (typeof onDone === "function") onDone();
          } else showToast(out.msg);
        };
        document.getElementById("btnAclPaDelete").onclick = () => {
          const doRef = document.getElementById("aclPaRefundChk").checked;
          const out = removeSquadPlayer(acl, teamId, playerId, "DELETE", doRef);
          if (out.ok) {
            modal.classList.remove("open");
            saveState(true);
            showToast(out.msg);
            if (typeof onDone === "function") onDone();
          } else showToast(out.msg);
        };
      }
    };

    const modePills = document.getElementById("aclPaModePills");
    if (modePills) {
      modePills.querySelectorAll(".pill").forEach((b) => {
        b.onclick = () => { activeMode = b.dataset.pam; renderModalBody(); };
      });
    }
    const closeX = document.getElementById("btnAclPaClose");
    if (closeX) closeX.onclick = () => modal.classList.remove("open");

    renderModalBody();
    modal.classList.add("open");
  }



  function makeSixTeamACL(teams, stadiums, seasonNum) {
    const sNum = Math.max(1, Number(seasonNum) || 1);
    const isSeason1 = sNum === 1;
    const srcMap = new Map();
    (teams || []).forEach((t) => {
      if (t && t.id) srcMap.set(t.id, t);
    });

    const cleanTeams = CANONICAL_ACL_TEAMS.map((base) => {
      const src = srcMap.get(base.id);
      return {
        id: base.id,
        name: normalizeTeamName(base.id, src ? src.name : base.name),
        region: (src && src.region) || base.region,
        city: (src && src.city) || base.city,
        homeVenueId: (src && src.homeVenueId) || base.homeVenueId || (stadiums && stadiums[0] ? stadiums[0].id : "ST_SAM_01"),
        budget: INITIAL_PURSE_CR,
        rating: (src && src.rating) || base.rating,
        rtmLeft: isSeason1 ? 0 : INITIAL_RTM_CARDS,
        prevSquadIds: (!isSeason1 && src && Array.isArray(src.prevSquadIds)) ? [...src.prevSquadIds] : [],
        captainId: null,
        viceCaptainId: null,
        staff: (src && src.staff) ? JSON.parse(JSON.stringify(src.staff)) : {},
        squad: []
      };
    });
    cleanTeams.forEach((tm, idx) => ensureTeamLeadershipAndStaff(tm, idx, sNum));

    const abrVenues = (stadiums || []).filter((s) => s.countryCode === "ABR");
    const fallbackV = abrVenues[0] ? abrVenues[0].id : "ST_SAM_01";

    const schedule = [];
    for (let i = 0; i < cleanTeams.length; i++) {
      for (let j = 0; j < cleanTeams.length; j++) {
        if (i === j) continue;
        const home = cleanTeams[i];
        const away = cleanTeams[j];
        schedule.push({
          id: "M" + (schedule.length + 1),
          leg: i < j ? "Home Leg" : "Away Leg",
          homeId: home.id, awayId: away.id,
          a: home.id, b: away.id,
          venueId: home.homeVenueId || fallbackV,
          played: false, result: "", winnerId: null
        });
      }
    }
    const mixed = [];
    const half = schedule.length / 2;
    for (let k = 0; k < half; k++) {
      mixed.push(schedule[k]);
      mixed.push(schedule[half + k]);
    }
    mixed.forEach((m, idx) => { m.id = "M" + (idx + 1); });

    const table = cleanTeams.map((t) => ({
      id: t.id, name: t.name, region: t.region, city: t.city,
      p: 0, w: 0, l: 0, pts: 0, rf: 0, ra: 0, of: 0, oa: 0, nrr: 0
    }));

    const fairPlay = {};
    cleanTeams.forEach((t) => { fairPlay[t.id] = { teamId: t.id, name: t.name, matches: 0, totalPts: 0 }; });

    return {
      version: ACL_VER,
      seasonNumber: sNum,
      currency: "ZED",
      userTeamId: "ACL1",
      teams: cleanTeams,
      table,
      schedule: mixed,
      playoffs: { q1: null, elim: null, q2: null, final: null },
      stage: "LEAGUE",
      auctionPool: [],
      auctionIdx: 0,
      activePoolOrder: 1,
      skippedPools: [],
      currentLotId: null,
      acceleratedRoundDone: false,
      currentBid: 5,
      highestBidderId: null,
      pendingRtmOffer: null,
      bidLog: [],
      transfersLog: [],
      hammerStage: 0,
      userPassedLot: false,
      auctionDone: false,
      lastSoldEvent: null,
      uiAuctionPanel: "SHORTLIST", // "SHORTLIST" | "SQUADS" | "PICKER" | "PURSE" | "TOOLS"
      shortlistMode: false,
      uiSquadViewTeam: "ACL1",
      uiPoolFilter: "ALL",
      uiCountryFilter: "ALL",
      records: {
        champions: [],
        topScorers: {},
        topWicketTakers: {},
        playerStats: {},
        fairPlay,
        highestTeamScore: "0/0"
      }
    };
  }

  function classifyAuctionPool(p) {
    const r = (p.role || "").toLowerCase();
    const bs = (p.bowlingStyle || "").toLowerCase();
    const isAbr = p.countryCode === "ABR";
    if (isAbr && (p._fromAcademy || (!p.inXI && Math.max(p.batSkill || 0, p.bowlSkill || 0) < 85))) {
      return { order: 6, label: "Pool 6: Abristan Uncapped & Academy" };
    }
    if (r.includes("keep") || r.includes("wk")) return { order: 2, label: "Pool 2: Wicket-Keeper" };
    if (r.includes("all")) return { order: 3, label: "Pool 3: All-Rounder" };
    if (r.includes("spin") || bs.includes("spin") || bs.includes("break") || bs.includes("orthodox")) return { order: 4, label: "Pool 4: Spin Bowlers" };
    if (r.includes("fast") || r.includes("bowl") || bs.includes("fast") || bs.includes("medium")) return { order: 5, label: "Pool 5: Fast Bowlers" };
    return { order: 1, label: "Pool 1: Batting" };
  }

  function countOverseas(team) {
    return (team && Array.isArray(team.squad))
      ? team.squad.filter((p) => p.countryCode && p.countryCode !== "ABR").length
      : 0;
  }

  function getTop12OverseasCodes(playersByCountry, countries) {
    const cList = (Array.isArray(countries) && countries.length)
      ? countries
      : (Array.isArray(HQ.DEFAULT_COUNTRIES) ? HQ.DEFAULT_COUNTRIES : []);

    const ranked = cList
      .filter((c) => c && c.code && c.code !== "ABR" && playersByCountry && Array.isArray(playersByCountry[c.code]))
      .sort((a, b) => {
        const ra = a.ratings || {};
        const rb = b.ratings || {};
        return (rb.T20I || 0) - (ra.T20I || 0) || (rb.ODI || 0) - (ra.ODI || 0) || (rb.TEST || 0) - (ra.TEST || 0);
      })
      .map((c) => c.code);

    const out = ranked.slice(0, 12);
    if (out.length < 12 && playersByCountry) {
      Object.keys(playersByCountry).forEach((cc) => {
        if (cc !== "ABR" && out.length < 12 && !out.includes(cc)) out.push(cc);
      });
    }
    return out;
  }

  // Exact ACL Pool: Top 12 Countries x 20 Players (240 Overseas) + 23 ABRISTAN National + 10 ABRISTAN Under-Training Regional = 273 Players!
  function buildPool(playersByCountry, excludeIds, academyPool, countries) {
    const skip = new Set(excludeIds || []);
    const seen = new Set();
    const buckets = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };

    const addCandidate = (p, isAcademy) => {
      if (!p || !p.id || skip.has(p.id) || seen.has(p.id)) return;
      seen.add(p.id);
      const copy = isAcademy ? { ...p, _fromAcademy: true, countryCode: "ABR" } : p;
      const star = Math.max(copy.batSkill || 65, copy.bowlSkill || 40);
      const tierInfo = getPlayerTierAndBase(star, isAcademy);
      const cat = classifyAuctionPool(copy);
      buckets[cat.order].push({
        id: copy.id,
        name: copy.fullName || copy.name,
        countryCode: copy.countryCode || "ABR",
        role: copy.role || "Batsman",
        battingHand: copy.battingHand || "RHB",
        bowlingStyle: copy.bowlingStyle || "None (Non-Bowler)",
        batSkill: copy.batSkill || 65,
        bowlSkill: copy.bowlSkill || 35,
        age: copy.age || 24,
        isUncappedAcademy: !!isAcademy,
        poolOrder: cat.order,
        poolLabel: cat.label,
        perfTier: tierInfo.tier,
        perfLabel: tierInfo.tierLabel,
        basePrice: tierInfo.basePrice,
        soldTo: null,
        soldPrice: 0
      });
    };

    // 1. Top 12 Nations x 20 Players = 240 Overseas Players
    const top12Codes = getTop12OverseasCodes(playersByCountry, countries);
    top12Codes.forEach((cc) => {
      const list = (playersByCountry && playersByCountry[cc]) || [];
      list.slice(0, 20).forEach((p) => addCandidate(p, false));
    });

    // 2. 23 ABRISTAN National Players
    const abrList = (playersByCountry && playersByCountry["ABR"]) || [];
    abrList.slice(0, 23).forEach((p) => addCandidate(p, false));

    // 3. 10 ABRISTAN Under-Training Regional / Academy Players
    const regionalPool = (academyPool || []).filter((p) => !p.promotedToNational).slice(0, 10);
    regionalPool.forEach((p) => addCandidate(p, true));

    const orderedPool = [];
    [1, 2, 3, 4, 5, 6].forEach((k) => {
      const sorted = buckets[k].sort((a, b) => {
        const sa = Math.max(a.batSkill || 0, a.bowlSkill || 0) + (Math.random() * 4);
        const sb = Math.max(b.batSkill || 0, b.bowlSkill || 0) + (Math.random() * 4);
        return sb - sa;
      });
      orderedPool.push(...sorted);
    });
    return orderedPool;
  }

  // ==================== FLEXIBLE POOL & LOT NAVIGATION (SKIP / RESUME / PICK ANY PLAYER!) ====================
  function getAvailablePools(acl) {
    const orders = [1, 2, 3, 4, 5, 6];
    if ((acl.auctionPool || []).some((p) => (p.poolOrder || 1) === 7)) orders.push(7);
    return orders;
  }

  function getCurrentLot(acl) {
    if (!acl || !Array.isArray(acl.auctionPool) || !acl.auctionPool.length) return null;
    if (acl.currentLotId) {
      const exact = acl.auctionPool.find((p) => p.id === acl.currentLotId && !p.soldTo);
      if (exact) return exact;
    }
    // Otherwise pick first pending player in activePoolOrder
    const pref = acl.activePoolOrder || 1;
    let found = acl.auctionPool.find((p) => (p.poolOrder || 1) === pref && !p.soldTo);
    if (!found) {
      // Fallback: pick first pending player in any pool
      found = acl.auctionPool.find((p) => !p.soldTo) || null;
    }
    if (found) {
      acl.currentLotId = found.id;
      acl.activePoolOrder = found.poolOrder || 1;
      acl.auctionIdx = acl.auctionPool.indexOf(found);
    } else {
      acl.currentLotId = null;
      acl.auctionDone = true;
    }
    return found;
  }

  function resetLot(acl, explicitLot) {
    const nextP = explicitLot || getCurrentLot(acl);
    if (nextP) {
      acl.currentLotId = nextP.id;
      acl.activePoolOrder = nextP.poolOrder || 1;
      acl.auctionIdx = acl.auctionPool.indexOf(nextP);
      acl.currentBid = roundZed(nextP.basePrice);
      acl.auctionDone = false;
    } else {
      acl.currentLotId = null;
      acl.currentBid = 0.5;
      acl.auctionDone = true;
    }
    acl.highestBidderId = null;
    acl.hammerStage = 0;
    acl.userPassedLot = false;
    acl.pendingRtmOffer = null;
    if (acl.bidLog && acl.bidLog.length > 24) acl.bidLog.length = 24;
  }

  function switchToPool(acl, targetOrder) {
    const ord = Number(targetOrder) || 1;
    const cand = (acl.auctionPool || []).find((p) => (p.poolOrder || 1) === ord && !p.soldTo);
    if (!cand) return null;
    if (Array.isArray(acl.skippedPools)) {
      acl.skippedPools = acl.skippedPools.filter((x) => x !== ord);
    }
    acl.activePoolOrder = ord;
    resetLot(acl, cand);
    const meta = POOL_META.find((m) => m.order === ord);
    acl.bidLog.unshift("Switched to " + (meta ? meta.label : ("Pool " + ord)) + " — " + cand.name + " up next!");
    return cand;
  }

  function skipCurrentPool(acl) {
    const curOrd = acl.activePoolOrder || 1;
    if (!Array.isArray(acl.skippedPools)) acl.skippedPools = [];
    const hasPendingInCur = (acl.auctionPool || []).some((p) => (p.poolOrder || 1) === curOrd && !p.soldTo);
    if (hasPendingInCur && !acl.skippedPools.includes(curOrd)) {
      acl.skippedPools.push(curOrd);
    }
    const allOrders = getAvailablePools(acl);
    const idx = allOrders.indexOf(curOrd);
    for (let step = 1; step < allOrders.length; step++) {
      const nextOrd = allOrders[(idx + step) % allOrders.length];
      const cand = (acl.auctionPool || []).find((p) => (p.poolOrder || 1) === nextOrd && !p.soldTo);
      if (cand) {
        acl.activePoolOrder = nextOrd;
        acl.skippedPools = acl.skippedPools.filter((x) => x !== nextOrd);
        resetLot(acl, cand);
        const meta = POOL_META.find((m) => m.order === nextOrd);
        acl.bidLog.unshift("Skipped Pool " + curOrd + " (continue later) → Switched to " + (meta ? meta.label : ("Pool " + nextOrd)) + "!");
        return { skippedPool: curOrd, nextPool: nextOrd, player: cand };
      }
    }
    return null;
  }

  function skipSinglePlayerForLater(acl) {
    const cur = getCurrentLot(acl);
    if (!cur) return null;
    const idx = acl.auctionPool.indexOf(cur);
    if (idx === -1) return null;
    // Move this player to the end of the array so they stay pending in their pool for later!
    acl.auctionPool.splice(idx, 1);
    acl.auctionPool.push(cur);
    acl.currentLotId = null;
    const nextP = getCurrentLot(acl);
    resetLot(acl, nextP);
    acl.bidLog.unshift("Deferred " + cur.name + " for later → Next up: " + (nextP ? nextP.name : "Done"));
    return nextP;
  }

  function pickPlayerForAuction(acl, playerId) {
    const p = (acl.auctionPool || []).find((x) => x.id === playerId);
    if (!p) return { ok: false, msg: "Player pool mein nahi mila." };
    if (p.soldTo && p.soldTo !== "UNSOLD") {
      return { ok: false, msg: p.name + " pehle hi bik chuka hai!" };
    }
    if (p.soldTo === "UNSOLD") {
      p.soldTo = null;
      p.soldPrice = 0;
    }
    acl.activePoolOrder = p.poolOrder || 1;
    if (Array.isArray(acl.skippedPools)) {
      acl.skippedPools = acl.skippedPools.filter((x) => x !== acl.activePoolOrder);
    }
    resetLot(acl, p);
    acl.bidLog.unshift("🎯 CUSTOM PICK: " + p.name + " [" + p.countryCode + "] called to the Auction Stage!");
    return { ok: true, player: p };
  }

  function ensureSixTeamACL(state) {
    if (!state.acl || !Array.isArray(state.acl.teams) || state.acl.teams.length !== 6) {
      const oldRecords = (state.acl && state.acl.records) ? state.acl.records : null;
      state.acl = makeSixTeamACL(HQ.DEFAULT_ACL_TEAMS, state.stadiums, 1);
      state.acl.auctionPool = buildPool(state.playersByCountry, [], state.academyPool, state.countries);
      resetLot(state.acl);
      if (oldRecords) state.acl.records = { ...state.acl.records, ...oldRecords };
    } else if (state.acl.version !== ACL_VER) {
      const prevVer = state.acl.version || "";
      const wasOldCurrency = state.acl.currency !== "ZED";
      const was500Zed = !wasOldCurrency && prevVer === "1.01.28";
      state.acl.version = ACL_VER;
      state.acl.currency = "ZED";
      if (typeof state.acl.seasonNumber !== "number" || state.acl.seasonNumber < 1) {
        const champs = (state.acl.records && Array.isArray(state.acl.records.champions)) ? state.acl.records.champions.length : 0;
        state.acl.seasonNumber = Math.max(1, champs + 1);
      }
      const isS1 = state.acl.seasonNumber === 1;
      state.acl.teams.forEach((t) => {
        t.name = normalizeTeamName(t.id, t.name);
        if (isS1) {
          t.rtmLeft = 0;
        } else if (typeof t.rtmLeft !== "number") {
          t.rtmLeft = INITIAL_RTM_CARDS;
        }
        if (!Array.isArray(t.prevSquadIds)) t.prevSquadIds = [];
        const hadPaidBuys = (t.squad || []).some((p) => (p.price || 0) > 0);
        if (!hadPaidBuys) {
          t.budget = INITIAL_PURSE_CR;
        } else if (was500Zed) {
          t.budget = Math.min(INITIAL_PURSE_CR, roundZed((Number(t.budget) || 0) * 2));
          (t.squad || []).forEach((p) => { if ((p.price || 0) > 0) p.price = roundZed(p.price * 2); });
        } else if (wasOldCurrency) {
          t.budget = Math.min(INITIAL_PURSE_CR, roundZed((Number(t.budget) || 0) * 10));
          (t.squad || []).forEach((p) => { if ((p.price || 0) > 0) p.price = roundZed(p.price * 10); });
        }
      });
      state.acl.teams = orderTeamsCanonical(state.acl.teams);
      if (Array.isArray(state.acl.table)) {
        state.acl.table.forEach((r) => { r.name = normalizeTeamName(r.id, r.name); });
      }
      if (isS1) state.acl.pendingRtmOffer = null;
      const assigned = state.acl.teams.flatMap((t) => (t.squad || []).map((p) => p.id));
      const noAuctionSalesYet = !state.acl.teams.some((t) => (t.squad || []).length > 0);
      if (!Array.isArray(state.acl.auctionPool) || state.acl.auctionPool.length < 200 || (prevVer !== ACL_VER && noAuctionSalesYet)) {
        state.acl.auctionPool = buildPool(state.playersByCountry, assigned, state.academyPool, state.countries);
        state.acl.activePoolOrder = 1;
        state.acl.currentLotId = null;
        resetLot(state.acl);
      } else if (wasOldCurrency || was500Zed) {
        state.acl.auctionPool.forEach((p) => {
          if (!p.soldTo) {
            const star = Math.max(p.batSkill || 65, p.bowlSkill || 40);
            const ti = getPlayerTierAndBase(star, p.poolOrder === 6);
            p.perfTier = ti.tier;
            p.perfLabel = ti.tierLabel;
            p.basePrice = ti.basePrice;
          }
        });
        resetLot(state.acl);
      }
    }
    if (!state.acl.seasonNumber) state.acl.seasonNumber = 1;
    if (!Array.isArray(state.acl.skippedPools)) state.acl.skippedPools = [];
    if (!state.acl.activePoolOrder) state.acl.activePoolOrder = 1;
    if (!state.acl.bidLog) state.acl.bidLog = [];
    if (!Array.isArray(state.acl.transfersLog)) state.acl.transfersLog = [];
    if (!state.acl.playoffs) state.acl.playoffs = { q1: null, elim: null, q2: null, final: null };
    if (state.acl.playoffs.q1 === undefined) state.acl.playoffs.q1 = null;
    if (state.acl.playoffs.elim === undefined) state.acl.playoffs.elim = null;
    if (state.acl.playoffs.q2 === undefined) state.acl.playoffs.q2 = null;
    if (state.acl.playoffs.final === undefined) state.acl.playoffs.final = null;
    if (!state.acl.records) state.acl.records = { champions: [], topScorers: {}, topWicketTakers: {}, playerStats: {}, fairPlay: {}, highestTeamScore: "0/0" };
    if (!state.acl.records.playerStats) state.acl.records.playerStats = {};
    if (!state.acl.records.fairPlay) {
      state.acl.records.fairPlay = {};
      state.acl.teams.forEach((t) => { state.acl.records.fairPlay[t.id] = { teamId: t.id, name: t.name, matches: 0, totalPts: 0 }; });
    }
    if (!state.acl.uiAuctionPanel) state.acl.uiAuctionPanel = "SQUADS";
    if (!state.acl.uiSquadViewTeam) state.acl.uiSquadViewTeam = state.acl.userTeamId || "ACL1";
    if (!state.acl.uiPoolFilter) state.acl.uiPoolFilter = "ALL";
    if (!state.acl.uiCountryFilter) state.acl.uiCountryFilter = "ALL";
    if (!state.acl.uiStaffViewTeam) state.acl.uiStaffViewTeam = state.acl.userTeamId || "ACL1";
    (state.acl.teams || []).forEach((tm, idx) => ensureTeamLeadershipAndStaff(tm, idx, state.acl.seasonNumber || 1));
    getCurrentLot(state.acl);
  }

  function bidStep(curBid) {
    const b = Number(curBid) || 0;
    if (b < 1) return 0.25;
    if (b < 5) return 0.5;
    if (b < 20) return 1;
    if (b < 50) return 2;
    return 5;
  }

  function maxSafeBidForTeam(team) {
    const slotsLeft = Math.max(1, MAX_SQUAD - (team.squad ? team.squad.length : 0));
    const reserveNeeded = Math.max(0, (slotsLeft - 1) * 0.5);
    return Math.max(0, roundZed((Number(team.budget) || 0) - reserveNeeded));
  }

  function aiMaxValuation(team, player) {
    if (team.squad.length >= MAX_SQUAD) return 0;
    const slotsLeft = Math.max(1, MAX_SQUAD - team.squad.length);
    const maxSpend = maxSafeBidForTeam(team);
    if (maxSpend < player.basePrice) return 0;

    const star = Math.max(player.batSkill || 65, player.bowlSkill || 35);
    const roleLower = (player.role || "").toLowerCase();
    const sameRoleCount = team.squad.filter((p) => (p.role || "").toLowerCase().includes(roleLower.slice(0, 4))).length;
    const needBonus = sameRoleCount === 0 ? 6 : sameRoleCount <= 3 ? 2.5 : -4;

    let ideal;
    if (star >= 92) ideal = 44 + Math.floor(Math.random() * 27);
    else if (star >= 88) ideal = 26 + Math.floor(Math.random() * 21);
    else if (star >= 84) ideal = 12 + Math.floor(Math.random() * 15);
    else if (star >= 80) ideal = 5 + Math.floor(Math.random() * 10);
    else if (star >= 75) ideal = 1.5 + (Math.floor(Math.random() * 9) * 0.5);
    else ideal = 0.5 + (Math.floor(Math.random() * 6) * 0.5);

    const paceCap = Math.max(player.basePrice, roundZed((team.budget / slotsLeft) * 1.9));
    const hardCap = 100;
    return Math.min(maxSpend, hardCap, paceCap, Math.max(player.basePrice, roundZed(ideal + needBonus)));
  }

  function completeSaleToTeam(acl, p, winTeam, finalPrice, viaRtm, silentCheer) {
    p.soldTo = winTeam.id;
    p.soldPrice = finalPrice;
    winTeam.budget = Math.max(0, roundZed(winTeam.budget - finalPrice));
    winTeam.squad.push({
      id: p.id, name: p.name, countryCode: p.countryCode, role: p.role,
      battingHand: p.battingHand, bowlingStyle: p.bowlingStyle,
      batSkill: p.batSkill, bowlSkill: p.bowlSkill, age: p.age || 24,
      price: finalPrice, manualAbr: false, viaRtm: !!viaRtm
    });
    const rtmTag = viaRtm ? " [RTM STEAL!]" : "";
    acl.bidLog.unshift("SOLD!" + rtmTag + " 👏 " + p.name + " [" + p.countryCode + "] -> " + winTeam.name + " (" + formatZed(finalPrice) + ")");
    acl.lastSoldEvent = {
      player: p.name,
      countryCode: p.countryCode,
      role: p.role,
      teamId: winTeam.id,
      teamName: winTeam.name,
      price: finalPrice,
      viaRtm: !!viaRtm,
      isMega: finalPrice >= 35 || !!viaRtm,
      ts: Date.now()
    };
    if (!silentCheer) {
      playSoldCheers(finalPrice >= 35 || !!viaRtm);
      triggerVisualCheerBurst();
    }
    acl.pendingRtmOffer = null;
    acl.currentLotId = null;
    resetLot(acl);
    return { status: "SOLD", team: winTeam.name, player: p.name, price: finalPrice, viaRtm: !!viaRtm };
  }

  function finalizeCurrentLot(acl, silentCheer, allowRtmPrompt) {
    const p = getCurrentLot(acl);
    if (!p) return null;
    if (acl.highestBidderId) {
      const winTeam = acl.teams.find((t) => t.id === acl.highestBidderId);
      if (winTeam && winTeam.squad.length < MAX_SQUAD) {
        const finalPrice = roundZed(acl.currentBid);
        const userTeam = acl.teams.find((t) => t.id === acl.userTeamId);
        // STRICT SEASON 1 RULE: RTM only active in Season 2+!
        const rtmAllowedThisSeason = (acl.seasonNumber || 1) >= 2;
        if (rtmAllowedThisSeason && allowRtmPrompt && !silentCheer && userTeam && winTeam.id !== userTeam.id && (userTeam.rtmLeft || 0) > 0 && userTeam.squad.length < MAX_SQUAD && maxSafeBidForTeam(userTeam) >= finalPrice) {
          acl.pendingRtmOffer = {
            playerId: p.id,
            playerName: p.name,
            countryCode: p.countryCode,
            role: p.role,
            aiTeamId: winTeam.id,
            aiTeamName: winTeam.name,
            price: finalPrice
          };
          acl.bidLog.unshift("RTM OPTION! " + winTeam.name + " winning " + p.name + " at " + formatZed(finalPrice) + " — Use RTM Card?");
          return { status: "RTM_PROMPT", player: p.name, team: winTeam.name, price: finalPrice };
        }
        return completeSaleToTeam(acl, p, winTeam, finalPrice, false, silentCheer);
      }
    }
    p.soldTo = "UNSOLD";
    acl.pendingRtmOffer = null;
    acl.bidLog.unshift("UNSOLD: " + p.name + " [" + p.countryCode + "] (Pick anytime or Accel Round)");
    acl.currentLotId = null;
    resetLot(acl);
    return { status: "UNSOLD", player: p.name };
  }

  function resolveRtmDecision(acl, useRtm) {
    const offer = acl.pendingRtmOffer;
    const p = getCurrentLot(acl);
    if (!offer || !p) { acl.pendingRtmOffer = null; return null; }
    const userTeam = acl.teams.find((t) => t.id === acl.userTeamId);
    const aiTeam = acl.teams.find((t) => t.id === offer.aiTeamId);
    if (useRtm && (acl.seasonNumber || 1) >= 2 && userTeam && (userTeam.rtmLeft || 0) > 0 && userTeam.squad.length < MAX_SQUAD && maxSafeBidForTeam(userTeam) >= offer.price) {
      userTeam.rtmLeft = Math.max(0, (userTeam.rtmLeft || 0) - 1);
      return completeSaleToTeam(acl, p, userTeam, offer.price, true, false);
    }
    if (aiTeam) return completeSaleToTeam(acl, p, aiTeam, offer.price, false, false);
    acl.pendingRtmOffer = null;
    return null;
  }

  function startAcceleratedUnsoldRound(acl) {
    const unsold = (acl.auctionPool || []).filter((p) => p.soldTo === "UNSOLD");
    if (!unsold.length) return 0;
    unsold.forEach((p) => {
      p.soldTo = null;
      p.soldPrice = 0;
      p.poolOrder = 7;
      p.poolLabel = "Accelerated Unsold Round";
      p.basePrice = Math.min(p.basePrice || 0.5, 0.5);
      p.isAccelerated = true;
    });
    acl.activePoolOrder = 7;
    acl.currentLotId = unsold[0].id;
    acl.acceleratedRoundDone = true;
    acl.auctionDone = false;
    acl.bidLog.unshift("⚡ ACCELERATED ROUND: " + unsold.length + " Unsold players back @ 50L ZED!");
    resetLot(acl, unsold[0]);
    return unsold.length;
  }

  function runAICounterBids(acl, allowUserTeamAuto) {
    const p = getCurrentLot(acl);
    if (!p) return false;
    const nextBid = roundZed(acl.highestBidderId ? (acl.currentBid + bidStep(acl.currentBid)) : p.basePrice);
    const rivals = acl.teams.filter((t) => {
      if (t.id === acl.highestBidderId) return false;
      if (!allowUserTeamAuto && t.id === acl.userTeamId) return false;
      if (t.budget < nextBid || t.squad.length >= MAX_SQUAD) return false;
      return aiMaxValuation(t, p) >= nextBid;
    });
    if (rivals.length > 0) {
      const chosen = rivals[Math.floor(Math.random() * rivals.length)];
      acl.currentBid = nextBid;
      acl.highestBidderId = chosen.id;
      acl.hammerStage = 0;
      acl.bidLog.unshift(chosen.name + " bids " + formatZed(nextBid) + "!");
      if (acl.bidLog.length > 24) acl.bidLog.length = 24;
      return true;
    }
    return false;
  }

  function syncTeamRename(acl, teamId, newName) {
    const clean = String(newName || "").trim();
    if (!clean) return false;
    const t = acl.teams.find((x) => x.id === teamId);
    if (t) t.name = clean;
    const row = acl.table.find((x) => x.id === teamId);
    if (row) row.name = clean;
    if (acl.records && acl.records.fairPlay && acl.records.fairPlay[teamId]) {
      acl.records.fairPlay[teamId].name = clean;
    }
    return true;
  }

  function buildACLFullSquad(tm, state) {
    const base = (tm.squad || []).map((p) => ({
      id: p.id, fullName: p.name, countryCode: p.countryCode || "ABR", role: p.role,
      battingHand: p.battingHand || "RHB",
      bowlingStyle: p.bowlingStyle || "None (Non-Bowler)",
      batSkill: p.batSkill || 72, bowlSkill: p.bowlSkill || 45, age: p.age || 24,
      isCaptain: tm.captainId === p.id, isVC: tm.viceCaptainId === p.id, career: {}
    }));
    let i = base.length + 1;
    while (base.length < 16) {
      const isBowl = i > 7;
      base.push({
        id: tm.id + "_R" + i, fullName: tm.name.split(" ")[0] + " Star " + i,
        countryCode: "ABR",
        role: isBowl ? "Fast Bowler" : (i === 5 ? "Wicketkeeper" : "Batsman"),
        battingHand: "RHB",
        bowlingStyle: isBowl ? "Right Arm Fast Medium" : "None (Non-Bowler)",
        batSkill: isBowl ? 48 : Math.max(66, (tm.rating || 80) - 4),
        bowlSkill: isBowl ? Math.max(68, (tm.rating || 80) - 3) : 25,
        age: 21, career: {}
      });
      i++;
    }

    // Build a BALANCED Playing XI (at least 5-6 Genuine Bowlers/All-Rounders + 1 WK + 4-5 Batters)
    // so AI/opponent team NEVER ends up with 10 batsmen & 1 bowler in a 25-player squad!
    const isWK = (p) => (p.role || "").toLowerCase().includes("keep") || (p.role || "").toLowerCase().includes("wk");
    const isAll = (p) => (p.role || "").toLowerCase().includes("all");
    const isGenBwl = (p) => !!(p.bowlingStyle && p.bowlingStyle !== "None (Non-Bowler)");
    const isSpecBwl = (p) => isGenBwl(p) && !isAll(p) && ((p.role || "").toLowerCase().includes("bowl") || (p.role || "").toLowerCase().includes("fast") || (p.role || "").toLowerCase().includes("spin"));
    const isBat = (p) => !isWK(p) && !isAll(p) && !isSpecBwl(p);

    const xi = [];
    const pick = (arr, limit) => {
      for (let k = 0; k < arr.length && limit > 0 && xi.length < 11; k++) {
        if (!xi.includes(arr[k])) { xi.push(arr[k]); limit--; }
      }
    };

    const wks = base.filter(isWK).sort((a, b) => (b.batSkill || 0) - (a.batSkill || 0));
    const alls = base.filter(isAll).sort((a, b) => ((b.batSkill || 0) + (b.bowlSkill || 0)) - ((a.batSkill || 0) + (a.bowlSkill || 0)));
    const specBwls = base.filter(isSpecBwl).sort((a, b) => (b.bowlSkill || 0) - (a.bowlSkill || 0));
    const allBwls = base.filter(isGenBwl).sort((a, b) => (b.bowlSkill || 0) - (a.bowlSkill || 0));
    const bats = base.filter(isBat).sort((a, b) => (b.batSkill || 0) - (a.batSkill || 0));

    // Guarantee Captain is in XI if set
    if (tm.captainId) {
      const capP = base.find((p) => p.id === tm.captainId);
      if (capP) xi.push(capP);
    }
    pick(wks, 1);
    pick(specBwls, 4);
    pick(alls, 2);
    // Ensure at least 5 genuine bowlers in XI before filling batters!
    const needBwls = Math.max(0, 5 - xi.filter(isGenBwl).length);
    if (needBwls > 0) pick(allBwls, needBwls);
    pick(bats, 11 - xi.length);
    // Fill any leftover spots with best remaining players
    const restByOvr = base.filter((p) => !xi.includes(p)).sort((a, b) => Math.max(b.batSkill || 0, b.bowlSkill || 0) - Math.max(a.batSkill || 0, a.bowlSkill || 0));
    pick(restByOvr, 11 - xi.length);

    const sortedXI = HQ.MatchEngine.sortBattingOrder(xi);
    const bench = base.filter((p) => !sortedXI.includes(p)).sort((a, b) => Math.max(b.batSkill || 0, b.bowlSkill || 0) - Math.max(a.batSkill || 0, a.bowlSkill || 0));
    return [...sortedXI, ...bench];
  }

  function buildACLMatchSquad(tm, state) {
    return buildACLFullSquad(tm, state).slice(0, 11);
  }

  function getSeasonCapHolders(acl) {
    if (!acl || !acl.records) return { orange: null, purple: null, mvp: null };
    const ps = Object.values(acl.records.playerStats || {});
    const orange = [...ps].filter((x) => x.runs > 0).sort((a, b) => b.runs - a.runs || a.balls - b.balls)[0] || null;
    const purple = [...ps].filter((x) => x.wickets > 0).sort((a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded)[0] || null;
    const mvp = [...ps].filter((x) => x.mvpPts > 0).sort((a, b) => b.mvpPts - a.mvpPts)[0] || null;
    return { orange, purple, mvp };
  }

  function recordACLMatchResult(acl, matchObj, res, isPlayoff, roundKey, appState) {
    matchObj.played = true;
    matchObj.result = res.summary;
    matchObj.winnerId = res.winner ? res.winner.code : matchObj.a;

    if (!acl.records.playerStats) acl.records.playerStats = {};
    if (!acl.records.fairPlay) acl.records.fairPlay = {};
    const teamNameOf = (tid) => (acl.teams.find((x) => x.id === tid)?.name || tid);
    const findSquadMeta = (tid, pname) => {
      const tm = acl.teams.find((x) => x.id === tid);
      if (!tm) return null;
      return (tm.squad || []).find((x) => x.name === pname) || null;
    };

    [matchObj.a, matchObj.b].forEach((tid) => {
      if (!acl.records.fairPlay[tid]) acl.records.fairPlay[tid] = { teamId: tid, name: teamNameOf(tid), matches: 0, totalPts: 0 };
      const fp = acl.records.fairPlay[tid];
      fp.name = teamNameOf(tid);
      fp.matches += 1;
      fp.totalPts = Number((fp.totalPts + (8.8 + Math.random() * 1.2)).toFixed(1));
    });

    if (!isPlayoff) {
      const rowA = acl.table.find((x) => x.id === matchObj.a);
      const rowB = acl.table.find((x) => x.id === matchObj.b);
      const iA = res.innings.find((i) => i.teamCode === matchObj.a) || res.innings[0];
      const iB = res.innings.find((i) => i.teamCode === matchObj.b) || res.innings[1];
      if (rowA && rowB && iA && iB) {
        rowA.p++; rowB.p++;
        rowA.rf += iA.runs; rowA.of += Math.max(1, iA.balls / 6); rowA.ra += iB.runs; rowA.oa += Math.max(1, iB.balls / 6);
        rowB.rf += iB.runs; rowB.of += Math.max(1, iB.balls / 6); rowB.ra += iA.runs; rowB.oa += Math.max(1, iA.balls / 6);
        if (matchObj.winnerId === matchObj.a) { rowA.w++; rowA.pts += 2; rowB.l++; }
        else { rowB.w++; rowB.pts += 2; rowA.l++; }
        rowA.nrr = Number(((rowA.rf / rowA.of) - (rowA.ra / rowA.oa)).toFixed(2));
        rowB.nrr = Number(((rowB.rf / rowB.of) - (rowB.ra / rowB.oa)).toFixed(2));
      }
    }

    const getPS = (pname, tid) => {
      if (!acl.records.playerStats[pname]) {
        const meta = findSquadMeta(tid, pname);
        acl.records.playerStats[pname] = {
          name: pname, teamId: tid, teamName: teamNameOf(tid),
          countryCode: (meta && meta.countryCode) || "ABR", age: (meta && meta.age) || 23,
          runs: 0, balls: 0, fours: 0, sixes: 0,
          wickets: 0, bowlBalls: 0, runsConceded: 0,
          catches: 0, stumpings: 0, runOuts: 0, mvpPts: 0
        };
      }
      return acl.records.playerStats[pname];
    };

    res.innings.forEach((inn) => {
      const prevH = parseInt((acl.records.highestTeamScore || "0/0").split("/")[0], 10) || 0;
      if (inn.runs > prevH) acl.records.highestTeamScore = inn.runs + "/" + inn.wickets + " (" + inn.team + ")";
      (inn.batters || []).forEach((b) => {
        if (b.balls > 0 || b.runs > 0) {
          if (b.runs > 0) acl.records.topScorers[b.name] = (acl.records.topScorers[b.name] || 0) + b.runs;
          const ps = getPS(b.name, inn.teamCode);
          ps.runs += (b.runs || 0); ps.balls += (b.balls || 0); ps.fours += (b.fours || 0); ps.sixes += (b.sixes || 0);
          ps.mvpPts += (b.runs || 0) + (b.fours || 0) * 2 + (b.sixes || 0) * 4;
        }
      });
      (inn.bowlers || []).forEach((bw) => {
        if (bw.balls > 0 || bw.wickets > 0) {
          if (bw.wickets > 0) acl.records.topWicketTakers[bw.name] = (acl.records.topWicketTakers[bw.name] || 0) + bw.wickets;
          const ps = getPS(bw.name, inn.bowlTeamCode);
          ps.wickets += (bw.wickets || 0); ps.bowlBalls += (bw.balls || 0); ps.runsConceded += (bw.runs || 0);
          ps.mvpPts += (bw.wickets || 0) * 25;
        }
      });
      (inn.fieldersRoster || []).forEach((fr) => {
        const totF = (fr.catches || 0) + (fr.wkCatches || 0) + (fr.stumpings || 0) + (fr.runOuts || 0);
        if (totF > 0) {
          const ps = getPS(fr.name, inn.bowlTeamCode);
          ps.catches += (fr.catches || 0) + (fr.wkCatches || 0);
          ps.stumpings += (fr.stumpings || 0);
          ps.runOuts += (fr.runOuts || 0);
          ps.mvpPts += ((fr.catches || 0) + (fr.wkCatches || 0) + (fr.runOuts || 0)) * 8 + (fr.stumpings || 0) * 10;
        }
      });
      if (appState && Array.isArray(inn.streakEvents) && inn.streakEvents.length) {
        if (!Array.isArray(appState.streakLog)) appState.streakLog = [];
        const dt = new Date().toLocaleDateString();
        const venueTxt = res.stadium ? (res.stadium.name + ", " + res.stadium.city) : "ACL Venue";
        inn.streakEvents.forEach((ev) => {
          const eid = "ACL_" + matchObj.id + "_" + ev.kind + "_" + ev.tier + "_" + ev.playerName + "_" + ev.overs;
          if (!appState.streakLog.some((x) => x.id === eid)) {
            appState.streakLog.unshift({
              id: eid, date: dt, format: "T25",
              match: res.teamA.name + " vs " + res.teamB.name + " (ACL)",
              venue: venueTxt, playerName: ev.playerName, countryCode: "ABR",
              tier: ev.tier, kind: ev.kind, title: ev.title, detail: ev.detail, overs: ev.overs
            });
          }
        });
        if (appState.streakLog.length > 200) appState.streakLog.length = 200;
      }
    });

    if (!isPlayoff && acl.schedule.every((x) => x.played) && acl.stage === "LEAGUE") {
      const top4 = [...acl.table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
      acl.playoffs.q1 = { id: "Q1", a: top4[0].id, b: top4[1].id, venueId: acl.teams[0].homeVenueId, played: false, result: "", winnerId: null };
      acl.playoffs.elim = { id: "ELIM", a: top4[2].id, b: top4[3].id, venueId: acl.teams[1].homeVenueId, played: false, result: "", winnerId: null };
      acl.stage = "PLAYOFFS";
    } else if (isPlayoff && (roundKey === "q1" || roundKey === "elim") && acl.playoffs.q1 && acl.playoffs.q1.played && acl.playoffs.elim && acl.playoffs.elim.played && !acl.playoffs.q2) {
      const q1Loser = acl.playoffs.q1.winnerId === acl.playoffs.q1.a ? acl.playoffs.q1.b : acl.playoffs.q1.a;
      const elimWinner = acl.playoffs.elim.winnerId;
      acl.playoffs.q2 = { id: "Q2", a: q1Loser, b: elimWinner, venueId: acl.teams[2].homeVenueId, played: false, result: "", winnerId: null };
      acl.stage = "PLAYOFFS";
    } else if (isPlayoff && roundKey === "q2" && acl.playoffs.q1 && acl.playoffs.q1.played && acl.playoffs.q2 && acl.playoffs.q2.played && !acl.playoffs.final) {
      acl.playoffs.final = { id: "FINAL", a: acl.playoffs.q1.winnerId, b: acl.playoffs.q2.winnerId, venueId: acl.teams[0].homeVenueId, played: false, result: "", winnerId: null };
      acl.stage = "FINAL";
    } else if (isPlayoff && roundKey === "final") {
      const champTeam = acl.teams.find((t) => t.id === matchObj.winnerId);
      if (champTeam) {
        acl.records.champions.unshift(champTeam.name + " (S" + (acl.seasonNumber || 1) + ")");
        acl.stage = "COMPLETED";
      }
    }
  }

  // ==================== ULTRA-FAST AUCTION RENDERER (TARGETED DOM UPDATES — ZERO LAG!) ====================
  function render({ state, saveState, showToast, launchACLLiveMatch, renderAll }) {
    ensureSixTeamACL(state);
    const acl = state.acl;
    const teamSel = document.getElementById("aclUserTeamSelect");
    if (teamSel) {
      teamSel.innerHTML = acl.teams.map((t) => '<option value="' + t.id + '"' + (t.id === acl.userTeamId ? " selected" : "") + '>' + t.name + ' (' + t.region + ')</option>').join("");
      teamSel.onchange = (e) => {
        acl.userTeamId = e.target.value;
        acl.uiSquadViewTeam = acl.userTeamId;
        saveState(false);
        render({ state, saveState, showToast, launchACLLiveMatch, renderAll });
      };
    }

    document.querySelectorAll("#aclSubPills .pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.sub === state.activeACLSubTab);
    });

    const container = document.getElementById("aclContentBox");
    if (!container) return;
    const abrVenues = state.stadiums.filter((s) => s.countryCode === "ABR");
    const rerender = () => render({ state, saveState, showToast, launchACLLiveMatch, renderAll });
    const getCountryName = (cc) => {
      const c = (state.countries || HQ.DEFAULT_COUNTRIES || []).find((x) => x.code === cc);
      return c ? c.name : cc;
    };
    const caps = getSeasonCapHolders(acl);

    // ==================== TAB 1: FAST LIVE AUCTION ====================
    if (state.activeACLSubTab === "AUCTION") {
      const sNum = acl.seasonNumber || 1;
      const isSeason1 = sNum === 1;

      const startNewSeason = (nextSeasonNum) => {
        const targetSeason = Math.max(1, Number(nextSeasonNum) || 1);
        const keepNames = acl.teams.map((t) => ({
          ...t,
          prevSquadIds: targetSeason >= 2 ? (t.squad || []).map((p) => p.id) : []
        }));
        const keepRec = acl.records;
        const keepUser = acl.userTeamId;
        state.acl = makeSixTeamACL(keepNames, state.stadiums, targetSeason);
        state.acl.userTeamId = keepUser;
        state.acl.uiSquadViewTeam = keepUser;
        state.acl.auctionPool = [];
        state.acl.shortlistMode = true;
        state.acl.uiAuctionPanel = "SHORTLIST";
        state.acl.records = { ...state.acl.records, champions: keepRec.champions || [] };
        shortlistDraftIds = new Set();
        resetLot(state.acl);
        saveState(true);
        rerender();
        showToast(targetSeason === 1
          ? "Season 1 Fresh Ready! Neeche Player List se apni pasand ke players select karke Auction me daalein (16-Player Squad)!"
          : ("Season " + targetSeason + " Ready! Players select karke Auction me daalein (Retention & RTM Unlocked)!"));
      };

      // Build lightweight shell once — sub-slots update independently for 60fps speed!
      container.innerHTML = '<div class="acl-zed-bar">'
        + '<div><b class="gold">ACL T10 · SEASON ' + sNum + '</b> <span class="muted">· <b>100 ZED = ₹50 INR</b> · Purse: <b class="green">1000 Cr ZED</b> · Squad: <b>16 Max</b> · OS: <b class="green">∞</b></span>'
        + '<div class="muted" style="font-size:0.65rem;margin-top:2px;">'
        + (isSeason1
            ? 'Season 1 Rule: <b>No Retention · No RTM</b> (Season 2 se unlock honge) · Base: High <b>5 Cr</b> / Med <b>1 Cr</b> / Low <b>50L</b>'
            : 'Season ' + sNum + ' IPL Rules: <b>4 Retentions</b> + <b>2 RTM Cards</b> Active · Base: High <b>5 Cr</b> / Med <b>1 Cr</b> / Low <b>50L</b>')
        + '</div></div>'
        + '<div style="display:flex;gap:5px;flex-wrap:wrap;">'
        + '<button class="btn btn-sm ' + (cheersSoundOn ? "btn-green" : "") + '" id="btnAclToggleCheers" type="button">' + (cheersSoundOn ? "🔊 Cheers" : "🔇 Muted") + '</button>'
        + '<button class="btn btn-gold btn-sm" id="btnAclOpenShortlist" type="button" title="Player List se auction players select karein">📋 Select Players</button>'
        + '<button class="btn btn-danger btn-sm" id="btnAclFreshS1" type="button" title="Reset to Season 1 Fresh Auction">Fresh S1</button>'
        + '<button class="btn btn-primary btn-sm" id="btnAclNextSeason" type="button" title="Start Next Season with Retentions & RTM">Start S' + (sNum + 1) + '</button>'
        + '</div></div>'
        + '<div id="aclMiniPurseBar" class="acl-mini-purse-bar"></div>'
        + '<div id="aclPoolStripSlot"></div>'
        + '<div id="aclStageSlot"></div>'
        + '<div class="acl-quickpick-bar">'
        + '<input type="text" id="aclQuickPickInput" value="' + quickPickQuery.replace(/"/g, "&quot;") + '" placeholder="🔍 Kisi bhi player ka naam likhein aur seedha Auction karein (e.g. Kohli, Babar, Rashid, Zubaid)..." />'
        + '<div id="aclQuickPickResults" class="acl-quickpick-results"></div>'
        + '</div>'
        + '<div class="pill-row" id="aclBottomTabPills" style="margin:10px 0 8px;">'
        + '<button class="pill ' + (acl.uiAuctionPanel === "SHORTLIST" ? "active" : "") + '" data-ap="SHORTLIST" type="button">📋 Select Auction Players</button>'
        + '<button class="pill ' + (acl.uiAuctionPanel === "SQUADS" ? "active" : "") + '" data-ap="SQUADS" type="button">6 Team Squads</button>'
        + '<button class="pill ' + (acl.uiAuctionPanel === "PICKER" ? "active" : "") + '" data-ap="PICKER" type="button">All Pools &amp; Pick Player</button>'
        + '<button class="pill ' + (acl.uiAuctionPanel === "PURSE" ? "active" : "") + '" data-ap="PURSE" type="button">Purse &amp; Rename</button>'
        + '<button class="pill ' + (acl.uiAuctionPanel === "TOOLS" ? "active" : "") + '" data-ap="TOOLS" type="button">' + (isSeason1 ? "Manual ABR Assign" : "Retention (4) & ABR") + '</button>'
        + '</div>'
        + '<div id="aclBottomPanelSlot"></div>';

      // ---- FAST PARTIAL UPDATERS ----
      const updateMiniPurseBar = () => {
        const el = document.getElementById("aclMiniPurseBar");
        if (!el) return;
        el.innerHTML = acl.teams.map((t) => {
          const isMe = t.id === acl.userTeamId;
          return '<button type="button" class="acl-purse-chip ' + (isMe ? "me" : "") + '" data-viewtid="' + t.id + '">'
            + '<b>' + t.name + '</b> <span>' + formatZed(t.budget, true) + ' · ' + t.squad.length + '/16</span></button>';
        }).join("");
        el.querySelectorAll(".acl-purse-chip").forEach((b) => {
          b.onclick = () => {
            acl.uiSquadViewTeam = b.dataset.viewtid;
            acl.uiAuctionPanel = "SQUADS";
            syncBottomTabPills();
            updateBottomPanel();
          };
        });
      };

      const updatePoolStrip = () => {
        const el = document.getElementById("aclPoolStripSlot");
        if (!el) return;
        const curP = getCurrentLot(acl);
        const curOrd = curP ? (curP.poolOrder || 1) : (acl.activePoolOrder || 1);
        const skippedSet = new Set(acl.skippedPools || []);
        const poolsToRender = [...POOL_META];
        if (acl.auctionPool.some((x) => x.poolOrder === 7)) {
          poolsToRender.push({ order: 7, short: "P7 Accel", label: "Accelerated Unsold Round" });
        }
        el.innerHTML = '<div class="acl-pool-strip">'
          + poolsToRender.map((pm) => {
              const rem = acl.auctionPool.filter((x) => (x.poolOrder || 1) === pm.order && !x.soldTo).length;
              const isAct = pm.order === curOrd && rem > 0;
              const isSkip = skippedSet.has(pm.order) && rem > 0;
              const cls = isAct ? "active" : rem === 0 ? "done" : (isSkip ? "skipped" : "");
              return '<button type="button" class="acl-pool-pill ' + cls + '" data-pord="' + pm.order + '"' + (rem === 0 ? " disabled" : "") + '>'
                + pm.short + ' (' + (rem === 0 ? "Done" : (isSkip ? ("Resume " + rem) : (rem + " left"))) + ')</button>';
            }).join("")
          + '</div>';
        el.querySelectorAll(".acl-pool-pill").forEach((b) => {
          b.onclick = () => {
            const ord = Number(b.dataset.pord);
            const switched = switchToPool(acl, ord);
            if (switched) {
              saveState(false);
              updatePoolStrip();
              updateStage();
              showToast("Pool " + ord + " resumed! Next: " + switched.name);
            }
          };
        });
      };

      const updateQuickPickResults = () => {
        const resEl = document.getElementById("aclQuickPickResults");
        if (!resEl) return;
        const q = quickPickQuery.trim().toLowerCase();
        if (q.length < 2) { resEl.innerHTML = ""; return; }
        const matches = (acl.auctionPool || []).filter((p) => {
          if (p.soldTo && p.soldTo !== "UNSOLD") return false;
          return p.name.toLowerCase().includes(q) || p.countryCode.toLowerCase().includes(q) || (p.role || "").toLowerCase().includes(q);
        }).slice(0, 8);
        if (!matches.length) {
          resEl.innerHTML = '<div class="muted" style="font-size:0.7rem;padding:4px 6px;">Koi available/unsold player nahi mila.</div>';
          return;
        }
        resEl.innerHTML = matches.map((p) => '<div class="acl-qp-row">'
          + '<span><b>' + p.name + '</b> <span class="muted">[' + p.countryCode + ' · ' + p.role + ' · ' + p.batSkill + '/' + p.bowlSkill + ' · P' + (p.poolOrder || 1) + (p.soldTo === "UNSOLD" ? ' · UNSOLD' : '') + ']</span></span>'
          + '<button type="button" class="btn btn-gold btn-sm acl-qp-pick" data-pid="' + p.id + '">🔨 Auction</button>'
          + '</div>').join("");
        resEl.querySelectorAll(".acl-qp-pick").forEach((b) => {
          b.onclick = () => {
            const out = pickPlayerForAuction(acl, b.dataset.pid);
            if (out.ok) {
              quickPickQuery = "";
              const inp = document.getElementById("aclQuickPickInput");
              if (inp) inp.value = "";
              resEl.innerHTML = "";
              saveState(false);
              updatePoolStrip();
              updateStage();
              showToast("🎯 " + out.player.name + " ab Live Auction Stage par hai!");
            } else {
              showToast(out.msg);
            }
          };
        });
      };

      const updateStage = () => {
        const slot = document.getElementById("aclStageSlot");
        if (!slot) return;
        const userTeam = acl.teams.find((t) => t.id === acl.userTeamId) || acl.teams[0];
        const curP = getCurrentLot(acl);
        const nextStep = curP ? roundZed(acl.highestBidderId ? (acl.currentBid + bidStep(acl.currentBid)) : curP.basePrice) : 0;
        const highTeam = acl.highestBidderId ? acl.teams.find((x) => x.id === acl.highestBidderId) : null;
        const hammerTxt = acl.hammerStage === 1 ? "GOING ONCE..." : acl.hammerStage === 2 ? "GOING TWICE..." : "LIVE BIDDING";
        const flagUrl = curP && HQ.Flags ? HQ.Flags.getFlagUrl(curP.countryCode) : "";

        const isCurOS = !!(curP && curP.countryCode && curP.countryCode !== "ABR");
        const sqFull = userTeam.squad.length >= MAX_SQUAD;
        const userMaxSafe = maxSafeBidForTeam(userTeam);
        const reserveBlocked = !!(curP && userTeam.budget >= nextStep && userMaxSafe < nextStep);
        const rtmPending = !!acl.pendingRtmOffer && !isSeason1;
        const bidDisabled = rtmPending || !curP || userMaxSafe < nextStep || acl.highestBidderId === userTeam.id || sqFull;
        const bidBtnLabel = sqFull
          ? ("Squad Full (16/16)")
          : reserveBlocked
          ? ("Max Safe: " + formatZed(userMaxSafe, true))
          : ("Bid " + formatZed(nextStep) + " (" + userTeam.name + ")");

        const ev = acl.lastSoldEvent;
        const soldCheerHtml = ev
          ? '<div class="acl-sold-cheer-card" style="padding:7px 10px;margin-bottom:8px;">'
            + '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">'
            + '<div style="text-align:left;font-size:0.74rem;"><span class="acl-sold-stamp">' + (ev.viaRtm ? "RTM SOLD! 🔥" : "SOLD! 🎉") + '</span> '
            + '<b style="color:#fff;">' + ev.player + '</b> <span class="muted">(' + ev.countryCode + ')</span> → <b class="green">' + ev.teamName + '</b> · <b class="gold">' + formatZed(ev.price) + '</b></div>'
            + '<button class="btn-cheer" id="btnAclCheerAgain" type="button">👏 Cheer!</button>'
            + '</div></div>'
          : '';

        const rtmOffer = (!isSeason1) ? acl.pendingRtmOffer : null;
        const rtmPromptHtml = rtmOffer
          ? '<div class="acl-rtm-card">'
            + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">'
            + '<div style="text-align:left;"><b class="gold" style="font-size:0.82rem;">⚡ RTM CARD OPTION (Season ' + sNum + ')</b>'
            + '<div style="font-size:0.73rem;color:#fff;"><b>' + rtmOffer.aiTeamName + '</b> winning <b>' + rtmOffer.playerName + '</b> at <b class="gold">' + formatZed(rtmOffer.price) + '</b> (RTM Left: ' + (userTeam.rtmLeft || 0) + ')</div></div>'
            + '<div style="display:flex;gap:6px;">'
            + '<button class="btn btn-gold btn-sm" id="btnAclUseRtm" type="button">⚡ Use RTM</button>'
            + '<button class="btn btn-danger btn-sm" id="btnAclSkipRtm" type="button">Skip</button>'
            + '</div></div></div>'
          : '';

        const logHtml = (acl.bidLog || []).slice(0, 6).map((l) => '<div class="comm-line ' + (l.startsWith("SOLD") ? "milestone-hit" : l.startsWith("UNSOLD") ? "wicket" : l.startsWith("🎯") ? "milestone-near" : "") + '">' + l + '</div>').join("");

        const unsoldCount = (acl.auctionPool || []).filter((p) => p.soldTo === "UNSOLD").length;
        const anyOpenSlot = acl.teams.some((t) => t.squad.length < MAX_SQUAD);
        const curPoolOrd = curP ? (curP.poolOrder || 1) : (acl.activePoolOrder || 1);
        const curPoolRem = curP ? acl.auctionPool.filter((x) => (x.poolOrder || 1) === curPoolOrd && !x.soldTo).length : 0;

        if (!curP) {
          const isEmptySetup = !acl.auctionPool || acl.auctionPool.length === 0;
          if (isEmptySetup) {
            slot.innerHTML = '<div class="card" style="text-align:center;padding:14px;border-color:var(--gold);">'
              + '<b class="gold" style="font-size:0.9rem;">📋 Step 1: Select Players for ACL Auction (16-Player Squad Limit)</b>'
              + '<div class="muted" style="font-size:0.75rem;margin-top:4px;">Neeche <b>Select Auction Players</b> list se apni pasand ke players tick karein aur <b>🚀 Put Selected in Auction</b> dabayein!</div>'
              + '</div>';
            return;
          }
          slot.innerHTML = '<div class="card" style="text-align:center;padding:15px;">' + soldCheerHtml
            + '<b class="gold">ACL Season ' + sNum + ' Auction Complete!</b><br/>'
            + '<span class="muted" style="font-size:0.76rem;">Schedule tab me jakar 30 League Matches + IPL Playoffs khelein, ya <b>Select Players</b> se aur players add karein.</span><br/><br/>'
            + '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">'
            + (unsoldCount > 0 && anyOpenSlot ? '<button class="btn btn-primary btn-sm" id="btnAclAccelRound" type="button">⚡ Accelerated Unsold Round (' + unsoldCount + ' @ 50L)</button>' : '')
            + '<button class="btn btn-sm" id="btnAclAddMoreFromList" type="button">📋 Add More Players from List</button>'
            + '<button class="btn btn-gold btn-sm" id="btnAclStartNextS" type="button">Start Season ' + (sNum + 1) + ' (Unlock Retain &amp; RTM)</button>'
            + '</div></div>';
          const btnAddM = document.getElementById("btnAclAddMoreFromList");
          if (btnAddM) btnAddM.onclick = () => { acl.uiAuctionPanel = "SHORTLIST"; syncBottomTabPills(); updateBottomPanel(); };
          const btnAc = document.getElementById("btnAclAccelRound");
          if (btnAc) btnAc.onclick = () => { const c = startAcceleratedUnsoldRound(acl); saveState(true); updatePoolStrip(); updateStage(); showToast("⚡ " + c + " Unsold players back @ 50L ZED!"); };
          const btnNs = document.getElementById("btnAclStartNextS");
          if (btnNs) btnNs.onclick = () => startNewSeason(sNum + 1);
          const btnCh = document.getElementById("btnAclCheerAgain");
          if (btnCh) btnCh.onclick = () => { playSoldCheers(true); triggerVisualCheerBurst(); };
          return;
        }

        const tierPillCls = curP.perfTier === "HIGH" ? "TEST" : (curP.perfTier === "MEDIUM" ? "ODI" : "T20I");
        const tierTagTxt = curP.isAccelerated ? "ACCEL · 50L" : curP.isUncappedAcademy ? "UNCAPPED · 50L" : curP.perfTier === "HIGH" ? "HIGH · 5 Cr" : curP.perfTier === "MEDIUM" ? "MED · 1 Cr" : "LOW · 50L";

        slot.innerHTML = '<div class="auction-stage" style="padding:11px;">'
          + rtmPromptHtml
          + soldCheerHtml
          + '<div class="auc-top-bar"><span class="blue"><b>' + (curP.poolLabel || ("Pool " + curPoolOrd)) + '</b> · ' + curPoolRem + ' left in pool</span><span class="gold"><b>' + hammerTxt + '</b></span></div>'
          + '<div style="display:flex;align-items:center;justify-content:center;gap:10px;margin:6px 0;">'
          + '<img class="flag-circle" src="' + flagUrl + '" alt="" style="width:36px;height:36px;" />'
          + '<div style="text-align:left;"><h2 style="margin:0;color:#fff;font-size:1.08rem;">' + curP.name
          + ' <span class="fmt-pill-tag ' + (isCurOS ? "ODI" : "T20I") + '" style="font-size:0.57rem;vertical-align:middle;">' + (isCurOS ? curP.countryCode : (curP.isUncappedAcademy ? "ACADEMY" : "ABR")) + '</span>'
          + ' <span class="fmt-pill-tag ' + tierPillCls + '" style="font-size:0.57rem;vertical-align:middle;">' + tierTagTxt + '</span></h2>'
          + '<div class="muted" style="font-size:0.72rem;">' + getCountryName(curP.countryCode) + ' · ' + curP.role + ' · BAT <b>' + curP.batSkill + '</b> / BWL <b>' + curP.bowlSkill + '</b> · Base <b class="gold">' + formatZed(curP.basePrice) + '</b></div></div></div>'
          + '<div class="auc-price-box" style="margin:6px auto;padding:7px 12px;">'
          + '<div class="gold" style="font-size:1.3rem;font-weight:900;">' + formatZed(acl.currentBid) + ' <span class="muted" style="font-size:0.7rem;font-weight:600;">(' + formatInrFromZed(acl.currentBid) + ')</span></div>'
          + '<div style="font-size:0.74rem;color:#6ee7b7;font-weight:800;">' + (highTeam ? (highTeam.name + (highTeam.id === acl.userTeamId ? " (YOU)" : " (AI)")) : "Opening Bid — No Bidder Yet") + '</div>'
          + '</div>'
          + '<div class="acl-ctrl-zone">'
          + '  <button class="btn btn-gold acl-bid-main-btn" id="btnAclBid" type="button"' + (bidDisabled ? " disabled" : "") + '>🔨 ' + bidBtnLabel + '</button>'
          + '  <div class="acl-ctrl-row">'
          + '    <button class="btn btn-primary acl-ctrl-btn" id="btnAclAiBattle" type="button"' + (rtmPending ? " disabled" : "") + '>AI Counter / Hammer</button>'
          + '    <button class="btn btn-danger acl-ctrl-btn" id="btnAclPass" type="button"' + (rtmPending ? " disabled" : "") + '>Pass &amp; Settle</button>'
          + '  </div>'
          + '  <div class="acl-nav-zone">'
          + '    <div class="acl-zone-lbl">POOL NAVIGATION (SAFE ZONE)</div>'
          + '    <div class="acl-ctrl-row">'
          + '      <button class="btn acl-ctrl-btn" id="btnAclDeferLot" type="button"' + (rtmPending ? " disabled" : "") + '>Next Player ↻</button>'
          + '      <button class="btn acl-ctrl-btn" id="btnAclSkipPool" type="button"' + (rtmPending ? " disabled" : "") + '>Skip Pool ' + curPoolOrd + ' →</button>'
          + '    </div>'
          + '  </div>'
          + '  <div class="acl-auto-danger-zone">'
          + '    <div class="acl-zone-lbl" style="color:#fca5a5;">🔒 AUTO-SIM ZONE (2-TAP SAFETY LOCK — ACCIDENTAL TAP PROOF)</div>'
          + '    <div class="acl-ctrl-row">'
          + '      <button class="btn btn-sm acl-ctrl-btn ' + (armedAutoAction === "POOL" ? "acl-btn-armed" : "") + '" id="btnAclAutoPool" type="button"' + (rtmPending ? " disabled" : "") + '>' + (armedAutoAction === "POOL" ? ("⚠️ Confirm Auto Pool " + curPoolOrd + "?") : ("Auto Pool " + curPoolOrd)) + '</button>'
          + '      <button class="btn btn-sm acl-ctrl-btn ' + (armedAutoAction === "ALL" ? "acl-btn-armed" : "") + '" id="btnAclAutoAuction" type="button"' + (rtmPending ? " disabled" : "") + '>' + (armedAutoAction === "ALL" ? "⚠️ Confirm Auto ALL?" : "Auto All Pools") + '</button>'
          + '    </div>'
          + '  </div>'
          + '</div>'
          + '<div class="commentary-box" style="max-height:84px;margin-top:7px;text-align:left;">' + (logHtml || '<div class="muted">Fast Auction Live! Bid karein, Pool skip karein ya upar se koi bhi player pick karein.</div>') + '</div>'
          + '</div>';

        const btnCheer = document.getElementById("btnAclCheerAgain");
        if (btnCheer) btnCheer.onclick = () => { playSoldCheers(true); triggerVisualCheerBurst(); };

        const btnUseRtm = document.getElementById("btnAclUseRtm");
        if (btnUseRtm) btnUseRtm.onclick = () => {
          const out = resolveRtmDecision(acl, true);
          saveState(true); updateMiniPurseBar(); updatePoolStrip(); updateStage(); updateBottomPanel();
          if (out) showToast("⚡ RTM STEAL! " + out.player + " -> " + out.team + " (" + formatZed(out.price) + ")");
        };
        const btnSkipRtm = document.getElementById("btnAclSkipRtm");
        if (btnSkipRtm) btnSkipRtm.onclick = () => {
          const out = resolveRtmDecision(acl, false);
          saveState(true); updateMiniPurseBar(); updatePoolStrip(); updateStage(); updateBottomPanel();
          if (out) showToast("🎉 SOLD! " + out.player + " -> " + out.team + " (" + formatZed(out.price) + ")");
        };

        document.getElementById("btnAclBid").onclick = () => {
          if (userTeam.squad.length >= MAX_SQUAD) return showToast("Squad full (16/16)!");
          if (maxSafeBidForTeam(userTeam) < nextStep) return showToast("Purse/Reserve kam hai (50L/slot reserve)!");
          acl.currentBid = nextStep;
          acl.highestBidderId = userTeam.id;
          acl.hammerStage = 0;
          acl.bidLog.unshift("YOU (" + userTeam.name + ") bid " + formatZed(nextStep) + "!");
          runAICounterBids(acl, false);
          saveState(false); // Debounced — zero lag!
          updateStage();
        };

        document.getElementById("btnAclAiBattle").onclick = () => {
          const countered = runAICounterBids(acl, false);
          if (!countered) {
            acl.hammerStage++;
            if (acl.hammerStage >= 3) {
              const out = finalizeCurrentLot(acl, false, true);
              saveState(true);
              updateMiniPurseBar(); updatePoolStrip(); updateStage(); updateBottomPanel();
              if (out && out.status === "RTM_PROMPT") showToast("⚡ RTM Card Option! Match " + formatZed(out.price) + "?");
              else if (out) showToast(out.status === "SOLD" ? ("🎉 SOLD! " + out.player + " -> " + out.team + " (" + formatZed(out.price) + ") 👏") : (out.player + " UNSOLD"));
              return;
            } else {
              acl.bidLog.unshift(acl.hammerStage === 1 ? "Auctioneer: Going ONCE..." : "Auctioneer: Going TWICE...");
            }
          }
          saveState(false);
          updateStage();
        };

        document.getElementById("btnAclPass").onclick = () => {
          acl.userPassedLot = true;
          let loops = 0;
          while (loops < 16 && runAICounterBids(acl, false)) { loops++; }
          const out = finalizeCurrentLot(acl, false, true);
          saveState(true);
          updateMiniPurseBar(); updatePoolStrip(); updateStage(); updateBottomPanel();
          if (out && out.status === "RTM_PROMPT") showToast("⚡ RTM Card Option! Match " + formatZed(out.price) + "?");
          else if (out) showToast(out.status === "SOLD" ? ("🎉 SOLD! " + out.player + " -> " + out.team + " (" + formatZed(out.price) + ") 👏") : (out.player + " UNSOLD"));
        };

        document.getElementById("btnAclDeferLot").onclick = () => {
          const nx = skipSinglePlayerForLater(acl);
          saveState(false);
          updateStage();
          if (nx) showToast("Player deferred for later — Next: " + nx.name);
        };

        document.getElementById("btnAclSkipPool").onclick = () => {
          const out = skipCurrentPool(acl);
          saveState(false);
          updatePoolStrip();
          updateStage();
          if (out) showToast("Pool " + out.skippedPool + " skipped (upar pill tap karke kabhi bhi resume karein) → Pool " + out.nextPool);
          else showToast("Aur koi pending pool nahi bacha!");
        };

        const armAuto = (kind, msg) => {
          armedAutoAction = kind;
          clearTimeout(armedAutoTimer);
          armedAutoTimer = setTimeout(() => {
            if (armedAutoAction === kind) { armedAutoAction = null; updateStage(); }
          }, 4500);
          updateStage();
          showToast(msg);
        };

        document.getElementById("btnAclAutoPool").onclick = () => {
          if (armedAutoAction !== "POOL") {
            armAuto("POOL", "🔒 Safety Lock: Auto Pool " + curPoolOrd + " chalane ke liye 4 sec ke andar dobara tap karein!");
            return;
          }
          armedAutoAction = null;
          clearTimeout(armedAutoTimer);
          const targetOrd = curPoolOrd;
          let cnt = 0, soldCnt = 0;
          while (true) {
            const p = getCurrentLot(acl);
            if (!p || (p.poolOrder || 1) !== targetOrd) break;
            let loops = 0;
            while (loops < 16 && runAICounterBids(acl, true)) { loops++; }
            const res = finalizeCurrentLot(acl, true, false);
            if (res && res.status === "SOLD") soldCnt++;
            cnt++;
          }
          if (soldCnt > 0) { playSoldCheers(true); triggerVisualCheerBurst(); }
          saveState(true);
          updateMiniPurseBar(); updatePoolStrip(); updateStage(); updateBottomPanel();
          showToast("🎉 Pool " + targetOrd + " complete (" + soldCnt + " SOLD / " + cnt + " settled)! 👏");
        };

        document.getElementById("btnAclAutoAuction").onclick = () => {
          if (armedAutoAction !== "ALL") {
            armAuto("ALL", "🔒 Safety Lock: Poora Auction Auto-Sim karne ke liye 4 sec ke andar dobara tap karein!");
            return;
          }
          armedAutoAction = null;
          clearTimeout(armedAutoTimer);
          let soldCnt = 0;
          while (getCurrentLot(acl)) {
            let loops = 0;
            while (loops < 16 && runAICounterBids(acl, true)) { loops++; }
            const res = finalizeCurrentLot(acl, true, false);
            if (res && res.status === "SOLD") soldCnt++;
          }
          if (soldCnt > 0) { playSoldCheers(true); triggerVisualCheerBurst(); }
          saveState(true);
          updateMiniPurseBar(); updatePoolStrip(); updateStage(); updateBottomPanel();
          showToast("🎉 Full Auction Complete! " + soldCnt + " Players SOLD! 👏");
        };
      };

      const syncBottomTabPills = () => {
        container.querySelectorAll("#aclBottomTabPills .pill").forEach((b) => {
          b.classList.toggle("active", b.dataset.ap === acl.uiAuctionPanel);
        });
      };

      const updateBottomPanel = () => {
        const slot = document.getElementById("aclBottomPanelSlot");
        if (!slot) return;
        const userTeam = acl.teams.find((t) => t.id === acl.userTeamId) || acl.teams[0];
        const panel = acl.uiAuctionPanel || "SQUADS";

        // PANEL 0: SELECT PLAYERS FOR AUCTION (FULL MASTER LIST WITH CHECKBOXES, COUNTRY/ROLE FILTER & INSTANT ADD!)
        if (panel === "SHORTLIST") {
          const soldIds = new Set(acl.teams.flatMap((t) => (t.squad || []).map((p) => p.id)));
          const inPoolIds = new Set((acl.auctionPool || []).filter((p) => !p.soldTo).map((p) => p.id));
          const masterAll = buildPool(state.playersByCountry, Array.from(soldIds), state.academyPool, state.countries);
          const masterById = new Map(masterAll.map((p) => [p.id, p]));

          if (!shortlistDraftIds) {
            shortlistDraftIds = new Set();
            inPoolIds.forEach((id) => { if (masterById.has(id)) shortlistDraftIds.add(id); });
          } else {
            Array.from(shortlistDraftIds).forEach((id) => {
              if (!masterById.has(id)) shortlistDraftIds.delete(id);
            });
          }

          const allCountries = Array.from(new Set(masterAll.map((p) => p.countryCode)));
          const q = shortlistSearch.trim().toLowerCase();
          const filteredMaster = masterAll.filter((p) => {
            if (shortlistCountry !== "ALL" && p.countryCode !== shortlistCountry) return false;
            if (shortlistPool !== "ALL" && String(p.poolOrder || 1) !== String(shortlistPool)) return false;
            if (q && !(p.name.toLowerCase().includes(q) || p.countryCode.toLowerCase().includes(q) || (p.role || "").toLowerCase().includes(q))) return false;
            return true;
          });

          const selCount = shortlistDraftIds.size;
          const newOnlyCount = Array.from(shortlistDraftIds).filter((id) => !inPoolIds.has(id)).length;
          const hasLivePool = inPoolIds.size > 0;
          const shownMaster = filteredMaster.slice(0, shortlistDisplayLimit);

          slot.innerHTML = '<div class="card" style="padding:10px;border-color:rgba(234,179,8,0.55);">'
            + '<div class="section-title" style="margin-bottom:6px;">'
            + '<span>📋 Player List — Select Players for Auction (<b class="gold">' + selCount + ' Selected</b> / ' + masterAll.length + ' Available)</span>'
            + '<span class="muted" style="font-size:0.66rem;">6 Teams × 16 Max = 96 Total Slots</span>'
            + '</div>'
            + '<div class="acl-sl-actions-top">'
            + '<button type="button" class="btn btn-gold" id="btnSlStartAuction"' + (selCount === 0 ? " disabled" : "") + ' style="flex:2;min-width:180px;">🚀 Put Selected in Auction (' + selCount + ')</button>'
            + (hasLivePool ? '<button type="button" class="btn btn-primary btn-sm" id="btnSlAppendAuction"' + (newOnlyCount === 0 ? " disabled" : "") + '>➕ Add ' + newOnlyCount + ' New to Live Pool</button>' : '')
            + '</div>'
            + '<div class="acl-sl-filters">'
            + '<input type="text" id="slSearchInput" value="' + shortlistSearch.replace(/"/g, "&quot;") + '" placeholder="🔍 Search player name / role..." />'
            + '<select id="slCountrySel">'
            + '<option value="ALL"' + (shortlistCountry === "ALL" ? " selected" : "") + '>All Top 12 + ABR (' + masterAll.length + ')</option>'
            + allCountries.map((cc) => {
                const cnt = masterAll.filter((x) => x.countryCode === cc).length;
                return '<option value="' + cc + '"' + (shortlistCountry === cc ? " selected" : "") + '>' + getCountryName(cc) + ' (' + cc + ' · ' + cnt + ')</option>';
              }).join("")
            + '</select>'
            + '<select id="slPoolSel">'
            + '<option value="ALL"' + (shortlistPool === "ALL" ? " selected" : "") + '>All Roles / Pools</option>'
            + POOL_META.map((pm) => '<option value="' + pm.order + '"' + (String(shortlistPool) === String(pm.order) ? " selected" : "") + '>' + pm.label + '</option>').join("")
            + '</select>'
            + '</div>'
            + '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px;">'
            + '<button type="button" class="btn btn-sm btn-green" id="btnSlSelectFiltered">✓ Select Filtered (' + filteredMaster.length + ')</button>'
            + '<button type="button" class="btn btn-sm" id="btnSlSelectTop120">★ Top 120 Stars</button>'
            + '<button type="button" class="btn btn-sm" id="btnSlSelectAll">Select All (' + masterAll.length + ')</button>'
            + '<button type="button" class="btn btn-sm btn-danger" id="btnSlClearFiltered">Deselect Filtered</button>'
            + '<button type="button" class="btn btn-sm btn-danger" id="btnSlClearAll">Clear All</button>'
            + '</div>'
            + '<div class="acl-sl-grid">'
            + shownMaster.map((p) => {
                const isChecked = shortlistDraftIds.has(p.id);
                const alreadyInPool = inPoolIds.has(p.id);
                return '<label class="acl-sl-item ' + (isChecked ? "checked" : "") + '" data-pid="' + p.id + '">'
                  + '<input type="checkbox" class="acl-sl-chk" data-pid="' + p.id + '"' + (isChecked ? " checked" : "") + ' />'
                  + '<span style="min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">'
                  + '<b>' + p.name + '</b> <span class="muted">[' + p.countryCode + ']</span>'
                  + (alreadyInPool ? ' <span class="green" style="font-size:0.58rem;font-weight:800;">IN POOL</span>' : '')
                  + '<br/><span class="muted" style="font-size:0.61rem;">' + p.role.split(" ")[0] + ' · BAT ' + p.batSkill + ' / BWL ' + p.bowlSkill + ' · Base <b class="gold">' + formatZed(p.basePrice, true) + '</b></span>'
                  + '</span></label>';
              }).join("")
            + '</div>'
            + (filteredMaster.length > shortlistDisplayLimit ? '<div style="text-align:center;margin-top:8px;"><button type="button" class="btn btn-sm" id="btnSlShowMore">Show More (' + (filteredMaster.length - shortlistDisplayLimit) + ' more)</button></div>' : '')
            + '</div>';

          const rebuildLivePoolFromDraft = (appendOnly) => {
            const pickedIds = Array.from(shortlistDraftIds);
            if (!pickedIds.length) return showToast("Kam se kam 1 player select karein!");
            if (appendOnly) {
              const curExistingIds = new Set((acl.auctionPool || []).map((x) => x.id));
              let added = 0;
              pickedIds.forEach((id) => {
                if (!curExistingIds.has(id) && masterById.has(id)) {
                  acl.auctionPool.push({ ...masterById.get(id), soldTo: null, soldPrice: 0 });
                  added++;
                }
              });
              if (added === 0) return showToast("Saare selected players pehle se auction pool mein hain!");
              acl.auctionDone = false;
              acl.shortlistMode = false;
              if (!getCurrentLot(acl)) resetLot(acl);
              acl.bidLog.unshift("📋 Added " + added + " selected players into Live Auction Pool!");
              saveState(true);
              updatePoolStrip(); updateStage(); updateBottomPanel();
              showToast("➕ " + added + " players Live Auction Pool mein add ho gaye!");
            } else {
              const alreadySettled = (acl.auctionPool || []).filter((x) => x.soldTo && x.soldTo !== "UNSOLD");
              const settledIds = new Set(alreadySettled.map((x) => x.id));
              const newLots = pickedIds
                .filter((id) => !settledIds.has(id) && masterById.has(id))
                .map((id) => ({ ...masterById.get(id), soldTo: null, soldPrice: 0 }))
                .sort((a, b) => (a.poolOrder - b.poolOrder) || (Math.max(b.batSkill, b.bowlSkill) - Math.max(a.batSkill, a.bowlSkill)));
              acl.auctionPool = [...alreadySettled, ...newLots];
              acl.skippedPools = [];
              acl.currentLotId = newLots[0] ? newLots[0].id : null;
              acl.activePoolOrder = newLots[0] ? (newLots[0].poolOrder || 1) : 1;
              acl.shortlistMode = false;
              acl.uiAuctionPanel = "SQUADS";
              acl.bidLog.unshift("🚀 CUSTOM AUCTION POOL READY! " + newLots.length + " Selected Players loaded!");
              resetLot(acl, newLots[0] || null);
              saveState(true);
              syncBottomTabPills();
              updateMiniPurseBar(); updatePoolStrip(); updateStage(); updateBottomPanel();
              const stageEl = document.getElementById("aclStageSlot");
              if (stageEl) stageEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
              showToast("🚀 " + newLots.length + " selected players Auction mein daal diye gaye! Bidding shuru karein!");
            }
          };

          const btnStart = document.getElementById("btnSlStartAuction");
          if (btnStart) btnStart.onclick = () => rebuildLivePoolFromDraft(false);
          const btnAppend = document.getElementById("btnSlAppendAuction");
          if (btnAppend) btnAppend.onclick = () => rebuildLivePoolFromDraft(true);

          const srch = document.getElementById("slSearchInput");
          if (srch) {
            srch.oninput = (e) => {
              shortlistSearch = e.target.value;
              shortlistDisplayLimit = 50;
              updateBottomPanel();
              const re = document.getElementById("slSearchInput");
              if (re) { re.focus(); re.setSelectionRange(re.value.length, re.value.length); }
            };
          }
          document.getElementById("slCountrySel").onchange = (e) => { shortlistCountry = e.target.value; shortlistDisplayLimit = 50; updateBottomPanel(); };
          document.getElementById("slPoolSel").onchange = (e) => { shortlistPool = e.target.value; shortlistDisplayLimit = 50; updateBottomPanel(); };

          document.getElementById("btnSlSelectFiltered").onclick = () => {
            filteredMaster.forEach((p) => shortlistDraftIds.add(p.id));
            updateBottomPanel();
          };
          document.getElementById("btnSlClearFiltered").onclick = () => {
            filteredMaster.forEach((p) => shortlistDraftIds.delete(p.id));
            updateBottomPanel();
          };
          document.getElementById("btnSlSelectAll").onclick = () => {
            masterAll.forEach((p) => shortlistDraftIds.add(p.id));
            updateBottomPanel();
          };
          document.getElementById("btnSlClearAll").onclick = () => {
            shortlistDraftIds.clear();
            updateBottomPanel();
          };
          document.getElementById("btnSlSelectTop120").onclick = () => {
            shortlistDraftIds.clear();
            const sortedStars = [...masterAll].sort((a, b) => Math.max(b.batSkill, b.bowlSkill) - Math.max(a.batSkill, a.bowlSkill));
            sortedStars.slice(0, 120).forEach((p) => shortlistDraftIds.add(p.id));
            updateBottomPanel();
            showToast("Top 120 Star Players selected! 'Put Selected in Auction' dabayein.");
          };
          const btnMoreSl = document.getElementById("btnSlShowMore");
          if (btnMoreSl) btnMoreSl.onclick = () => { shortlistDisplayLimit += 60; updateBottomPanel(); };

          slot.querySelectorAll(".acl-sl-chk").forEach((chk) => {
            chk.onchange = (e) => {
              const pid = chk.dataset.pid;
              if (e.target.checked) shortlistDraftIds.add(pid);
              else shortlistDraftIds.delete(pid);
              const lbl = chk.closest(".acl-sl-item");
              if (lbl) lbl.classList.toggle("checked", e.target.checked);
              const bS = document.getElementById("btnSlStartAuction");
              if (bS) {
                bS.disabled = shortlistDraftIds.size === 0;
                bS.textContent = "🚀 Put Selected in Auction (" + shortlistDraftIds.size + ")";
              }
              const bA = document.getElementById("btnSlAppendAuction");
              if (bA) {
                const nNew = Array.from(shortlistDraftIds).filter((id) => !inPoolIds.has(id)).length;
                bA.disabled = nNew === 0;
                bA.textContent = "➕ Add " + nNew + " New to Live Pool";
              }
            };
          });
          return;
        }

        // PANEL 1: FAST 6-TEAM SQUADS VIEWER (Single Team or Compact 6-Grid — zero heavy flag spam!)
        if (panel === "SQUADS") {
          const selId = acl.uiSquadViewTeam || acl.userTeamId || "ALL";
          const teamsToShow = selId === "ALL" ? acl.teams : acl.teams.filter((t) => t.id === selId);
          slot.innerHTML = '<div class="card" style="padding:10px;border-color:rgba(16,185,129,0.4);">'
            + '<div class="section-title" style="margin-bottom:8px;">'
            + '<span>Live Squad Viewer (16 Max · ⇄ Transfer · 🗑 Remove/Delete)</span>'
            + '<select id="aclLiveSquadFilter" style="background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:7px;padding:5px 8px;font-size:0.72rem;">'
            + '<option value="ALL"' + (selId === "ALL" ? " selected" : "") + '>All 6 Teams (Grid)</option>'
            + acl.teams.map((t) => '<option value="' + t.id + '"' + (selId === t.id ? " selected" : "") + '>' + t.name + ' (' + t.squad.length + '/16 · ' + formatZed(t.budget, true) + ')</option>').join("")
            + '</select></div>'
            + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px;">'
            + teamsToShow.map((t) => {
                const os = countOverseas(t);
                const abrC = t.squad.length - os;
                return '<div style="background:#071325;border:1px solid ' + (t.id === acl.userTeamId ? "var(--gold)" : "var(--border)") + ';border-radius:9px;padding:8px;">'
                  + '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.08);padding-bottom:4px;margin-bottom:5px;">'
                  + '<b class="gold" style="font-size:0.8rem;">' + t.name + (t.id === acl.userTeamId ? ' (YOU)' : '') + '</b>'
                  + '<span style="font-size:0.65rem;"><b class="green">' + formatZed(t.budget, true) + '</b> · <b>' + t.squad.length + '/16</b> · ABR:' + abrC + ' OS:' + os + '</span>'
                  + '</div>'
                  + '<div class="muted" style="font-size:0.62rem;margin-bottom:4px;">👑 Mentor: <b style="color:#fef08a;">' + ((t.staff && t.staff.mentor) ? t.staff.mentor.name : "-") + '</b> · 🎯 HC: <b>' + ((t.staff && t.staff.headCoach) ? t.staff.headCoach.name : "-") + '</b></div>'
                  + '<div style="max-height:220px;overflow-y:auto;display:flex;flex-direction:column;gap:3px;">'
                  + (t.squad.length
                      ? t.squad.map((p, idx) => {
                          const cTag = t.captainId === p.id ? ' <span class="gold">[C]</span>' : (t.viceCaptainId === p.id ? ' <span class="blue">[VC]</span>' : '');
                          const badge = p.retained ? "★" : p.viaRtm ? "⚡" : p.viaTransfer ? "⇄" : "";
                          return '<div class="acl-sq-item-row">'
                            + '<span class="acl-sq-name"><span class="muted">' + (idx + 1) + '.</span> <b>' + badge + p.name + '</b>' + cTag + ' <span class="muted">[' + p.countryCode + ' · ' + (p.role || "").split(" ")[0] + ']</span></span>'
                            + '<span class="acl-sq-right">'
                            + '<span class="gold" style="font-weight:700;font-size:0.66rem;">' + (p.price ? formatZed(p.price, true) : "ABR") + '</span>'
                            + '<button type="button" class="acl-sq-act-btn tr acl-open-transfer" data-tid="' + t.id + '" data-pid="' + p.id + '" title="Transfer / Swap Player">⇄</button>'
                            + '<button type="button" class="acl-sq-act-btn del acl-open-remove" data-tid="' + t.id + '" data-pid="' + p.id + '" title="Remove / Delete Player">🗑</button>'
                            + '</span></div>';
                        }).join("")
                      : '<div class="muted" style="font-size:0.68rem;">Abhi koi player buy nahi hua.</div>')
                  + '</div></div>';
              }).join("")
            + '</div></div>';

          document.getElementById("aclLiveSquadFilter").onchange = (e) => { acl.uiSquadViewTeam = e.target.value; updateBottomPanel(); };
          const onSquadChanged = () => { updateMiniPurseBar(); updatePoolStrip(); updateStage(); updateBottomPanel(); };
          slot.querySelectorAll(".acl-open-transfer").forEach((b) => {
            b.onclick = () => openPlayerActionModal({ acl, teamId: b.dataset.tid, playerId: b.dataset.pid, initialMode: "TRANSFER", saveState, showToast, onDone: onSquadChanged });
          });
          slot.querySelectorAll(".acl-open-remove").forEach((b) => {
            b.onclick = () => openPlayerActionModal({ acl, teamId: b.dataset.tid, playerId: b.dataset.pid, initialMode: "REMOVE", saveState, showToast, onDone: onSquadChanged });
          });
          return;
        }

        // PANEL 2: ALL POOLS & PICK ANY PLAYER (PAGINATED FOR INSTANT SPEED!)
        if (panel === "PICKER") {
          const poolFilter = acl.uiPoolFilter || "ALL";
          const countryFilter = acl.uiCountryFilter || "ALL";
          const poolCountries = Array.from(new Set(acl.auctionPool.map((p) => p.countryCode)));
          const filtered = acl.auctionPool.filter((p) => {
            if (poolFilter !== "ALL" && String(p.poolOrder || 1) !== String(poolFilter)) return false;
            if (countryFilter !== "ALL" && p.countryCode !== countryFilter) return false;
            return true;
          });
          const curP = getCurrentLot(acl);
          const teamNameById = (tid) => {
            if (!tid) return "";
            if (tid === "UNSOLD") return "UNSOLD";
            const f = acl.teams.find((x) => x.id === tid);
            return f ? f.name : tid;
          };
          const shown = filtered.slice(0, poolDisplayLimit);

          slot.innerHTML = '<div class="card" style="padding:10px;">'
            + '<div class="section-title" style="margin-bottom:6px;">'
            + '<span>Pool List &amp; Pick Any Player (' + filtered.length + ' Players)</span>'
            + '<div style="display:flex;gap:5px;flex-wrap:wrap;">'
            + '<select id="aclPoolListFilter" style="background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:7px;padding:4px 7px;font-size:0.7rem;">'
            + '<option value="ALL"' + (poolFilter === "ALL" ? " selected" : "") + '>All Pools</option>'
            + POOL_META.map((pm) => '<option value="' + pm.order + '"' + (String(poolFilter) === String(pm.order) ? " selected" : "") + '>' + pm.label + '</option>').join("")
            + '<option value="7"' + (String(poolFilter) === "7" ? " selected" : "") + '>Accelerated Unsold</option>'
            + '</select>'
            + '<select id="aclCountryListFilter" style="background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:7px;padding:4px 7px;font-size:0.7rem;">'
            + '<option value="ALL"' + (countryFilter === "ALL" ? " selected" : "") + '>All Top 12 + ABR (273)</option>'
            + poolCountries.map((cc) => '<option value="' + cc + '"' + (countryFilter === cc ? " selected" : "") + '>' + getCountryName(cc) + ' (' + cc + ')</option>').join("")
            + '</select></div></div>'
            + '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(225px,1fr));gap:5px;">'
            + shown.map((p) => {
                const isCur = curP && curP.id === p.id;
                const isSold = p.soldTo && p.soldTo !== "UNSOLD";
                const rightHtml = isSold
                  ? '<span class="green" style="font-size:0.64rem;font-weight:700;">' + teamNameById(p.soldTo) + ' (' + formatZed(p.soldPrice, true) + ')</span>'
                  : (isCur
                      ? '<span class="gold" style="font-size:0.64rem;font-weight:800;">LIVE NOW</span>'
                      : '<button type="button" class="lc-mini-btn on acl-pick-lot-btn" data-pid="' + p.id + '">🔨 Bid</button>');
                return '<div style="display:flex;justify-content:space-between;align-items:center;gap:5px;background:' + (isCur ? "rgba(234,179,8,0.14)" : "#071325") + ';border:1px solid ' + (isCur ? "var(--gold)" : "var(--border)") + ';border-radius:7px;padding:5px 7px;font-size:0.68rem;">'
                  + '<span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><b>' + p.name + '</b> <span class="muted">[' + p.countryCode + ']</span><br/><span class="muted" style="font-size:0.61rem;">P' + (p.poolOrder || 1) + ' · ' + p.role.split(" ")[0] + ' · ' + p.batSkill + '/' + p.bowlSkill + (p.soldTo === "UNSOLD" ? ' · UNSOLD' : (' · ' + formatZed(p.basePrice, true))) + '</span></span>'
                  + '<span style="flex-shrink:0;">' + rightHtml + '</span></div>';
              }).join("")
            + '</div>'
            + (filtered.length > poolDisplayLimit ? '<div style="text-align:center;margin-top:8px;"><button type="button" class="btn btn-sm" id="btnAclShowMorePool">Show More (' + (filtered.length - poolDisplayLimit) + ' more)</button></div>' : '')
            + '</div>';

          document.getElementById("aclPoolListFilter").onchange = (e) => { acl.uiPoolFilter = e.target.value; poolDisplayLimit = 36; updateBottomPanel(); };
          document.getElementById("aclCountryListFilter").onchange = (e) => { acl.uiCountryFilter = e.target.value; poolDisplayLimit = 36; updateBottomPanel(); };
          const btnMore = document.getElementById("btnAclShowMorePool");
          if (btnMore) btnMore.onclick = () => { poolDisplayLimit += 48; updateBottomPanel(); };
          slot.querySelectorAll(".acl-pick-lot-btn").forEach((b) => {
            b.onclick = () => {
              const out = pickPlayerForAuction(acl, b.dataset.pid);
              if (out.ok) {
                saveState(false);
                updatePoolStrip();
                updateStage();
                updateBottomPanel();
                const stageEl = document.getElementById("aclStageSlot");
                if (stageEl) stageEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
                showToast("🎯 " + out.player.name + " Auction Stage par aa gaya!");
              } else showToast(out.msg);
            };
          });
          return;
        }

        // PANEL 3: PURSE & RENAME TABLE
        if (panel === "PURSE") {
          slot.innerHTML = '<div class="table-wrap"><table><thead><tr><th>Team</th><th>Purse (ZED)</th><th>INR Value</th><th>Squad</th><th>ABR</th><th>OS (∞)</th>' + (isSeason1 ? '' : '<th>RTM</th>') + '<th>Rename</th></tr></thead><tbody>'
            + acl.teams.map((t) => {
                const os = countOverseas(t);
                const abrC = t.squad.length - os;
                return '<tr class="' + (t.id === acl.userTeamId ? "host-row" : "") + '"><td><b>' + t.name + '</b></td><td class="green"><b>' + formatZed(t.budget) + '</b></td><td class="muted">' + formatInrFromZed(t.budget) + '</td><td>' + t.squad.length + '/16</td><td class="blue"><b>' + abrC + '</b></td><td class="gold"><b>' + os + '</b></td>' + (isSeason1 ? '' : ('<td>' + (t.rtmLeft || 0) + '</td>')) + '<td><button class="btn btn-sm acl-ren-btn" data-tid="' + t.id + '" type="button">Rename</button></td></tr>';
              }).join("")
            + '</tbody></table></div>';
          bindRenameButtons(slot, acl, saveState, showToast, rerender);
          return;
        }

        // PANEL 4: MANUAL ABR ASSIGN & SEASON 2+ RETENTION ONLY
        const abrNational = (state.playersByCountry && state.playersByCountry["ABR"]) || [];
        const abrAcademy = (state.academyPool || []).filter((ap) => !abrNational.some((np) => np.id === ap.id));
        const abrAll = [...abrNational, ...abrAcademy];
        const assignedIds = new Set(acl.teams.flatMap((t) => (t.squad || []).map((p) => p.id)));
        const unassignedAbr = abrAll.filter((p) => !assignedIds.has(p.id));

        let retHtml = '';
        if (isSeason1) {
          retHtml = '<div style="background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.4);border-radius:8px;padding:8px 10px;margin-bottom:10px;font-size:0.72rem;">'
            + '<b class="blue">Season 1 Mega Auction:</b> Pehle season me <b>Retention aur RTM band hain</b> — saare 6 teams fresh auction me sab players par bid karengi. Season 2 start karte hi 4 Retentions + 2 RTM Cards auto-unlock ho jayenge!'
            + '</div>';
        } else {
          const userRetained = (userTeam.squad || []).filter((p) => p.retained);
          const nextRetSlab = RETENTION_SLABS[userRetained.length] || 15;
          const retainablePool = acl.auctionPool.filter((p) => !p.soldTo).slice(0, 50);
          retHtml = '<div style="border-bottom:1px solid rgba(255,255,255,0.1);padding-bottom:10px;margin-bottom:10px;">'
            + '<div class="section-title" style="margin-bottom:6px;"><span>Season ' + sNum + ' Retention (Max 4) — ' + userTeam.name + '</span><span class="ser-tba-pill">Retained: ' + userRetained.length + '/4 · RTM: ' + (userTeam.rtmLeft || 0) + '/2</span></div>'
            + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">'
            + '<select id="aclRetainPlayerSel" style="flex:1;min-width:170px;background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:7px;padding:6px;font-size:0.72rem;">'
            + (retainablePool.length ? retainablePool.map((p) => '<option value="' + p.id + '">' + p.name + ' [' + p.countryCode + '] (' + p.role + ')</option>').join("") : '<option value="">No players available</option>')
            + '</select>'
            + '<button class="btn btn-gold btn-sm" id="btnAclRetainPlayer" type="button"' + (userRetained.length >= MAX_RETENTIONS || !retainablePool.length || userTeam.budget < nextRetSlab ? " disabled" : "") + '>Retain #' + (userRetained.length + 1) + ' (' + nextRetSlab + ' Cr)</button>'
            + '</div>'
            + (userRetained.length ? '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px;">' + userRetained.map((p) => '<span class="team-chip abr" style="font-size:0.65rem;">★ ' + p.name + ' (' + formatZed(p.price, true) + ') <button class="chip-x acl-unassign-abr" data-tid="' + userTeam.id + '" data-pid="' + p.id + '" type="button">×</button></span>').join("") + '</div>' : '')
            + '</div>';
        }

        slot.innerHTML = '<div class="card" style="padding:10px;">'
          + retHtml
          + '<div class="section-title" style="margin-bottom:6px;"><span>Manual ABR / Uncapped Assign (' + unassignedAbr.length + ' Unassigned)</span>'
          + '<button class="btn btn-sm" id="btnAclAutoDistAbr" type="button"' + (unassignedAbr.length ? "" : " disabled") + '>Split 3/Team</button></div>'
          + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">'
          + '<select id="aclDistPlayerSel" style="flex:1;min-width:140px;background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:7px;padding:5px;font-size:0.72rem;">'
          + (unassignedAbr.length ? unassignedAbr.map((p) => '<option value="' + p.id + '">' + p.fullName + ' (' + p.role + ')</option>').join("") : '<option value="">All ABR Assigned</option>')
          + '</select>'
          + '<select id="aclDistTeamSel" style="min-width:120px;background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:7px;padding:5px;font-size:0.72rem;">'
          + acl.teams.map((t) => '<option value="' + t.id + '">' + t.name + ' (' + t.squad.length + '/16)</option>').join("")
          + '</select>'
          + '<button class="btn btn-primary btn-sm" id="btnAclAssignOneAbr" type="button"' + (unassignedAbr.length ? "" : " disabled") + '>Assign ABR</button>'
          + '</div></div>';

        const btnRet = document.getElementById("btnAclRetainPlayer");
        if (btnRet) btnRet.onclick = () => {
          const pid = document.getElementById("aclRetainPlayerSel").value;
          const idx = acl.auctionPool.findIndex((x) => x.id === pid);
          if (idx === -1) return;
          const curRet = userTeam.squad.filter((x) => x.retained).length;
          if (curRet >= MAX_RETENTIONS) return showToast("Max 4 Retentions complete!");
          const slab = RETENTION_SLABS[curRet] || 15;
          if (userTeam.budget < slab) return showToast("Purse kam hai!");
          const p = acl.auctionPool.splice(idx, 1)[0];
          if (acl.currentLotId === p.id) acl.currentLotId = null;
          userTeam.budget = roundZed(userTeam.budget - slab);
          userTeam.squad.push({ id: p.id, name: p.name, countryCode: p.countryCode, role: p.role, battingHand: p.battingHand, bowlingStyle: p.bowlingStyle, batSkill: p.batSkill, bowlSkill: p.bowlSkill, age: p.age || 24, price: slab, retained: true });
          resetLot(acl);
          playSoldCheers(false);
          saveState(true); updateMiniPurseBar(); updatePoolStrip(); updateStage(); updateBottomPanel();
          showToast("★ Retained " + p.name + " for " + slab + " Cr ZED!");
        };
        const btnAutoD = document.getElementById("btnAclAutoDistAbr");
        if (btnAutoD) btnAutoD.onclick = () => {
          const toSplit = unassignedAbr.slice(0, 18);
          toSplit.forEach((p, idx) => {
            const tm = acl.teams[idx % acl.teams.length];
            if (tm.squad.length < MAX_SQUAD) {
              tm.squad.push({ id: p.id, name: p.fullName, countryCode: "ABR", role: p.role, battingHand: p.battingHand || "RHB", bowlingStyle: p.bowlingStyle || "None (Non-Bowler)", batSkill: p.batSkill || 75, bowlSkill: p.bowlSkill || 40, age: p.age || 22, price: 0, manualAbr: true });
              const ri = acl.auctionPool.findIndex((x) => x.id === p.id);
              if (ri !== -1) acl.auctionPool.splice(ri, 1);
            }
          });
          resetLot(acl);
          saveState(true); updateMiniPurseBar(); updatePoolStrip(); updateStage(); updateBottomPanel();
          showToast(toSplit.length + " ABR players split across 6 teams!");
        };
        const btnOneA = document.getElementById("btnAclAssignOneAbr");
        if (btnOneA) btnOneA.onclick = () => {
          const pid = document.getElementById("aclDistPlayerSel").value;
          const tid = document.getElementById("aclDistTeamSel").value;
          const p = abrAll.find((x) => x.id === pid);
          const tm = acl.teams.find((x) => x.id === tid);
          if (!p || !tm) return;
          if (tm.squad.length >= MAX_SQUAD) return showToast(tm.name + " squad full (16/16)!");
          tm.squad.push({ id: p.id, name: p.fullName, countryCode: "ABR", role: p.role, battingHand: p.battingHand || "RHB", bowlingStyle: p.bowlingStyle || "None (Non-Bowler)", batSkill: p.batSkill || 75, bowlSkill: p.bowlSkill || 40, age: p.age || 22, price: 0, manualAbr: true });
          const ri = acl.auctionPool.findIndex((x) => x.id === p.id);
          if (ri !== -1) { acl.auctionPool.splice(ri, 1); if (acl.currentLotId === p.id) resetLot(acl); }
          saveState(true); updateMiniPurseBar(); updatePoolStrip(); updateStage(); updateBottomPanel();
          showToast(p.fullName + " assigned to " + tm.name + "!");
        };
        slot.querySelectorAll(".acl-unassign-abr").forEach((b) => {
          b.onclick = () => {
            const tm = acl.teams.find((x) => x.id === b.dataset.tid);
            if (!tm) return;
            const pi = tm.squad.findIndex((x) => x.id === b.dataset.pid);
            if (pi === -1) return;
            const rem = tm.squad.splice(pi, 1)[0];
            if (rem.price > 0) tm.budget = Math.min(INITIAL_PURSE_CR, roundZed(tm.budget + rem.price));
            saveState(true); updateMiniPurseBar(); updateBottomPanel();
            showToast(rem.name + " released (purse refunded)!");
          };
        });
      };

      // Wire shell controls
      document.getElementById("btnAclToggleCheers").onclick = () => {
        cheersSoundOn = !cheersSoundOn;
        if (cheersSoundOn) playSoldCheers(false);
        const btn = document.getElementById("btnAclToggleCheers");
        btn.textContent = cheersSoundOn ? "🔊 Cheers" : "🔇 Muted";
        btn.classList.toggle("btn-green", cheersSoundOn);
      };
      document.getElementById("btnAclOpenShortlist").onclick = () => {
        acl.uiAuctionPanel = "SHORTLIST";
        shortlistDisplayLimit = 50;
        syncBottomTabPills();
        updateBottomPanel();
        const bp = document.getElementById("aclBottomPanelSlot");
        if (bp) bp.scrollIntoView({ behavior: "smooth", block: "nearest" });
      };
      document.getElementById("btnAclFreshS1").onclick = () => startNewSeason(1);
      document.getElementById("btnAclNextSeason").onclick = () => startNewSeason(sNum + 1);

      const qpInp = document.getElementById("aclQuickPickInput");
      if (qpInp) {
        qpInp.oninput = (e) => { quickPickQuery = e.target.value; updateQuickPickResults(); };
      }

      container.querySelectorAll("#aclBottomTabPills .pill").forEach((b) => {
        b.onclick = () => {
          acl.uiAuctionPanel = b.dataset.ap;
          poolDisplayLimit = 36;
          syncBottomTabPills();
          updateBottomPanel();
        };
      });

      // Initial lightweight paint of all 4 slots
      updateMiniPurseBar();
      updatePoolStrip();
      updateStage();
      updateQuickPickResults();
      updateBottomPanel();
      return;
    }

    // ==================== TAB 2: SCHEDULE + EXACT IPL PLAYOFFS ====================
    if (state.activeACLSubTab === "SCHEDULE") {
      const rem = acl.schedule.filter((m) => !m.played);
      const teamName = (id) => acl.teams.find((x) => x.id === id)?.name || id;
      const venueOptionsHTML = (selId) => abrVenues.map((v) => '<option value="' + v.id + '"' + (v.id === selId ? " selected" : "") + '>' + v.name + ' (' + v.city + ')</option>').join("");

      const playoffRows = [];
      const addPO = (label, subNote, rk, m) => {
        if (!m) return;
        const involves = (m.a === acl.userTeamId || m.b === acl.userTeamId);
        playoffRows.push(
          '<div class="ser-fix-row ' + (m.played ? "done" : "next") + ' ko-fix">'
          + '<div style="min-width:0;flex:1;"><span class="gold" style="font-size:0.72rem;font-weight:800;">' + label + '</span> <span class="muted" style="font-size:0.65rem;">(' + subNote + ')</span> · <b>' + teamName(m.a) + ' vs ' + teamName(m.b) + '</b>'
          + (m.played ? ('<div class="green" style="font-size:0.7rem;">' + m.result + '</div>') : ('<div style="margin-top:4px;"><select class="acl-po-ven" data-rk="' + rk + '" style="width:100%;max-width:290px;background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:6px;padding:3px;font-size:0.68rem;">' + venueOptionsHTML(m.venueId) + '</select></div>'))
          + '</div>'
          + (!m.played ? '<div style="display:flex;gap:4px;">' + (involves ? '<button class="btn btn-gold btn-sm acl-po-live" data-rk="' + rk + '" type="button">▶ Play Live</button>' : '<button class="btn btn-sm acl-po-sim" data-rk="' + rk + '" type="button">Sim AI</button>') + '</div>' : '<span class="green" style="font-size:0.7rem;font-weight:800;">Done</span>')
          + '</div>'
        );
      };
      addPO("QUALIFIER 1", "#1 vs #2 · Winner -> Final", "q1", acl.playoffs.q1);
      addPO("ELIMINATOR", "#3 vs #4 · Loser Out", "elim", acl.playoffs.elim);
      addPO("QUALIFIER 2", "Q1 Loser vs Elim Winner", "q2", acl.playoffs.q2);
      addPO("GRAND FINAL", "ACL T10 Championship", "final", acl.playoffs.final);

      const capStrip = (caps.orange || caps.purple)
        ? '<div class="acl-cap-strip">'
          + (caps.orange ? '<span class="acl-cap-pill orange">🧢 Orange Cap: <b>' + caps.orange.name + '</b> (' + caps.orange.runs + ' R)</span>' : '')
          + (caps.purple ? '<span class="acl-cap-pill purple">🟣 Purple Cap: <b>' + caps.purple.name + '</b> (' + caps.purple.wickets + ' W)</span>' : '')
          + '</div>'
        : '';

      container.innerHTML = capStrip
        + '<div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:10px;">'
        + '<button class="btn btn-gold btn-sm" id="btnAclPlayMyNext" type="button">▶ Play My Next Match Live</button>'
        + '<button class="btn btn-primary btn-sm" id="btnAclSimAIOnly" type="button">Sim AI Matches Only (Other Teams)</button>'
        + '</div>'
        + (playoffRows.length ? ('<div class="card" style="padding:10px;margin-bottom:10px;border-color:var(--gold);"><div class="gold" style="font-weight:800;font-size:0.8rem;margin-bottom:6px;">IPL-STYLE ICL 25-OVER PLAYOFFS (Q1 · Eliminator · Q2 · Final)</div><div class="ser-fix-list">' + playoffRows.join("") + '</div></div>') : "")
        + '<div class="muted" style="font-size:0.72rem;margin-bottom:6px;">Season ' + (acl.seasonNumber || 1) + ' · <b>25 Overs/Side (5 ov/bowler)</b> · 30 Home &amp; Away Matches · Aapki team ke saare matches <b>Play Live</b> (Toss → XI &amp; Impact Sub → Match)</div>'
        + '<div class="ser-fix-list">'
        + acl.schedule.map((m, idx) => {
            const involves = (m.a === acl.userTeamId || m.b === acl.userTeamId);
            return '<div class="ser-fix-row ' + (m.played ? "done" : (involves ? "next" : "")) + '">'
              + '<div style="min-width:0;flex:1;">'
              + '<span class="gold" style="font-size:0.7rem;font-weight:800;">' + m.id + ' · ' + m.leg + '</span> · <b>' + teamName(m.a) + ' (H) vs ' + teamName(m.b) + ' (A)</b>'
              + (m.played
                  ? ('<div class="green" style="font-size:0.69rem;">' + m.result + '</div>')
                  : ('<div style="margin-top:4px;"><select class="acl-ven-sel" data-idx="' + idx + '" style="width:100%;max-width:300px;background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:6px;padding:3px 5px;font-size:0.68rem;">' + venueOptionsHTML(m.venueId) + '</select></div>'))
              + '</div>'
              + (!m.played
                  ? '<div style="display:flex;gap:4px;flex-shrink:0;">'
                    + (involves ? '<button class="btn btn-gold btn-sm acl-play-live" data-idx="' + idx + '" type="button">▶ Play Live</button>' : '<button class="btn btn-sm acl-sim-one" data-idx="' + idx + '" type="button">Sim AI</button>')
                    + '</div>'
                  : '<span class="green" style="font-size:0.68rem;font-weight:800;">Done</span>')
              + '</div>';
          }).join("")
        + '</div>';

      container.querySelectorAll(".acl-ven-sel").forEach((sel) => {
        sel.onchange = (e) => { acl.schedule[Number(sel.dataset.idx)].venueId = e.target.value; saveState(false); };
      });
      container.querySelectorAll(".acl-po-ven").forEach((sel) => {
        sel.onchange = (e) => { acl.playoffs[sel.dataset.rk].venueId = e.target.value; saveState(false); };
      });
      container.querySelectorAll(".acl-play-live").forEach((btn) => {
        btn.onclick = () => launchACLLiveMatch({ isPlayoff: false, matchIdx: Number(btn.dataset.idx) });
      });
      container.querySelectorAll(".acl-po-live").forEach((btn) => {
        btn.onclick = () => launchACLLiveMatch({ isPlayoff: true, roundKey: btn.dataset.rk });
      });
      const simOne = (m, isPO, rk) => {
        const tA = acl.teams.find((x) => x.id === m.a);
        const tB = acl.teams.find((x) => x.id === m.b);
        const st = state.stadiums.find((s) => s.id === m.venueId) || abrVenues[0] || state.stadiums[0];
        const res = HQ.MatchEngine.simulateMatch({
          format: "T25",
          teamA: { code: tA.id, name: tA.name }, teamB: { code: tB.id, name: tB.name },
          squadA: buildACLMatchSquad(tA, state), squadB: buildACLMatchSquad(tB, state), stadium: st,
          difficulty: state.matchDifficulty || "MEDIUM"
        });
        recordACLMatchResult(acl, m, res, isPO, rk, state);
        saveState(true); rerender();
        showToast(res.summary);
      };
      container.querySelectorAll(".acl-sim-one").forEach((btn) => {
        btn.onclick = () => simOne(acl.schedule[Number(btn.dataset.idx)], false, "");
      });
      container.querySelectorAll(".acl-po-sim").forEach((btn) => {
        btn.onclick = () => simOne(acl.playoffs[btn.dataset.rk], true, btn.dataset.rk);
      });
      document.getElementById("btnAclPlayMyNext").onclick = () => {
        const myIdx = acl.schedule.findIndex((m) => !m.played && (m.a === acl.userTeamId || m.b === acl.userTeamId));
        if (myIdx !== -1) {
          launchACLLiveMatch({ isPlayoff: false, matchIdx: myIdx });
        } else {
          showToast("Aapki team ke saare league matches ho chuke! Playoffs check karein.");
        }
      };
      document.getElementById("btnAclSimAIOnly").onclick = () => {
        let cnt = 0;
        acl.schedule.forEach((m) => {
          if (m.played || m.a === acl.userTeamId || m.b === acl.userTeamId) return;
          const tA = acl.teams.find((x) => x.id === m.a);
          const tB = acl.teams.find((x) => x.id === m.b);
          const st = state.stadiums.find((s) => s.id === m.venueId) || abrVenues[0];
          const res = HQ.MatchEngine.simulateMatch({
            format: "T25",
            teamA: { code: tA.id, name: tA.name }, teamB: { code: tB.id, name: tB.name },
            squadA: buildACLMatchSquad(tA, state), squadB: buildACLMatchSquad(tB, state), stadium: st,
            difficulty: state.matchDifficulty || "MEDIUM"
          });
          recordACLMatchResult(acl, m, res, false, "", state);
          cnt++;
        });
        saveState(true); rerender();
        showToast(cnt + " AI-only matches simulated! Aapke saare matches Play Live ke liye safe hain.");
      };
      return;
    }


    // ==================== TAB: ACL SQUAD CAPTAIN / VICE-CAPTAIN, MENTOR & 8 LEGENDARY STAFF ====================
    if (state.activeACLSubTab === "STAFF") {
      const selTid = acl.uiStaffViewTeam || acl.userTeamId || "ACL1";
      const tm = acl.teams.find((x) => x.id === selTid) || acl.teams[0];
      const tmIdx = Math.max(0, acl.teams.indexOf(tm));
      const sNum = acl.seasonNumber || 1;
      ensureTeamLeadershipAndStaff(tm, tmIdx, sNum);

      const capObj = (tm.squad || []).find((p) => p.id === tm.captainId) || null;
      const vcObj  = (tm.squad || []).find((p) => p.id === tm.viceCaptainId) || null;
      const roles = getCoachRolesCatalog();

      const teamOpts = acl.teams.map((t) => '<option value="' + t.id + '"' + (t.id === tm.id ? " selected" : "") + '>' + t.name + (t.id === acl.userTeamId ? " (YOUR TEAM)" : "") + ' (' + t.squad.length + '/16)</option>').join("");
      const sqOpts = (selPid) => '<option value="">-- Select Player --</option>'
        + (tm.squad || []).map((p) => '<option value="' + p.id + '"' + (p.id === selPid ? " selected" : "") + '>' + p.name + ' [' + p.countryCode + ' · ' + p.role + ']</option>').join("");

      const leadershipCard = '<div class="card" style="padding:11px;margin-bottom:10px;border-color:rgba(234,179,8,0.5);">'
        + '<div class="section-title" style="margin-bottom:8px;">'
        + '<span>ACL Franchise Captain, Vice-Captain, Mentor &amp; Staff</span>'
        + '<select id="aclStaffTeamSel" style="background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:7px;padding:5px 9px;font-size:0.74rem;">' + teamOpts + '</select>'
        + '</div>'
        + '<div class="row-2" style="margin-bottom:10px;">'
        + '<div class="field" style="margin:0;"><label>⭐ Captain [C] — ' + tm.name + '</label>'
        + '<select id="aclCaptainSel" style="width:100%;background:#050e1c;color:#facc15;font-weight:800;border:1px solid rgba(234,179,8,0.5);border-radius:7px;padding:6px;">' + sqOpts(tm.captainId) + '</select></div>'
        + '<div class="field" style="margin:0;"><label>🔷 Vice-Captain [VC] — ' + tm.name + '</label>'
        + '<select id="aclViceCaptainSel" style="width:100%;background:#050e1c;color:#93c5fd;font-weight:800;border:1px solid rgba(56,189,248,0.5);border-radius:7px;padding:6px;">' + sqOpts(tm.viceCaptainId) + '</select></div>'
        + '</div>'
        + '<div class="muted" style="font-size:0.71rem;margin-bottom:8px;">Active Leaders: <b class="gold">C: ' + (capObj ? capObj.name : "Not Set") + '</b> · <b class="blue">VC: ' + (vcObj ? vcObj.name : "Not Set") + '</b> · Purse Left: <b class="green">' + formatZed(tm.budget) + '</b></div>'
        + '<div class="table-wrap" style="max-height:230px;overflow-y:auto;"><table class="sq-list-table">'
        + '<thead><tr><th>#</th><th>Squad Player</th><th>Role</th><th>BAT/BWL</th><th>Price</th><th>C / VC / ⇄ / 🗑</th></tr></thead><tbody>'
        + ((tm.squad || []).length
            ? tm.squad.map((p, idx) => {
                const isC = tm.captainId === p.id;
                const isVC = tm.viceCaptainId === p.id;
                const fImg = HQ.Flags ? HQ.Flags.flagImgHTML(p.countryCode, 14) : "";
                return '<tr class="' + (isC ? "host-row" : "") + '"><td>' + (idx + 1) + '</td>'
                  + '<td>' + fImg + ' <b>' + p.name + '</b>' + (isC ? ' <span class="gold">[C]</span>' : isVC ? ' <span class="blue">[VC]</span>' : '') + '</td>'
                  + '<td class="muted">' + p.role + '</td>'
                  + '<td><b>' + (p.batSkill || 70) + '</b>/' + (p.bowlSkill || 35) + '</td>'
                  + '<td class="gold">' + (p.price ? formatZed(p.price, true) : "ABR") + '</td>'
                  + '<td><div style="display:flex;gap:4px;flex-wrap:wrap;">'
                  + '<button type="button" class="lc-mini-btn ' + (isC ? "on" : "") + ' acl-set-c-btn" data-pid="' + p.id + '">C</button>'
                  + '<button type="button" class="lc-mini-btn ' + (isVC ? "on" : "") + ' acl-set-vc-btn" data-pid="' + p.id + '">VC</button>'
                  + '<button type="button" class="acl-sq-act-btn tr acl-open-transfer" data-tid="' + tm.id + '" data-pid="' + p.id + '" title="Transfer / Swap">⇄</button>'
                  + '<button type="button" class="acl-sq-act-btn del acl-open-remove" data-tid="' + tm.id + '" data-pid="' + p.id + '" title="Remove / Delete">🗑</button>'
                  + '</div></td></tr>';
              }).join("")
            : '<tr><td colspan="6" class="muted" style="text-align:center;padding:12px;">Pehle Auction tab me is team ke liye players kharidein — phir Captain [C] aur Vice-Captain [VC] set karein!</td></tr>')
        + '</tbody></table></div></div>';

      const staffCardsHtml = '<div class="card" style="padding:11px;border-color:rgba(16,185,129,0.4);">'
        + '<div class="section-title" style="margin-bottom:8px;">'
        + '<span>' + tm.name + ' — Mentor, Coaching Staff &amp; Physio (8 Roles × 5 Legends · 1 Season)</span>'
        + '<span class="ser-tba-pill">Season ' + sNum + ' (1-Year Pact)</span>'
        + '</div>'
        + '<div class="ach-grid">'
        + roles.map((role) => {
            const c = tm.staff && tm.staff[role.key];
            const isAct = c && c.status === "ACTIVE";
            const fImg = (c && c.country && HQ.Flags) ? HQ.Flags.flagImgHTML(c.country, 15) : "";
            const candOpts = role.candidates.map((cand, ci) =>
              '<option value="' + ci + '"' + (c && c.name === cand.name ? " selected" : "") + '>' + cand.name + ' [' + cand.country + '] · ' + cand.salaryCr + ' Cr</option>'
            ).join("");
            return '<div class="ach-card ' + (isAct ? "unlocked" : "") + '">'
              + '<div class="ach-head"><span class="ach-cat">' + role.icon + ' ' + role.title + '</span><span class="fmt-pill-tag ' + (isAct ? "T20I" : "ODI") + '" style="font-size:0.56rem;">' + (isAct ? ("ACTIVE S" + sNum) : "VACANT") + '</span></div>'
              + '<b style="font-size:0.84rem;display:flex;align-items:center;gap:5px;margin-top:4px;">' + fImg + ' <span>' + (c ? c.name : "Vacant") + '</span></b>'
              + '<div class="muted" style="font-size:0.66rem;margin:2px 0 5px;">' + (c ? (c.spec + ' · Rtg <b>' + c.rating + '</b> · <b class="gold">' + c.salaryCr + ' Cr ZED</b>') : "Select a legend") + '</div>'
              + '<div class="green" style="font-size:0.64rem;font-weight:700;margin-bottom:6px;">' + role.bonusDesc + '</div>'
              + '<select class="acl-staff-cand-sel" data-rk="' + role.key + '" style="width:100%;background:#050e1c;color:#fff;border:1px solid var(--border);border-radius:6px;padding:4px 6px;font-size:0.68rem;margin-bottom:6px;">' + candOpts + '</select>'
              + '<div style="display:flex;gap:5px;">'
              + '<button type="button" class="btn btn-gold btn-sm acl-staff-sign-btn" data-rk="' + role.key + '" style="flex:1;">Assign / Switch</button>'
              + '<button type="button" class="btn btn-sm acl-staff-ren-btn" data-rk="' + role.key + '" title="Rename">✏️</button>'
              + '</div></div>';
          }).join("")
        + '</div></div>';

      container.innerHTML = leadershipCard + staffCardsHtml;

      document.getElementById("aclStaffTeamSel").onchange = (e) => {
        acl.uiStaffViewTeam = e.target.value;
        rerender();
      };
      document.getElementById("aclCaptainSel").onchange = (e) => {
        if (e.target.value) setTeamCaptain(acl, tm.id, e.target.value);
        else tm.captainId = null;
        saveState(true); rerender();
        showToast(tm.name + " Captain updated!");
      };
      document.getElementById("aclViceCaptainSel").onchange = (e) => {
        if (e.target.value) setTeamViceCaptain(acl, tm.id, e.target.value);
        else tm.viceCaptainId = null;
        saveState(true); rerender();
        showToast(tm.name + " Vice-Captain updated!");
      };
      container.querySelectorAll(".acl-set-c-btn").forEach((b) => {
        b.onclick = () => { setTeamCaptain(acl, tm.id, b.dataset.pid); saveState(true); rerender(); showToast(tm.name + " Captain [C] set!"); };
      });
      container.querySelectorAll(".acl-set-vc-btn").forEach((b) => {
        b.onclick = () => { setTeamViceCaptain(acl, tm.id, b.dataset.pid); saveState(true); rerender(); showToast(tm.name + " Vice-Captain [VC] set!"); };
      });
      container.querySelectorAll(".acl-open-transfer").forEach((b) => {
        b.onclick = () => openPlayerActionModal({ acl, teamId: b.dataset.tid, playerId: b.dataset.pid, initialMode: "TRANSFER", saveState, showToast, onDone: rerender });
      });
      container.querySelectorAll(".acl-open-remove").forEach((b) => {
        b.onclick = () => openPlayerActionModal({ acl, teamId: b.dataset.tid, playerId: b.dataset.pid, initialMode: "REMOVE", saveState, showToast, onDone: rerender });
      });
      container.querySelectorAll(".acl-staff-sign-btn").forEach((b) => {
        b.onclick = () => {
          const rk = b.dataset.rk;
          const role = roles.find((r) => r.key === rk);
          const sel = container.querySelector('.acl-staff-cand-sel[data-rk="' + rk + '"]');
          const ci = Number(sel ? sel.value : 0);
          if (role && HQ.ContractsModule && HQ.ContractsModule.makeStaffRecord) {
            tm.staff[rk] = HQ.ContractsModule.makeStaffRecord(role, ci, sNum);
            saveState(true); rerender();
            showToast(tm.name + " " + role.title + ": " + tm.staff[rk].name + " appointed!");
          }
        };
      });
      container.querySelectorAll(".acl-staff-ren-btn").forEach((b) => {
        b.onclick = () => {
          const rk = b.dataset.rk;
          const c = tm.staff && tm.staff[rk];
          if (!c) return;
          const modal = document.getElementById("renameVenueModal");
          if (!modal) return;
          document.getElementById("renameVenueModalTitle").textContent = "Rename " + tm.name + " " + c.roleTitle;
          document.getElementById("renameVenueNameInput").value = c.name;
          document.getElementById("renameVenueCityInput").value = c.spec || c.roleTitle;
          modal.dataset.mode = "ACL_COACH_RENAME";
          modal.dataset.targetId = tm.id + "|" + rk;
          modal.classList.add("open");
        };
      });
      return;
    }

    // ==================== TAB 3: POINTS TABLE & SQUADS ====================
    if (state.activeACLSubTab === "TABLE") {
      const sorted = [...acl.table].sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
      container.innerHTML = '<div class="table-wrap"><table><thead><tr><th>#</th><th>Team</th><th>Zone</th><th>P</th><th>W</th><th>L</th><th>Pts</th><th>NRR</th><th>Rename</th></tr></thead><tbody>'
        + sorted.map((t, i) => {
            const zTag = i < 2 ? '<span class="gold" style="font-size:0.65rem;font-weight:800;">Q1</span>' : (i < 4 ? '<span class="green" style="font-size:0.65rem;font-weight:800;">ELIM</span>' : '<span class="muted">-</span>');
            return '<tr class="' + (i < 4 ? "qual-row" : "") + (t.id === acl.userTeamId ? " host-row" : "") + '"><td><b>#' + (i + 1) + '</b></td><td><b>' + t.name + '</b></td><td>' + zTag + '</td><td>' + t.p + '</td><td>' + t.w + '</td><td>' + t.l + '</td><td><b class="gold">' + t.pts + '</b></td><td>' + (t.nrr >= 0 ? "+" : "") + t.nrr.toFixed(2) + '</td><td><button class="btn btn-sm acl-ren-btn" data-tid="' + t.id + '" type="button">Edit</button></td></tr>';
          }).join("")
        + '</tbody></table></div>'
        + '<div class="section-title" style="margin-top:12px;"><span>6 Franchise Squads (16 Max · ⇄ Transfer · 🗑 Remove/Delete)</span></div>'
        + '<div class="row-2">'
        + acl.teams.map((t) => {
            const ment = (t.staff && t.staff.mentor) ? t.staff.mentor.name : "-";
            const hc = (t.staff && t.staff.headCoach) ? t.staff.headCoach.name : "-";
            return '<div class="card" style="padding:9px;margin:0;"><b class="gold">' + t.name + '</b> <span class="muted" style="font-size:0.7rem;">(' + t.region + ' · Purse ' + formatZed(t.budget, true) + ' ZED · Sq ' + t.squad.length + '/16 · OS ' + countOverseas(t) + ')</span>'
              + '<div class="muted" style="font-size:0.66rem;margin-top:2px;">👑 Mentor: <b style="color:#fef08a;">' + ment + '</b> · 🎯 Head Coach: <b>' + hc + '</b></div>'
              + '<div style="margin-top:5px;max-height:210px;overflow-y:auto;display:flex;flex-direction:column;gap:3px;">'
              + (t.squad.length ? t.squad.map((p, idx) => {
                  const badge = p.retained ? "★" : p.viaRtm ? "⚡" : p.viaTransfer ? "⇄" : "";
                  const cTag = t.captainId === p.id ? ' <span class="gold">[C]</span>' : t.viceCaptainId === p.id ? ' <span class="blue">[VC]</span>' : '';
                  return '<div class="acl-sq-item-row">'
                    + '<span class="acl-sq-name"><span class="muted">' + (idx + 1) + '.</span> <b>' + badge + p.name + '</b>' + cTag + ' <span class="muted">[' + p.countryCode + ']</span></span>'
                    + '<span class="acl-sq-right">'
                    + '<span class="gold" style="font-size:0.65rem;font-weight:700;">' + (p.price ? formatZed(p.price, true) : "ABR") + '</span>'
                    + '<button type="button" class="acl-sq-act-btn tr acl-open-transfer" data-tid="' + t.id + '" data-pid="' + p.id + '" title="Transfer / Swap">⇄</button>'
                    + '<button type="button" class="acl-sq-act-btn del acl-open-remove" data-tid="' + t.id + '" data-pid="' + p.id + '" title="Remove / Delete">🗑</button>'
                    + '</span></div>';
                }).join("") : '<div class="muted" style="font-size:0.68rem;">No players bought yet</div>')
              + '</div></div>';
          }).join("")
        + '</div>'
        + ((Array.isArray(acl.transfersLog) && acl.transfersLog.length)
            ? '<div class="card" style="padding:10px;margin-top:10px;"><div class="section-title" style="margin-bottom:5px;"><span>Recent Transfers, Releases &amp; Deletions</span></div>'
              + '<div style="max-height:130px;overflow-y:auto;display:flex;flex-direction:column;gap:3px;">'
              + acl.transfersLog.slice(0, 15).map((tr) => '<div class="comm-line" style="font-size:0.69rem;">'
                  + '<b>' + tr.type + '</b> · ' + tr.player + ' <span class="muted">(' + tr.fromTeam + ' → ' + tr.toTeam + ')</span>'
                  + (tr.fee > 0 ? (' · <b class="gold">' + formatZed(tr.fee, true) + '</b>') : '')
                  + '</div>').join("")
              + '</div></div>'
            : '');
      bindRenameButtons(container, acl, saveState, showToast, rerender);
      container.querySelectorAll(".acl-open-transfer").forEach((b) => {
        b.onclick = () => openPlayerActionModal({ acl, teamId: b.dataset.tid, playerId: b.dataset.pid, initialMode: "TRANSFER", saveState, showToast, onDone: rerender });
      });
      container.querySelectorAll(".acl-open-remove").forEach((b) => {
        b.onclick = () => openPlayerActionModal({ acl, teamId: b.dataset.tid, playerId: b.dataset.pid, initialMode: "REMOVE", saveState, showToast, onDone: rerender });
      });
      return;
    }

    // ==================== TAB 4: IPL SEASON AWARDS & CAPS ====================
    const psList = Object.values(acl.records.playerStats || {});
    const orangeList = [...psList].filter((x) => x.runs > 0).sort((a, b) => b.runs - a.runs || a.balls - b.balls).slice(0, 8);
    const purpleList = [...psList].filter((x) => x.wickets > 0).sort((a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded).slice(0, 8);
    const mvpList = [...psList].filter((x) => x.mvpPts > 0).sort((a, b) => b.mvpPts - a.mvpPts).slice(0, 8);
    const strikerList = [...psList].filter((x) => x.balls >= 12).map((x) => ({ ...x, sr: (x.runs / x.balls) * 100 })).sort((a, b) => b.sr - a.sr).slice(0, 6);
    const sixesList = [...psList].filter((x) => x.sixes > 0).sort((a, b) => b.sixes - a.sixes).slice(0, 6);
    const emerging = [...psList].filter((x) => x.countryCode === "ABR" && x.mvpPts > 0).sort((a, b) => b.mvpPts - a.mvpPts)[0] || null;
    const fpList = Object.values(acl.records.fairPlay || {}).map((x) => ({ ...x, avg: x.matches > 0 ? (x.totalPts / x.matches) : 0 })).sort((a, b) => b.avg - a.avg);

    container.innerHTML = '<div class="kpi-grid">'
      + '<div class="kpi-box"><div class="k-label">Champions</div><div class="k-val gold" style="font-size:0.88rem;">' + (acl.records.champions.length ? acl.records.champions[0] : "None Yet") + '</div></div>'
      + '<div class="kpi-box" style="border-color:#f97316;"><div class="k-label">🧢 Orange Cap</div><div class="k-val" style="color:#fb923c;font-size:0.86rem;">' + (caps.orange ? (caps.orange.name + ' (' + caps.orange.runs + ')') : "Play Matches") + '</div></div>'
      + '<div class="kpi-box" style="border-color:#a855f7;"><div class="k-label">🟣 Purple Cap</div><div class="k-val" style="color:#c084fc;font-size:0.86rem;">' + (caps.purple ? (caps.purple.name + ' (' + caps.purple.wickets + 'W)') : "Play Matches") + '</div></div>'
      + '<div class="kpi-box" style="border-color:var(--gold);"><div class="k-label">🏆 MVP Leader</div><div class="k-val gold" style="font-size:0.86rem;">' + (caps.mvp ? (caps.mvp.name + ' (' + caps.mvp.mvpPts + ' pts)') : "Play Matches") + '</div></div>'
      + '<div class="kpi-box"><div class="k-label">🌟 Emerging Player</div><div class="k-val green" style="font-size:0.84rem;">' + (emerging ? (emerging.name + ' (' + emerging.mvpPts + 'p)') : "ABR Youth") + '</div></div>'
      + '<div class="kpi-box"><div class="k-label">Highest T10 Score</div><div class="k-val" style="font-size:0.86rem;">' + acl.records.highestTeamScore + '</div></div>'
      + '</div>'
      + '<div class="row-2" style="margin-bottom:10px;">'
      + '<div class="table-wrap"><div style="color:#fb923c;font-size:0.78rem;font-weight:800;margin-bottom:4px;">🧢 Orange Cap Race (Most Runs)</div><table><thead><tr><th>Player</th><th>Team</th><th>Runs</th><th>SR</th></tr></thead><tbody>' + (orangeList.length ? orangeList.map((x) => '<tr><td><b>' + x.name + '</b></td><td class="muted">' + x.teamName + '</td><td class="gold"><b>' + x.runs + '</b></td><td>' + (x.balls > 0 ? ((x.runs / x.balls) * 100).toFixed(1) : "0.0") + '</td></tr>').join("") : '<tr><td colspan="4" class="muted">Play ACL matches</td></tr>') + '</tbody></table></div>'
      + '<div class="table-wrap"><div style="color:#c084fc;font-size:0.78rem;font-weight:800;margin-bottom:4px;">🟣 Purple Cap Race (Most Wickets)</div><table><thead><tr><th>Player</th><th>Team</th><th>Wkts</th><th>Econ</th></tr></thead><tbody>' + (purpleList.length ? purpleList.map((x) => '<tr><td><b>' + x.name + '</b></td><td class="muted">' + x.teamName + '</td><td class="gold"><b>' + x.wickets + '</b></td><td>' + (x.bowlBalls > 0 ? (x.runsConceded / (x.bowlBalls / 6)).toFixed(2) : "0.00") + '</td></tr>').join("") : '<tr><td colspan="4" class="muted">Play ACL matches</td></tr>') + '</tbody></table></div>'
      + '</div>'
      + '<div class="row-2" style="margin-bottom:10px;">'
      + '<div class="table-wrap"><div class="gold" style="font-size:0.78rem;font-weight:800;margin-bottom:4px;">🏆 Most Valuable Player (MVP)</div><table><thead><tr><th>Player</th><th>R / W</th><th>4s/6s</th><th>Pts</th></tr></thead><tbody>' + (mvpList.length ? mvpList.map((x) => '<tr><td><b>' + x.name + '</b></td><td>' + x.runs + '/' + x.wickets + '</td><td>' + x.fours + '/' + x.sixes + '</td><td class="gold"><b>' + x.mvpPts + '</b></td></tr>').join("") : '<tr><td colspan="4" class="muted">Play ACL matches</td></tr>') + '</tbody></table></div>'
      + '<div class="table-wrap"><div class="green" style="font-size:0.78rem;font-weight:800;margin-bottom:4px;">⚡ Super Striker &amp; 💥 Most Sixes</div><table><thead><tr><th>Player</th><th>6s</th><th>Runs (B)</th><th>SR</th></tr></thead><tbody>' + ((strikerList.length ? strikerList : sixesList).length ? (strikerList.length ? strikerList : sixesList).map((x) => '<tr><td><b>' + x.name + '</b></td><td class="gold"><b>' + x.sixes + '</b></td><td>' + x.runs + ' (' + x.balls + ')</td><td class="green"><b>' + (x.balls > 0 ? ((x.runs / x.balls) * 100).toFixed(1) : "0.0") + '</b></td></tr>').join("") : '<tr><td colspan="4" class="muted">Play ACL matches</td></tr>') + '</tbody></table></div>'
      + '</div>'
      + '<div class="table-wrap"><div class="blue" style="font-size:0.78rem;font-weight:800;margin-bottom:4px;">🤝 Fair Play Award Standings</div><table><thead><tr><th>#</th><th>Team</th><th>Matches</th><th>Avg Fair Play Score</th></tr></thead><tbody>'
      + (fpList.length ? fpList.map((x, i) => '<tr><td>#' + (i + 1) + '</td><td><b>' + x.name + '</b></td><td>' + x.matches + '</td><td class="green"><b>' + x.avg.toFixed(2) + ' / 10</b></td></tr>').join("") : '<tr><td colspan="4" class="muted">Play ACL matches</td></tr>') + '</tbody></table></div>';
  }

  function bindRenameButtons(container, acl, saveState, showToast, rerender) {
    container.querySelectorAll(".acl-ren-btn").forEach((btn) => {
      btn.onclick = () => {
        const tm = acl.teams.find((x) => x.id === btn.dataset.tid);
        if (!tm) return;
        const modal = document.getElementById("renameVenueModal");
        if (!modal) return;
        document.getElementById("renameVenueModalTitle").textContent = "Rename ACL Team (" + tm.region + ")";
        document.getElementById("renameVenueNameInput").value = tm.name;
        document.getElementById("renameVenueCityInput").value = tm.city || tm.region;
        modal.dataset.mode = "ACL_TEAM";
        modal.dataset.targetId = tm.id;
        modal.classList.add("open");
      };
    });
  }

  window.AbristanHQ.ACLModule = {
    ZED_TO_INR,
    INITIAL_PURSE_CR,
    MAX_SQUAD,
    MIN_SQUAD,
    formatZed,
    formatInrFromZed,
    playSoldCheers,
    getSeasonCapHolders,
    switchToPool,
    skipCurrentPool,
    skipSinglePlayerForLater,
    pickPlayerForAuction,
    makeSixTeamACL,
    buildPool,
    ensureSixTeamACL,
    syncTeamRename,
    setTeamCaptain,
    setTeamViceCaptain,
    renameAclTeamStaff,
    removeSquadPlayer,
    transferSquadPlayer,
    openPlayerActionModal,
    buildACLFullSquad,
    buildACLMatchSquad,
    recordACLMatchResult,
    render
  };
})();
