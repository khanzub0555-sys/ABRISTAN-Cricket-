// File: match-engine.js
// Multi-Format Live Cricket Engine (T10, T20I, ODI, 5-Day TEST) with RHB/LHB 12-Shot Selector,
// Per-Bowler Variations Selector, Saved Shot Map & Bowler Pitch Map, DRS, Super Over & DLS.

window.MatchEngine = (() => {
  let match = null;
  let subTab = 'live';
  let isAnimating = false;

  const tactics = {
    batIntent: 'BALANCED',
    selectedShotId: 'AUTO',
    selectedVarId: 1,
    bowlLength: 'GOOD',
    bowlLine: 'OFF',
    field: 'BALANCED',
    speed: 1.0
  };

  function getFormatOvers(format) {
    if (format === 'T10') return 10;
    if (format === 'T20I') return 20;
    if (format === 'ODI') return 50;
    if (format === 'TEST') return 90;
    return 20;
  }

  function pickPlayingXI(players, teamId, isAcl) {
    const pool = players.filter(p => !p.retired && p.injuredMatches <= 0 && (isAcl ? p.aclTeam === teamId : p.country === teamId));
    const fullPool = pool.length >= 11 ? pool : players.filter(p => !p.retired && (isAcl ? p.aclTeam === teamId : p.country === teamId));
    const sorted = [...fullPool].sort((a, b) => (b.ovr + b.form * 0.15 + b.stamina * 0.1) - (a.ovr + a.form * 0.15 + a.stamina * 0.1));
    return sorted.slice(0, 11).map(p => window.GameData.assignDefaultSkills(p));
  }

  function buildInnings(batTeam, bowlTeam, batXI, bowlXI, maxOvers, target) {
    const batStats = {};
    batXI.forEach((p, idx) => {
      batStats[p.id] = {
        runs: 0, balls: 0, fours: 0, sixes: 0,
        out: false, batted: idx < 2, onCrease: idx < 2, dismissal: '', fiftyAlerted: false, hundredAlerted: false
      };
    });

    const bowlCandidates = [...bowlXI].sort((a, b) => b.bowl - a.bowl).slice(0, 6);
    const bowlStats = {};
    bowlXI.forEach(p => {
      bowlStats[p.id] = { balls: 0, runs: 0, wickets: 0, maidens: 0, overRunsTemp: 0, fiveAlerted: false };
    });

    return {
      batTeam, bowlTeam, battingOrder: batXI, bowlingOrder: bowlCandidates,
      batStats, bowlStats,
      strikerIdx: 0, nonStrikerIdx: 1, nextBatIdx: 2, bowlerIdx: 0,
      runs: 0, wickets: 0, balls: 0, extras: 0, maxOvers, target: target || null,
      dlsApplied: false, drsLeftBat: 2, drsLeftBowl: 2,
      thisOver: [], overRuns: [], currentOverRuns: 0, currentOverWkts: 0,
      fow: [], partnershipRuns: 0, partnershipAlerted50: false, partnershipAlerted100: false,
      consecutiveWkts: 0, wagonShots: [], pitchMap: [], declared: false
    };
  }

  function startMatchSetup({ format = 'T20I', teamA, teamB, teamAXI, teamBXI, isAcl = false, contextLabel = 'Friendly', onFinish = null }) {
    const pitch = window.GameData.PITCHES[Math.floor(Math.random() * window.GameData.PITCHES.length)];
    const weather = window.GameData.WEATHERS[Math.floor(Math.random() * window.GameData.WEATHERS.length)];
    const stadium = teamA.home || `${teamA.city || teamA.name} Stadium`;

    window._pendingMatchCfg = { format, teamA, teamB, teamAXI, teamBXI, isAcl, contextLabel, pitch, weather, stadium, onFinish };

    const html = `
      <div class="stat-box">
        <div class="stat-label">${contextLabel} • ${format}</div>
        <div class="stat-val" style="font-size:17px;">${teamA.name} vs ${teamB.name}</div>
        <div class="card-sub" style="margin-top:4px;">Venue: ${stadium}</div>
      </div>
      <div class="grid-2">
        <div class="stat-box">
          <div class="stat-label">Pitch Report</div>
          <div style="font-weight:800;color:#facc15;margin-top:3px;">${pitch.name}</div>
          <div class="card-sub" style="margin-top:3px;">${pitch.desc}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">Weather Forecast</div>
          <div style="font-weight:800;color:#38bdf8;margin-top:3px;">${weather.name}</div>
          <div class="card-sub" style="margin-top:3px;">Swing Factor: ${(weather.swing * 100).toFixed(0)}%</div>
        </div>
      </div>
      <div class="card" style="text-align:center;">
        <div class="card-title" style="margin-bottom:8px;">Coin Toss — Call Heads or Tails</div>
        <div class="btn-group" style="justify-content:center;">
          <button class="btn btn-gold" onclick="window.MatchEngine.resolveToss('HEADS')">Call HEADS</button>
          <button class="btn btn-primary" onclick="window.MatchEngine.resolveToss('TAILS')">Call TAILS</button>
        </div>
        <div id="toss-result-area" style="margin-top:10px;"></div>
      </div>
    `;
    window.App.openModal('Pre-Match Toss & Pitch Report', html);
  }

  function resolveToss(call) {
    const cfg = window._pendingMatchCfg;
    if (!cfg) return;
    const coin = Math.random() < 0.5 ? 'HEADS' : 'TAILS';
    const userWon = call === coin;
    const area = document.getElementById('toss-result-area');

    if (userWon) {
      area.innerHTML = `
        <p style="color:#4ade80;font-weight:800;margin-bottom:8px;">It's ${coin}! ${cfg.teamA.name} won the toss!</p>
        <div class="btn-group" style="justify-content:center;">
          <button class="btn btn-success" onclick="window.MatchEngine.launchAfterToss(true)">Elect to BAT First</button>
          <button class="btn btn-primary" onclick="window.MatchEngine.launchAfterToss(false)">Elect to BOWL First</button>
        </div>
      `;
    } else {
      const oppBatsFirst = cfg.pitch.id === 'FLAT' || Math.random() < 0.55;
      area.innerHTML = `
        <p style="color:#facc15;font-weight:800;margin-bottom:8px;">It's ${coin}! ${cfg.teamB.name} won the toss and chose to ${oppBatsFirst ? 'BAT' : 'BOWL'} first.</p>
        <button class="btn btn-primary" onclick="window.MatchEngine.launchAfterToss(${!oppBatsFirst})">Start 2D Match</button>
      `;
    }
  }

  function launchAfterToss(userBatsFirst) {
    const cfg = window._pendingMatchCfg;
    if (!cfg) return;
    window.App.closeModal();

    const maxOvers = getFormatOvers(cfg.format);
    const batTeam = userBatsFirst ? cfg.teamA : cfg.teamB;
    const bowlTeam = userBatsFirst ? cfg.teamB : cfg.teamA;
    const batXI = userBatsFirst ? cfg.teamAXI : cfg.teamBXI;
    const bowlXI = userBatsFirst ? cfg.teamBXI : cfg.teamAXI;

    match = {
      id: 'M_' + Date.now(), format: cfg.format, isAcl: cfg.isAcl,
      contextLabel: cfg.contextLabel, stadium: cfg.stadium, pitch: cfg.pitch, weather: cfg.weather,
      userTeamId: cfg.teamA.id, teamA: cfg.teamA, teamB: cfg.teamB, teamAXI: cfg.teamAXI, teamBXI: cfg.teamBXI,
      maxOvers, innings: [buildInnings(batTeam, bowlTeam, batXI, bowlXI, maxOvers, null)],
      curInnIdx: 0,
      commentary: [`Toss complete at ${cfg.stadium}. ${batTeam.name} will bat first on a ${cfg.pitch.name}.`],
      status: 'LIVE', resultText: '', winnerId: null, pendingDRS: null, superOver: false,
      day: 1, session: 1, onFinish: cfg.onFinish
    };

    tactics.selectedShotId = 'AUTO';
    tactics.selectedVarId = 1;
    subTab = 'live';
    isAnimating = false;
    window.App.openTab('match');
    render();
  }

  function currentInn() { return match ? match.innings[match.curInnIdx] : null; }
  function isUserBatting() { const inn = currentInn(); return inn && inn.batTeam.id === match.userTeamId; }

  function pushComm(text, tag = '') {
    if (!match) return;
    match.commentary.unshift({ text, tag });
    if (match.commentary.length > 50) match.commentary.pop();
  }

  function chooseDeliveryAndShot(inn, striker, bowler, userControlled) {
    window.GameData.assignDefaultSkills(striker);
    window.GameData.assignDefaultSkills(bowler);

    const bowlCatalog = window.GameData.getBowlerVariations(bowler.bowlType);
    const unlockedVars = bowlCatalog.filter(v => bowler.bowlSkills.includes(v.id));
    const safeVars = unlockedVars.length > 0 ? unlockedVars : [bowlCatalog[0]];

    const shotCatalog = window.GameData.getShotCatalog(striker.batHand);
    const unlockedShots = shotCatalog.filter(s => striker.batSkills.includes(s.id));
    const safeShots = unlockedShots.length > 0 ? unlockedShots : [shotCatalog[0]];

    let variation, length, line;
    if (userControlled && !isUserBatting()) {
      variation = safeVars.find(v => v.id === tactics.selectedVarId) || safeVars[0];
      length = tactics.bowlLength || variation.defLen || 'GOOD';
      line = tactics.bowlLine || 'OFF';
    } else {
      variation = safeVars[Math.floor(Math.random() * safeVars.length)];
      length = Math.random() < 0.7 ? variation.defLen : window.GameData.PITCH_LENGTHS[Math.floor(Math.random() * 4)].id;
      line = window.GameData.PITCH_LINES[Math.floor(Math.random() * 3)].id;
    }

    let shot;
    if (userControlled && isUserBatting() && tactics.selectedShotId !== 'AUTO') {
      shot = safeShots.find(s => s.id === tactics.selectedShotId) || safeShots[0];
    } else {
      const matching = safeShots.filter(s => s.bestLen.includes(length) || s.bestType.includes(bowler.bowlType));
      const pool = matching.length > 0 && Math.random() < 0.78 ? matching : safeShots;
      shot = pool[Math.floor(Math.random() * pool.length)];
    }

    return { variation, length, line, shot };
  }

  function computeBallOutcome(inn, striker, bowler, userControlled) {
    const { variation, length, line, shot } = chooseDeliveryAndShot(inn, striker, bowler, userControlled);
    const pitch = match.pitch;
    const weather = match.weather;
    const isPace = bowler.bowlType === 'FAST' || bowler.bowlType === 'MEDIUM';
    const pitchBowlFactor = isPace ? pitch.paceMod : pitch.spinMod;
    const dayWear = match.format === 'TEST' ? 1 + (match.day - 1) * 0.05 : 1;

    const batSkill = striker.bat * (0.85 + striker.form / 300) * pitch.batMod;
    const bowlSkill = bowler.bowl * (0.85 + bowler.form / 300) * (0.88 + bowler.stamina / 400) * pitchBowlFactor * weather.swing * dayWear;
    const edge = (batSkill - bowlSkill) / 140;

    let shotMatchMod = 1.0;
    let riskMatchMod = 1.0;
    if (shot.bestLen.includes(length)) { shotMatchMod += 0.16; riskMatchMod -= 0.12; }
    if (shot.bestType.includes(bowler.bowlType)) { shotMatchMod += 0.10; }
    if ((shot.id === 6 || shot.id === 7 || shot.id === 12) && length === 'YORKER') {
      shotMatchMod -= 0.25; riskMatchMod += 0.45;
    }
    if ((shot.id === 8 || shot.id === 9) && bowler.bowlType === 'FAST' && length === 'SHORT') {
      shotMatchMod -= 0.20; riskMatchMod += 0.35;
    }

    let agg = shot.power * shotMatchMod * variation.econMod;
    let wktRisk = shot.risk * riskMatchMod * variation.wktMod;

    if (isUserBatting()) {
      if (tactics.batIntent === 'DEFEND') { agg *= 0.56; wktRisk *= 0.52; }
      else if (tactics.batIntent === 'ATTACK') { agg *= 1.28; wktRisk *= 1.26; }
      else if (tactics.batIntent === 'SLOG') { agg *= 1.56; wktRisk *= 1.65; }
    } else {
      const formatAgg = match.format === 'T10' ? 1.32 : (match.format === 'T20I' ? 1.10 : (match.format === 'TEST' ? 0.72 : 0.96));
      agg *= formatAgg;
      if (tactics.field === 'ATTACKING') { agg *= 1.08; wktRisk *= 1.16; }
      else if (tactics.field === 'DEFENSIVE') { agg *= 0.85; wktRisk *= 0.84; }
    }

    if (Math.random() < 0.036) {
      return { extra: Math.random() < 0.7 ? 'WD' : 'NB', outcome: 1, wicketType: '', closeCall: false, variation, length, line, shot };
    }

    const baseWkt = match.format === 'T10' ? 0.065 : (match.format === 'T20I' ? 0.054 : (match.format === 'ODI' ? 0.038 : 0.028));
    const pWkt = Math.max(0.015, Math.min(0.24, baseWkt * wktRisk * (1 - edge * 0.85)));

    const roll = Math.random();
    if (roll < pWkt) {
      const wRoll = Math.random();
      let wType = 'Caught', closeCall = false;
      if (length === 'YORKER' && wRoll < 0.55) { wType = wRoll < 0.35 ? 'Bowled' : 'LBW'; closeCall = wType === 'LBW'; }
      else if (wRoll < 0.24) wType = 'Bowled';
      else if (wRoll < 0.42) { wType = 'LBW'; closeCall = true; }
      else if (wRoll < 0.50) wType = 'Run Out';
      else { wType = 'Caught'; closeCall = Math.random() < 0.35; }
      return { extra: null, outcome: 'W', wicketType: wType, closeCall, variation, length, line, shot };
    }

    const r = Math.random();
    const loftSixBoost = shot.loft ? 1.28 : 0.75;
    const pSix = Math.max(0.01, Math.min(0.24, (match.format === 'TEST' ? 0.014 : 0.062) * agg * loftSixBoost * (1 + edge)));
    const pFour = Math.max(0.04, Math.min(0.30, 0.135 * agg * (1 + edge * 0.8)));
    const pThree = 0.024, pTwo = 0.095, pOne = 0.34;

    let outcome = 0;
    if (r < pSix) outcome = 6;
    else if (r < pSix + pFour) outcome = 4;
    else if (r < pSix + pFour + pThree) outcome = 3;
    else if (r < pSix + pFour + pThree + pTwo) outcome = 2;
    else if (r < pSix + pFour + pThree + pTwo + pOne) outcome = 1;

    return { extra: null, outcome, wicketType: '', closeCall: false, variation, length, line, shot };
  }

  function playBallAnimated() {
    if (!match || match.status === 'FINISHED' || isAnimating) return;
    const inn = currentInn();
    const striker = inn.battingOrder[inn.strikerIdx];
    const bowler = inn.bowlingOrder[inn.bowlerIdx];
    const res = computeBallOutcome(inn, striker, bowler, true);

    isAnimating = true;
    match.pendingDRS = null;

    const lenObj = window.GameData.PITCH_LENGTHS.find(l => l.id === res.length) || window.GameData.PITCH_LENGTHS[2];
    const lineObj = window.GameData.PITCH_LINES.find(l => l.id === res.line) || window.GameData.PITCH_LINES[1];
    const speedKmh = res.variation.kmh + Math.floor(Math.random() * 5 - 2);
    const deliveryTag = `#${res.variation.id} ${res.variation.name} • ${speedKmh} km/h`;

    const shotInfo = window.Match2D.animateBall(
      {
        outcome: res.extra ? 0 : res.outcome,
        shotDeg: res.shot.deg,
        isLoft: res.shot.loft,
        wicketType: res.wicketType,
        varCurve: res.variation.curve,
        varBounce: res.variation.bounce,
        pitchYFrac: lenObj.yFrac,
        pitchXOff: lineObj.xOffset,
        deliveryTag,
        speedMult: tactics.speed
      },
      () => {
        applyBallResult(res, shotInfo, true);
        isAnimating = false;
        render();
      }
    );
  }

  function applyBallResult(res, shotInfo, showToasts) {
    const inn = currentInn();
    if (!inn || match.status === 'FINISHED') return;

    const striker = inn.battingOrder[inn.strikerIdx];
    const bowler = inn.bowlingOrder[inn.bowlerIdx];
    const batSt = inn.batStats[striker.id];
    const bowlSt = inn.bowlStats[bowler.id];

    bowler.stamina = Math.max(35, bowler.stamina - 0.35);

    if (!res.extra) {
      inn.pitchMap.push({
        bowlerId: bowler.id, varId: res.variation.id, varName: res.variation.name,
        length: res.length, line: res.line, outcome: res.outcome
      });
      const masterBowler = window.App.state.players.find(x => x.id === bowler.id);
      if (masterBowler) {
        if (!Array.isArray(masterBowler.career.pitchMap)) masterBowler.career.pitchMap = [];
        masterBowler.career.pitchMap.push({
          varId: res.variation.id, varName: res.variation.name,
          length: res.length, line: res.line, outcome: res.outcome
        });
        if (masterBowler.career.pitchMap.length > 150) masterBowler.career.pitchMap.shift();
      }
    }

    if (res.extra) {
      inn.runs += 1; inn.extras += 1; inn.partnershipRuns += 1;
      bowlSt.runs += 1; bowlSt.overRunsTemp += 1; inn.currentOverRuns += 1;
      inn.thisOver.push(res.extra);
      pushComm(`${window.ScorecardUI.fmtOvers(inn.balls)} ${bowler.name} (${res.variation.name}) bowls a ${res.extra === 'WD' ? 'WIDE' : 'NO BALL'}! +1 run.`);
      checkInningsEnd(showToasts);
      return;
    }

    inn.balls += 1; batSt.balls += 1; bowlSt.balls += 1;
    const ov = window.ScorecardUI.fmtOvers(inn.balls);

    if (res.outcome === 'W') {
      inn.wickets += 1; inn.currentOverWkts += 1; inn.consecutiveWkts += 1;
      batSt.out = true; batSt.onCrease = false;
      batSt.dismissal = res.wicketType === 'Run Out' ? 'run out' : `${res.wicketType.toLowerCase()} b ${bowler.name}`;
      if (res.wicketType !== 'Run Out') bowlSt.wickets += 1;
      inn.thisOver.push('W');
      inn.fow.push({ score: inn.runs, player: striker.name, over: ov });
      inn.partnershipRuns = 0; inn.partnershipAlerted50 = false; inn.partnershipAlerted100 = false;

      pushComm(`${ov} WICKET! ${bowler.name}'s #${res.variation.id} ${res.variation.name} (${res.length}) traps ${striker.name} playing #${res.shot.id} ${res.shot.name} — ${res.wicketType} for ${batSt.runs}(${batSt.balls})!`, 'cW');

      if (showToasts && res.closeCall && isUserBatting() && inn.drsLeftBat > 0) {
        match.pendingDRS = { batterId: striker.id, bowlerId: bowler.id, wicketType: res.wicketType };
      }
      if (showToasts && inn.consecutiveWkts === 3) window.App.toast(`HAT-TRICK! ${bowler.name} strikes 3 in 3!`);
      if (showToasts && bowlSt.wickets === 5 && !bowlSt.fiveAlerted) {
        bowlSt.fiveAlerted = true;
        window.App.toast(`5-WICKET HAUL! ${bowler.name} (5/${bowlSt.runs})`);
      }

      if (inn.nextBatIdx < inn.battingOrder.length && inn.wickets < 10) {
        inn.strikerIdx = inn.nextBatIdx++;
        const nextBat = inn.battingOrder[inn.strikerIdx];
        inn.batStats[nextBat.id].batted = true;
        inn.batStats[nextBat.id].onCrease = true;
        tactics.selectedShotId = 'AUTO';
      }
    } else {
      const r = res.outcome;
      inn.consecutiveWkts = 0;
      inn.runs += r; batSt.runs += r; bowlSt.runs += r; bowlSt.overRunsTemp += r;
      inn.currentOverRuns += r; inn.partnershipRuns += r;
      if (r === 4) batSt.fours += 1;
      if (r === 6) batSt.sixes += 1;
      inn.thisOver.push(String(r));

      if (r > 0 && shotInfo) {
        inn.wagonShots.push({
          batterId: striker.id, shotId: res.shot.id, shotName: res.shot.name,
          batHand: striker.batHand, runs: r, angle: shotInfo.angle, tx: shotInfo.tx, ty: shotInfo.ty
        });
        const masterBat = window.App.state.players.find(x => x.id === striker.id);
        if (masterBat) {
          if (!Array.isArray(masterBat.career.shotMap)) masterBat.career.shotMap = [];
          masterBat.career.shotMap.push({
            shotId: res.shot.id, shotName: res.shot.name, runs: r, angle: shotInfo.angle, batHand: striker.batHand
          });
          if (masterBat.career.shotMap.length > 150) masterBat.career.shotMap.shift();
        }
      }

      if (r === 6) pushComm(`${ov} HUGE SIX! ${striker.name} nails #${res.shot.id} ${res.shot.name} off ${bowler.name}'s ${res.variation.name}!`, 'c6');
      else if (r === 4) pushComm(`${ov} FOUR! Crisp #${res.shot.id} ${res.shot.name} by ${striker.name} against ${res.variation.name}.`, 'c4');
      else if (r === 3) pushComm(`${ov} 3 Runs! ${striker.name} plays #${res.shot.id} ${res.shot.name} — batsmen sprint 3 as fielder chases deep.`);
      else if (r === 2) pushComm(`${ov} 2 Runs! #${res.shot.id} ${res.shot.name} into the gap off ${res.variation.name}.`);
      else if (r === 1) pushComm(`${ov} Single via #${res.shot.id} ${res.shot.name} against ${bowler.name}'s ${res.variation.name}.`);
      else pushComm(`${ov} Dot ball! ${bowler.name} beats ${striker.name} with a ${res.length.toLowerCase()} ${res.variation.name}.`);

      if (showToasts) {
        if (batSt.runs >= 50 && !batSt.fiftyAlerted) { batSt.fiftyAlerted = true; window.App.toast(`FIFTY! ${striker.name} reaches 50 off ${batSt.balls} balls!`); }
        if (batSt.runs >= 100 && !batSt.hundredAlerted) { batSt.hundredAlerted = true; window.App.toast(`CENTURY! ${striker.name} smashes 100 off ${batSt.balls} balls!`); }
        if (inn.partnershipRuns >= 50 && !inn.partnershipAlerted50) { inn.partnershipAlerted50 = true; window.App.toast(`50-run Partnership up for ${inn.batTeam.code}!`); }
        if (inn.partnershipRuns >= 100 && !inn.partnershipAlerted100) { inn.partnershipAlerted100 = true; window.App.toast(`100-run Partnership! Complete dominance!`); }
      }

      if (r % 2 === 1) {
        const tmp = inn.strikerIdx;
        inn.strikerIdx = inn.nonStrikerIdx;
        inn.nonStrikerIdx = tmp;
        const newS = inn.battingOrder[inn.strikerIdx];
        if (tactics.selectedShotId !== 'AUTO' && !newS.batSkills.includes(tactics.selectedShotId)) {
          tactics.selectedShotId = 'AUTO';
        }
      }
    }

    if (inn.balls % 6 === 0) {
      if (bowlSt.overRunsTemp === 0) bowlSt.maidens += 1;
      bowlSt.overRunsTemp = 0;
      inn.overRuns.push({ runs: inn.currentOverRuns, wickets: inn.currentOverWkts });
      inn.currentOverRuns = 0; inn.currentOverWkts = 0; inn.thisOver = [];

      const tmp = inn.strikerIdx;
      inn.strikerIdx = inn.nonStrikerIdx;
      inn.nonStrikerIdx = tmp;

      inn.bowlerIdx = (inn.bowlerIdx + 1) % inn.bowlingOrder.length;
      const nextB = inn.bowlingOrder[inn.bowlerIdx];
      tactics.selectedVarId = (nextB.bowlSkills && nextB.bowlSkills[0]) || 1;

      if (match.format === 'TEST') {
        const totalBalls = match.innings.reduce((acc, x) => acc + x.balls, 0);
        match.day = Math.min(5, 1 + Math.floor(totalBalls / 540));
        match.session = 1 + (Math.floor(totalBalls / 180) % 3);
      }

      if (
        match.format !== 'TEST' && !match.superOver && match.curInnIdx === 1 && !inn.dlsApplied &&
        match.weather.id === 'RAIN' && inn.balls === Math.floor(inn.maxOvers * 6 * 0.4) && Math.random() < 0.45
      ) {
        inn.dlsApplied = true;
        const cutOvers = Math.max(2, Math.floor(inn.maxOvers * 0.2));
        inn.maxOvers = Math.max(Math.ceil(inn.balls / 6) + 2, inn.maxOvers - cutOvers);
        const factor = inn.maxOvers / match.maxOvers;
        inn.target = Math.max(inn.runs + 6, Math.round(inn.target * factor) + 2);
        pushComm(`RAIN INTERRUPTION! DLS applied — Reduced to ${inn.maxOvers} overs. Revised Target: ${inn.target}!`, 'c6');
        if (showToasts) window.App.toast(`DLS Revised Target: ${inn.target} in ${inn.maxOvers} overs!`);
      }
    }

    checkInningsEnd(showToasts);
  }

  function changeBowler(newIdx) {
    const inn = currentInn();
    if (!inn || isAnimating) return;
    if (inn.balls % 6 !== 0) { window.App.toast('Bowler can only be changed at the start of an over!'); return; }
    inn.bowlerIdx = parseInt(newIdx, 10) || 0;
    const b = inn.bowlingOrder[inn.bowlerIdx];
    tactics.selectedVarId = (b.bowlSkills && b.bowlSkills[0]) || 1;
    render();
  }

  function takeDRS() {
    if (!match || !match.pendingDRS) return;
    const inn = currentInn();
    if (inn.drsLeftBat <= 0) return;
    const drs = match.pendingDRS;
    match.pendingDRS = null;

    const overturned = Math.random() < 0.42;
    const umpiresCall = !overturned && Math.random() < 0.35;
    if (!overturned && !umpiresCall) inn.drsLeftBat -= 1;

    const pitching = 'IN LINE';
    const impact = overturned ? 'OUTSIDE OFF' : (umpiresCall ? "UMPIRE'S CALL" : 'IN LINE');
    const wickets = overturned ? 'MISSING STUMPS' : 'HITTING STUMPS';

    if (overturned) {
      inn.wickets = Math.max(0, inn.wickets - 1);
      inn.fow.pop();
      const batSt = inn.batStats[drs.batterId];
      const bowlSt = inn.bowlStats[drs.bowlerId];
      batSt.out = false; batSt.dismissal = ''; batSt.onCrease = true;
      if (bowlSt && bowlSt.wickets > 0) bowlSt.wickets -= 1;

      const restoredIdx = inn.battingOrder.findIndex(p => p.id === drs.batterId);
      if (inn.strikerIdx !== restoredIdx) {
        const tempNext = inn.battingOrder[inn.strikerIdx];
        if (tempNext && inn.batStats[tempNext.id].balls === 0) {
          inn.batStats[tempNext.id].batted = false;
          inn.batStats[tempNext.id].onCrease = false;
          inn.nextBatIdx = Math.max(2, inn.nextBatIdx - 1);
        }
        inn.strikerIdx = restoredIdx;
      }
      pushComm(`DRS OVERTURNED! Third Umpire says NOT OUT — Batter survives!`, 'c4');
    } else {
      pushComm(`DRS UPHELD! ${umpiresCall ? "Umpire's Call (Review Retained)." : 'Original decision stands (Review Lost).'}`, 'cW');
    }

    const html = `
      <div style="text-align:center;">
        <div class="stat-label">THIRD UMPIRE — BALL TRACKING (2D HAWK-EYE)</div>
        <div class="grid-3" style="margin:12px 0;">
          <div class="stat-box"><div class="stat-label">Pitching</div><div style="color:#4ade80;font-weight:800;">${pitching}</div></div>
          <div class="stat-box"><div class="stat-label">Impact</div><div style="color:${overturned ? '#4ade80' : '#facc15'};font-weight:800;">${impact}</div></div>
          <div class="stat-box"><div class="stat-label">Wickets</div><div style="color:${overturned ? '#4ade80' : '#ef4444'};font-weight:800;">${wickets}</div></div>
        </div>
        <div style="font-size:24px;font-weight:900;padding:12px;border-radius:10px;background:${overturned ? '#14532d' : '#7f1d1d'};color:#fff;">
          ${overturned ? 'DECISION OVERTURNED — NOT OUT!' : 'ORIGINAL DECISION — OUT!'}
        </div>
        <p class="card-sub" style="margin-top:8px;">Reviews Remaining: ${inn.drsLeftBat}</p>
        <button class="btn btn-primary" style="margin-top:12px;" onclick="window.App.closeModal()">Back to 2D Pitch</button>
      </div>
    `;
    window.App.openModal('DRS Ball-Tracking Review', html);
    render();
  }

  function declareTestInnings() {
    if (!match || match.format !== 'TEST' || match.status === 'FINISHED') return;
    const inn = currentInn();
    inn.declared = true;
    pushComm(`${inn.batTeam.name} have DECLARED at ${inn.runs}/${inn.wickets}!`, 'c6');
    checkInningsEnd(true);
    render();
  }

  function checkInningsEnd(showToasts) {
    const inn = currentInn();
    const maxBalls = inn.maxOvers * 6;
    const allOut = inn.wickets >= (match.superOver ? 2 : 10);
    const ballsDone = inn.balls >= maxBalls;
    const chased = inn.target !== null && inn.runs >= inn.target;
    if (!(allOut || ballsDone || chased || inn.declared)) return;

    if (match.superOver) {
      if (match.curInnIdx === 2) {
        const prev = match.innings[2];
        const nextBat = prev.bowlTeam, nextBowl = prev.batTeam;
        const nextBatXI = nextBat.id === match.teamA.id ? match.teamAXI : match.teamBXI;
        const nextBowlXI = nextBowl.id === match.teamA.id ? match.teamAXI : match.teamBXI;
        match.innings.push(buildInnings(nextBat, nextBowl, nextBatXI, nextBowlXI, 1, prev.runs + 1));
        match.curInnIdx = 3;
        pushComm(`SUPER OVER CHASE: ${nextBat.name} need ${prev.runs + 1} runs in 1 over!`, 'c6');
        return;
      } else {
        const s1 = match.innings[2], s2 = match.innings[3];
        const winner = s2.runs > s1.runs ? s2.batTeam : (s1.runs > s2.runs ? s1.batTeam : s2.batTeam);
        finishMatch(winner.id, `${winner.name} won the SUPER OVER thriller!`);
        return;
      }
    }

    if (match.format !== 'TEST') {
      if (match.curInnIdx === 0) {
        const nextBat = inn.bowlTeam, nextBowl = inn.batTeam;
        const nextBatXI = nextBat.id === match.teamA.id ? match.teamAXI : match.teamBXI;
        const nextBowlXI = nextBowl.id === match.teamA.id ? match.teamAXI : match.teamBXI;
        match.innings.push(buildInnings(nextBat, nextBowl, nextBatXI, nextBowlXI, match.maxOvers, inn.runs + 1));
        match.curInnIdx = 1;
        tactics.selectedShotId = 'AUTO';
        tactics.selectedVarId = 1;
        pushComm(`INNINGS BREAK: ${nextBat.name} need ${inn.runs + 1} runs to win in ${match.maxOvers} overs.`, 'c4');
        if (showToasts) window.App.toast(`Target: ${inn.runs + 1} runs in ${match.maxOvers} overs!`);
        return;
      } else {
        const inn1 = match.innings[0], inn2 = match.innings[1], target = inn2.target;
        if (inn2.runs >= target) finishMatch(inn2.batTeam.id, `${inn2.batTeam.name} won by ${10 - inn2.wickets} wickets!`);
        else if (inn2.runs === target - 1) {
          match.superOver = true; match.status = 'SUPER_OVER';
          const sBat = inn2.batTeam, sBowl = inn1.batTeam;
          const sBatXI = sBat.id === match.teamA.id ? match.teamAXI : match.teamBXI;
          const sBowlXI = sBowl.id === match.teamA.id ? match.teamAXI : match.teamBXI;
          match.innings.push(buildInnings(sBat, sBowl, sBatXI, sBowlXI, 1, null));
          match.curInnIdx = 2;
          pushComm(`MATCH TIED! Launching 1-Over SUPER OVER!`, 'c6');
          if (showToasts) window.App.toast('MATCH TIED! SUPER OVER BEGINS!');
        } else {
          finishMatch(inn1.batTeam.id, `${inn1.batTeam.name} won by ${(target - 1) - inn2.runs} runs!`);
        }
        return;
      }
    }

    if (match.curInnIdx < 3) {
      const idx = match.curInnIdx, i0 = match.innings[0], i1 = match.innings[1];
      let nextBat = inn.bowlTeam, nextBowl = inn.batTeam, target = null;
      if (idx === 1 && i0.runs - i1.runs >= 200) {
        nextBat = i1.batTeam; nextBowl = i0.batTeam;
        pushComm(`FOLLOW-ON ENFORCED! ${nextBat.name} bat again trailing by ${i0.runs - i1.runs}.`, 'c6');
      }
      if (idx === 2) {
        const team1Id = i0.batTeam.id;
        const t1Total = match.innings.filter(x => x.batTeam.id === team1Id).reduce((a, b) => a + b.runs, 0);
        const t2Total = match.innings.filter(x => x.batTeam.id !== team1Id).reduce((a, b) => a + b.runs, 0);
        if (nextBat.id === team1Id) {
          if (t1Total > t2Total) { finishMatch(team1Id, `${i0.batTeam.name} won by an innings and ${t1Total - t2Total} runs!`); return; }
          target = (t2Total - t1Total) + 1;
        } else {
          if (t2Total > t1Total) { finishMatch(nextBat.id, `${nextBat.name} won by an innings and ${t2Total - t1Total} runs!`); return; }
          target = (t1Total - t2Total) + 1;
        }
      }
      const nextBatXI = nextBat.id === match.teamA.id ? match.teamAXI : match.teamBXI;
      const nextBowlXI = nextBowl.id === match.teamA.id ? match.teamAXI : match.teamBXI;
      match.innings.push(buildInnings(nextBat, nextBowl, nextBatXI, nextBowlXI, match.maxOvers, target));
      match.curInnIdx = idx + 1;
      pushComm(`TEST INNINGS ${match.curInnIdx + 1}: ${nextBat.name} come out to bat${target ? ` (Target: ${target})` : ''}.`, 'c4');
    } else {
      const last = match.innings[3];
      if (last.target && last.runs >= last.target) finishMatch(last.batTeam.id, `${last.batTeam.name} won the Test by ${10 - last.wickets} wickets!`);
      else if (last.wickets >= 10) finishMatch(last.bowlTeam.id, `${last.bowlTeam.name} won the Test by ${(last.target - 1) - last.runs} runs!`);
      else finishMatch('DRAW', '5-Day Test Match ended in a hard-fought DRAW!');
    }
  }

  function finishMatch(winnerId, resultText) {
    match.status = 'FINISHED'; match.winnerId = winnerId; match.resultText = resultText;
    pushComm(`FULL TIME: ${resultText}`, 'c6');
    persistMatchStats();
    window.App.toast(resultText);
    if (typeof match.onFinish === 'function') match.onFinish(match);
    window.App.saveAndRefreshHeader();
  }

  function persistMatchStats() {
    const state = window.App.state;
    const playerMap = new Map(state.players.map(p => [p.id, p]));
    const countedMatch = new Set();

    match.innings.forEach((inn, iIdx) => {
      if (match.superOver && iIdx >= 2) return;
      if (inn.runs > state.records.highestTeam.val) {
        state.records.highestTeam = { val: inn.runs, team: inn.batTeam.name, vs: inn.bowlTeam.name, format: match.format };
      }

      inn.battingOrder.forEach(bp => {
        const p = playerMap.get(bp.id);
        const st = inn.batStats[bp.id];
        if (!p || !st) return;
        if (!countedMatch.has(p.id)) {
          p.career.matches += 1;
          if (match.isAcl) p.career.aclMatches += 1;
          countedMatch.add(p.id);
        }
        p.career.runs += st.runs; p.career.balls += st.balls; p.career.fours += st.fours; p.career.sixes += st.sixes;
        if (match.isAcl) p.career.aclRuns += st.runs;
        if (st.runs > p.career.hs) p.career.hs = st.runs;
        if (st.runs >= 100) p.career.hundreds += 1;
        else if (st.runs >= 50) p.career.fifties += 1;
        if (st.runs >= 45) p.form = Math.min(99, p.form + 4);
        else if (st.out && st.runs < 8) p.form = Math.max(40, p.form - 3);

        if (st.runs > state.records.highestScore.val) state.records.highestScore = { val: st.runs, player: p.name, vs: inn.bowlTeam.code, format: match.format };
        if (st.runs >= 50 && st.balls < state.records.fastestFifty.balls) state.records.fastestFifty = { balls: st.balls, player: p.name, format: match.format };
        if (st.runs >= 100 && st.balls < state.records.fastestHundred.balls) state.records.fastestHundred = { balls: st.balls, player: p.name, format: match.format };
      });

      inn.bowlingOrder.forEach(bp => {
        const p = playerMap.get(bp.id);
        const st = inn.bowlStats[bp.id];
        if (!p || !st || st.balls === 0) return;
        p.career.wickets += st.wickets; p.career.oversBalls += st.balls; p.career.runsConceded += st.runs;
        if (match.isAcl) p.career.aclWickets += st.wickets;
        if (st.wickets >= 5) p.career.fiveWkts += 1;
        if (st.wickets > p.career.bestWkts || (st.wickets === p.career.bestWkts && st.runs < p.career.bestRuns)) {
          p.career.bestWkts = st.wickets; p.career.bestRuns = st.runs;
        }
        if (st.wickets > state.records.bestBowling.wkts || (st.wickets === state.records.bestBowling.wkts && st.runs < state.records.bestBowling.runs)) {
          state.records.bestBowling = { wkts: st.wickets, runs: st.runs, player: p.name, vs: inn.batTeam.code, format: match.format };
        }
        if (st.wickets >= 3) p.form = Math.min(99, p.form + 4);
      });
    });

    const userWon = match.winnerId === match.userTeamId;
    if (userWon) {
      state.morale = Math.min(100, state.morale + 4);
      state.fanSupport = Math.min(100, state.fanSupport + 3);
      state.boardTrust = Math.min(100, state.boardTrust + 2);
      if (state.activeSponsor) {
        state.activeSponsor.winsDone += 1;
        if (state.activeSponsor.winsDone === state.activeSponsor.winsNeeded) {
          state.budget += state.activeSponsor.bonus;
          window.MailSystem.pushMail('SPONSOR', `Sponsor Bonus Unlocked (+₹${state.activeSponsor.bonus} Cr)!`,
            `${state.activeSponsor.name} target poora hone par ₹${state.activeSponsor.bonus} Cr credit ho gaye hain!`);
        }
      }
    } else if (match.winnerId !== 'DRAW') {
      state.morale = Math.max(25, state.morale - 4);
      state.fanSupport = Math.max(25, state.fanSupport - 2);
    }

    if (!match.isAcl && state.rankings[match.format]) {
      const list = state.rankings[match.format];
      const wObj = list.find(x => x.id === match.winnerId);
      const lId = match.winnerId === match.teamA.id ? match.teamB.id : match.teamA.id;
      const lObj = list.find(x => x.id === lId);
      if (wObj) { wObj.rating = Math.min(140, wObj.rating + 2); wObj.matches += 1; }
      if (lObj && match.winnerId !== 'DRAW') { lObj.rating = Math.max(30, lObj.rating - 2); lObj.matches += 1; }
      list.sort((a, b) => b.rating - a.rating);

      if (match.format === 'TEST') {
        [match.teamA.id, match.teamB.id].forEach(tid => {
          const row = state.wtcTable.find(x => x.id === tid);
          if (!row) return;
          row.p += 1;
          if (match.winnerId === tid) { row.w += 1; row.pts += 12; }
          else if (match.winnerId === 'DRAW') { row.d += 1; row.pts += 4; }
          else { row.l += 1; }
          row.pct = Number(((row.pts / (row.p * 12)) * 100).toFixed(1));
        });
        state.wtcTable.sort((a, b) => b.pct - a.pct);
      }
    }

    if (window.MailSystem) window.MailSystem.triggerPostMatchEvent(match, userWon);
  }

  function simBalls(count) {
    if (!match || match.status === 'FINISHED' || isAnimating) return;
    const startInn = match.curInnIdx;
    for (let i = 0; i < count; i++) {
      if (match.status === 'FINISHED' || match.curInnIdx !== startInn) break;
      const inn = currentInn();
      const striker = inn.battingOrder[inn.strikerIdx];
      const bowler = inn.bowlingOrder[inn.bowlerIdx];
      const res = computeBallOutcome(inn, striker, bowler, false);
      const angle = ((res.shot.deg + (Math.random() - 0.5) * 14) * Math.PI) / 180;
      const dist = res.outcome === 6 ? 1.08 : (res.outcome === 4 ? 1.0 : 0.62);
      applyBallResult(res, { angle, tx: 360 + Math.cos(angle) * 320 * dist, ty: 247 + Math.sin(angle) * 222 * dist }, false);
    }
    window.App.saveAndRefreshHeader();
    render();
  }

  function simInnings() {
    if (!match || match.status === 'FINISHED' || isAnimating) return;
    const startInn = match.curInnIdx;
    let safety = 650;
    while (match.status !== 'FINISHED' && match.curInnIdx === startInn && safety-- > 0) simBalls(6);
    render();
  }

  function simFullMatch() {
    if (!match || match.status === 'FINISHED' || isAnimating) return;
    let safety = 2600;
    while (match.status !== 'FINISHED' && safety-- > 0) {
      const inn = currentInn();
      const striker = inn.battingOrder[inn.strikerIdx];
      const bowler = inn.bowlingOrder[inn.bowlerIdx];
      const res = computeBallOutcome(inn, striker, bowler, false);
      const angle = ((res.shot.deg + (Math.random() - 0.5) * 14) * Math.PI) / 180;
      applyBallResult(res, { angle, tx: 360 + Math.cos(angle) * 240, ty: 247 + Math.sin(angle) * 160 }, false);
    }
    render();
  }

  function quickSimFixture(teamA, teamB, teamAXI, teamBXI, format) {
    const overs = getFormatOvers(format);
    const simTeam = (batXI, bowlXI, maxOv, target) => {
      let runs = 0, wkts = 0, balls = 0;
      const batAvg = batXI.reduce((s, p) => s + p.bat, 0) / batXI.length;
      const bowlAvg = bowlXI.slice(0, 5).reduce((s, p) => s + p.bowl, 0) / Math.min(5, bowlXI.length);
      const edge = (batAvg - bowlAvg) / 140;
      const maxB = maxOv * 6;
      const bRuns = {}, bWkts = {};
      let sIdx = 0;

      while (balls < maxB && wkts < 10) {
        if (target && runs >= target) break;
        balls++;
        const batter = batXI[Math.min(sIdx, batXI.length - 1)];
        const bowler = bowlXI[Math.floor((balls - 1) / 6) % Math.min(5, bowlXI.length)];
        const wP = (format === 'T10' ? 0.065 : 0.05) * (1 - edge);
        if (Math.random() < wP) { wkts++; sIdx++; bWkts[bowler.id] = (bWkts[bowler.id] || 0) + 1; }
        else {
          const rRoll = Math.random();
          const agg = format === 'T10' ? 1.32 : (format === 'T20I' ? 1.08 : 0.92);
          let r = 0;
          if (rRoll < 0.06 * agg * (1 + edge)) r = 6;
          else if (rRoll < 0.19 * agg * (1 + edge)) r = 4;
          else if (rRoll < 0.29) r = 2;
          else if (rRoll < 0.62) r = 1;
          runs += r; bRuns[batter.id] = (bRuns[batter.id] || 0) + r;
        }
      }
      return { runs, wkts, balls, oversFaced: wkts >= 10 ? maxOv : balls / 6, bRuns, bWkts };
    };

    const i1 = simTeam(teamAXI, teamBXI, overs, null);
    const i2 = simTeam(teamBXI, teamAXI, overs, i1.runs + 1);
    let winnerId = i2.runs > i1.runs ? teamB.id : (i1.runs > i2.runs ? teamA.id : (Math.random() < 0.5 ? teamA.id : teamB.id));
    return { winnerId, i1, i2, summary: `${teamA.code} ${i1.runs}/${i1.wkts} vs ${teamB.code} ${i2.runs}/${i2.wkts}` };
  }

  function setTactic(key, val) {
    tactics[key] = val;
    if (key === 'field') window.Match2D.setField(val);
    if (key === 'selectedVarId' && match) {
      const inn = currentInn();
      const b = inn.bowlingOrder[inn.bowlerIdx];
      const v = window.GameData.getBowlerVariations(b.bowlType).find(x => x.id === val);
      if (v && v.defLen) tactics.bowlLength = v.defLen;
    }
    render();
  }

  function setSubTab(t) { subTab = t; render(); }
  function toggleWagon() { window.Match2D.toggleWagon(); render(); }
  function togglePitchDots() { window.Match2D.togglePitchDots(); render(); }

  function render() {
    const root = document.getElementById('tab-match');
    if (!root) return;

    if (!match) {
      const state = window.App.state;
      const nationOpts = state.nations.map(n => `<option value="${n.id}">${n.name} (${n.code})</option>`).join('');
      root.innerHTML = `
        <div class="hero">
          <div>
            <h2>2D Live Match Center (Skills & Maps Pro)</h2>
            <p>RHB/LHB 12-Shot Selector • Off-Spin, Leg-Spin, Fast & Medium Variations • Saved Shot Map & Bowler Pitch Map!</p>
          </div>
          <span class="pill pill-green">2D Dot Engine Ready</span>
        </div>
        <div class="card">
          <div class="card-header"><div class="card-title">Quick Exhibition Match Setup</div></div>
          <div class="grid-3">
            <div class="form-row">
              <label>Format</label>
              <select id="qm-format">
                <option value="T10">T10 Blitz (10 Overs)</option>
                <option value="T20I" selected>T20 International (20 Overs)</option>
                <option value="ODI">One Day International (50 Overs)</option>
                <option value="TEST">5-Day Test Match</option>
              </select>
            </div>
            <div class="form-row"><label>Your Team</label><select id="qm-teamA">${nationOpts}</select></div>
            <div class="form-row"><label>Opponent</label><select id="qm-teamB">${nationOpts}</select></div>
          </div>
          <button class="btn btn-primary btn-block" onclick="window.MatchEngine.startQuickExhibition()">Proceed to Pitch Report & Toss</button>
        </div>
      `;
      const selA = document.getElementById('qm-teamA'), selB = document.getElementById('qm-teamB');
      if (selA) selA.value = state.userNation;
      if (selB) selB.value = state.userNation === 'IND' ? 'AUS' : 'IND';
      return;
    }

    const inn = currentInn();
    const striker = inn.battingOrder[inn.strikerIdx];
    const nonStriker = inn.battingOrder[inn.nonStrikerIdx];
    const bowler = inn.bowlingOrder[inn.bowlerIdx];
    window.GameData.assignDefaultSkills(striker);
    window.GameData.assignDefaultSkills(bowler);

    const sSt = inn.batStats[striker.id], nsSt = inn.batStats[nonStriker.id], bSt = inn.bowlStats[bowler.id];
    const crr = inn.balls > 0 ? ((inn.runs / inn.balls) * 6).toFixed(2) : '0.00';
    const ballsRem = Math.max(0, inn.maxOvers * 6 - inn.balls);
    const needRuns = inn.target ? Math.max(0, inn.target - inn.runs) : null;
    const rrr = needRuns !== null && ballsRem > 0 ? ((needRuns / ballsRem) * 6).toFixed(2) : null;
    const userBat = isUserBatting();

    const allShots = window.GameData.getShotCatalog(striker.batHand);
    const strikerShots = allShots.filter(s => striker.batSkills.includes(s.id));
    if (tactics.selectedShotId !== 'AUTO' && !striker.batSkills.includes(tactics.selectedShotId)) tactics.selectedShotId = 'AUTO';

    const allVars = window.GameData.getBowlerVariations(bowler.bowlType);
    const bowlerVars = allVars.filter(v => bowler.bowlSkills.includes(v.id));
    if (!bowler.bowlSkills.includes(tactics.selectedVarId)) tactics.selectedVarId = bowlerVars[0] ? bowlerVars[0].id : 1;

    const overChips = inn.thisOver.map(b => {
      const cls = b === '4' ? 'b4' : (b === '6' ? 'b6' : (b === 'W' ? 'bW' : ''));
      return `<span class="ball-chip ${cls}">${b}</span>`;
    }).join('') || '<span class="card-sub">New Over</span>';

    const commHtml = match.commentary.slice(0, 18).map(c => {
      if (typeof c === 'string') return `<div class="comm-item">${c}</div>`;
      return `<div class="comm-item ${c.tag || ''}">${c.text}</div>`;
    }).join('');

    const varStats = {};
    inn.pitchMap.forEach(pt => {
      const k = pt.varName;
      if (!varStats[k]) varStats[k] = { b: 0, w: 0, r: 0 };
      varStats[k].b += 1;
      if (pt.outcome === 'W') varStats[k].w += 1;
      else if (typeof pt.outcome === 'number') varStats[k].r += pt.outcome;
    });

    root.innerHTML = `
      <div class="subtabs">
        <button class="subtab ${subTab === 'live' ? 'active' : ''}" onclick="window.MatchEngine.setSubTab('live')">2D Live Pitch</button>
        <button class="subtab ${subTab === 'scorecard' ? 'active' : ''}" onclick="window.MatchEngine.setSubTab('scorecard')">Full Scorecard</button>
        <button class="subtab ${subTab === 'analytics' ? 'active' : ''}" onclick="window.MatchEngine.setSubTab('analytics')">Shot & Pitch Maps</button>
        <button class="subtab" onclick="window.MatchEngine.exitMatch()">Exit / New Match</button>
      </div>

      ${subTab === 'live' ? `
        <div class="match-layout">
          <div class="canvas-shell">
            <canvas id="pitch-canvas"></canvas>
            <div id="canvas-banner" class="canvas-banner"></div>
            <div class="broadcast-ticker">
              <div>
                <div class="score-main">
                  <span class="team-dot" style="background:${inn.batTeam.color};"></span>
                  ${inn.batTeam.code} ${inn.runs}/${inn.wickets}
                  <span style="font-size:13px;color:#94a3b8;font-weight:700;">(${window.ScorecardUI.fmtOvers(inn.balls)} / ${inn.maxOvers})</span>
                </div>
                <div class="score-meta">
                  ${match.format}${match.format === 'TEST' ? ` • Day ${match.day} S${match.session}` : ''} • CRR: ${crr}
                  ${needRuns !== null ? ` • <strong style="color:#facc15;">Need ${needRuns} in ${ballsRem}b (RRR ${rrr})</strong>` : ''}
                  ${match.superOver ? ' • <strong style="color:#facc15;">SUPER OVER</strong>' : ''}
                </div>
              </div>
              <div class="ball-bubbles">${overChips}</div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:10px;">
            ${match.status === 'FINISHED' ? `
              <div class="card" style="border-color:#facc15;background:rgba(250,204,21,0.1);text-align:center;">
                <div class="card-title" style="color:#facc15;font-size:16px;">${match.resultText}</div>
                <div class="btn-group" style="justify-content:center;margin-top:10px;">
                  <button class="btn btn-primary" onclick="window.MatchEngine.setSubTab('scorecard')">Full Scorecard</button>
                  <button class="btn" onclick="window.MatchEngine.setSubTab('analytics')">Shot & Pitch Maps</button>
                  <button class="btn btn-gold" onclick="window.MatchEngine.exitMatch()">Continue</button>
                </div>
              </div>
            ` : `
              <div class="card">
                <div class="grid-2" style="gap:8px;margin-bottom:8px;">
                  <div class="stat-box" style="cursor:pointer;" onclick="window.ScorecardUI.openPlayerProfile('${striker.id}')">
                    <div class="stat-label">Batters (P'ship: ${inn.partnershipRuns})</div>
                    <div style="font-size:12px;margin-top:3px;">
                      <strong>${striker.name}*</strong> <span class="mini-tag ${striker.batHand === 'LHB' ? 'lhb' : 'rhb'}">${striker.batHand}</span>: ${sSt.runs}(${sSt.balls})
                    </div>
                    <div style="font-size:11px;color:#94a3b8;">${nonStriker.name}: ${nsSt.runs}(${nsSt.balls})</div>
                  </div>
                  <div class="stat-box" style="cursor:pointer;" onclick="window.ScorecardUI.openPlayerProfile('${bowler.id}')">
                    <div class="stat-label">Bowler • ${bowler.bowlType}</div>
                    <div style="font-size:12px;margin-top:3px;"><strong>${bowler.name}</strong></div>
                    <div style="font-size:11px;color:#38bdf8;">${window.ScorecardUI.fmtOvers(bSt.balls)} - ${bSt.runs} - ${bSt.wickets} (${bowlerVars.length}/${allVars.length} skills)</div>
                  </div>
                </div>

                ${match.pendingDRS ? `
                  <div style="background:rgba(239,68,68,0.18);border:1px solid #ef4444;border-radius:10px;padding:10px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <span style="font-size:12px;font-weight:700;color:#fecaca;">Close ${match.pendingDRS.wicketType} Call! Reviews: ${inn.drsLeftBat}</span>
                    <button class="btn btn-gold btn-sm" onclick="window.MatchEngine.takeDRS()">Take DRS Review</button>
                  </div>
                ` : ''}

                ${userBat ? `
                  <div class="stat-label" style="margin-bottom:4px;">Batting Intent</div>
                  <div class="tactic-grid">
                    ${['DEFEND', 'BALANCED', 'ATTACK', 'SLOG'].map(m => `
                      <button class="tactic-btn ${tactics.batIntent === m ? 'active' : ''}" onclick="window.MatchEngine.setTactic('batIntent','${m}')">${m}</button>
                    `).join('')}
                  </div>

                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                    <span class="stat-label">${striker.name}'s Unlocked Shots (${striker.batHand} • ${strikerShots.length}/12)</span>
                    <button class="btn btn-sm" style="padding:2px 7px;font-size:10px;" onclick="window.CustomUI.openSkillEditor('${striker.id}')">Edit Skills</button>
                  </div>
                  <div class="skill-grid">
                    <button class="skill-chip ${tactics.selectedShotId === 'AUTO' ? 'active' : ''}" onclick="window.MatchEngine.setTactic('selectedShotId','AUTO')">
                      AUTO (Smart Shot)
                    </button>
                    ${strikerShots.map(sh => `
                      <button class="skill-chip ${tactics.selectedShotId === sh.id ? 'active' : ''}" onclick="window.MatchEngine.setTactic('selectedShotId',${sh.id})" title="${sh.desc}">
                        #${sh.id} ${sh.name}
                      </button>
                    `).join('')}
                  </div>
                ` : `
                  ${inn.balls % 6 === 0 ? `
                    <div class="form-row" style="margin-bottom:6px;">
                      <label>Choose Bowler for This Over</label>
                      <select onchange="window.MatchEngine.changeBowler(this.value)">
                        ${inn.bowlingOrder.map((b, i) => `
                          <option value="${i}" ${i === inn.bowlerIdx ? 'selected' : ''}>${b.name} (${b.bowlType} • ${b.bowlSkills.length} skills • BWL ${b.bowl})</option>
                        `).join('')}
                      </select>
                    </div>
                  ` : ''}

                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                    <span class="stat-label">${bowler.name}'s Variations (${bowler.bowlType} • ${bowlerVars.length}/${allVars.length})</span>
                    <button class="btn btn-sm" style="padding:2px 7px;font-size:10px;" onclick="window.CustomUI.openSkillEditor('${bowler.id}')">Edit Skills</button>
                  </div>
                  <div class="skill-grid">
                    ${bowlerVars.map(v => `
                      <button class="skill-chip ${tactics.selectedVarId === v.id ? 'active' : ''}" onclick="window.MatchEngine.setTactic('selectedVarId',${v.id})" title="${v.desc}">
                        #${v.id} ${v.name}
                      </button>
                    `).join('')}
                  </div>

                  <div class="grid-2" style="gap:6px;margin-bottom:6px;">
                    <div>
                      <div class="stat-label" style="margin-bottom:3px;">Length</div>
                      <div class="tactic-grid" style="margin-bottom:0;">
                        ${['YORKER', 'FULL', 'GOOD', 'SHORT'].map(l => `
                          <button class="tactic-btn ${tactics.bowlLength === l ? 'active' : ''}" style="padding:5px 2px;font-size:10px;" onclick="window.MatchEngine.setTactic('bowlLength','${l}')">${l.slice(0,4)}</button>
                        `).join('')}
                      </div>
                    </div>
                    <div>
                      <div class="stat-label" style="margin-bottom:3px;">Line</div>
                      <div class="tactic-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:0;">
                        ${['OFF', 'MIDDLE', 'LEG'].map(ln => `
                          <button class="tactic-btn ${tactics.bowlLine === ln ? 'active' : ''}" style="padding:5px 2px;font-size:10px;" onclick="window.MatchEngine.setTactic('bowlLine','${ln}')">${ln === 'MIDDLE' ? 'MID' : ln}</button>
                        `).join('')}
                      </div>
                    </div>
                  </div>

                  <div class="stat-label" style="margin-bottom:4px;">Field Setting (2D Dots Move Live)</div>
                  <div class="tactic-grid" style="grid-template-columns:repeat(3,1fr);">
                    ${['ATTACKING', 'BALANCED', 'DEFENSIVE'].map(f => `
                      <button class="tactic-btn ${tactics.field === f ? 'active' : ''}" onclick="window.MatchEngine.setTactic('field','${f}')">${f}</button>
                    `).join('')}
                  </div>
                `}

                <div class="btn-group" style="margin-top:8px;">
                  <button class="btn btn-primary" style="flex:1.6;" onclick="window.MatchEngine.playBallAnimated()" ${isAnimating ? 'disabled' : ''}>
                    ${isAnimating ? 'Ball in Play...' : (userBat ? 'Play Ball (2D)' : 'Bowl Ball (2D)')}
                  </button>
                  <button class="btn" onclick="window.MatchEngine.simBalls(6)" ${isAnimating ? 'disabled' : ''}>Sim Over</button>
                  <button class="btn" onclick="window.MatchEngine.simInnings()" ${isAnimating ? 'disabled' : ''}>Sim Inn</button>
                  <button class="btn btn-gold" onclick="window.MatchEngine.simFullMatch()" ${isAnimating ? 'disabled' : ''}>Quick Sim</button>
                </div>

                <div class="btn-group" style="margin-top:8px;justify-content:space-between;">
                  <div class="btn-group">
                    <button class="btn btn-sm" onclick="window.MatchEngine.toggleWagon()">Shot Map Overlay</button>
                    <button class="btn btn-sm" onclick="window.MatchEngine.togglePitchDots()">Pitch Dots Overlay</button>
                  </div>
                  ${match.format === 'TEST' && userBat ? `<button class="btn btn-danger btn-sm" onclick="window.MatchEngine.declareTestInnings()">Declare</button>` : ''}
                </div>
              </div>
            `}

            <div class="card">
              <div class="card-header"><div class="card-title">Live Ball-by-Ball Commentary</div></div>
              <div class="comm-feed">${commHtml}</div>
            </div>
          </div>
        </div>
      ` : ''}

      ${subTab === 'scorecard' ? window.ScorecardUI.renderFullScorecard(match) : ''}

      ${subTab === 'analytics' ? `
        <div class="grid-2">
          <div class="card">
            <div class="card-header"><div class="card-title">Batter Shot Map — ${striker.batHand} (${inn.batTeam.code})</div></div>
            <canvas id="wagon-canvas" class="analytics-canvas" width="380" height="310"></canvas>
          </div>
          <div class="card">
            <div class="card-header"><div class="card-title">Saved Bowler Pitch Map (${inn.bowlTeam.code})</div></div>
            <canvas id="pitchmap-canvas" class="analytics-canvas" width="380" height="250"></canvas>
            <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:4px;">
              ${Object.entries(varStats).map(([k, v]) => `<span class="pill pill-blue">${k}: ${v.b}b • ${v.w}W • ${v.r}R</span>`).join('') || '<span class="card-sub">Bowl deliveries to record pitch map!</span>'}
            </div>
          </div>
        </div>
        <div class="grid-2">
          <div class="card">
            <div class="card-header"><div class="card-title">Manhattan (Runs / Over)</div></div>
            <canvas id="manhattan-canvas" class="analytics-canvas" width="380" height="210"></canvas>
          </div>
          <div class="card">
            <div class="card-header"><div class="card-title">Worm Comparison Graph</div></div>
            <canvas id="worm-canvas" class="analytics-canvas" width="380" height="210"></canvas>
          </div>
        </div>
      ` : ''}
    `;

    if (subTab === 'live') {
      window.Match2D.attach('pitch-canvas');
      window.Match2D.configure({
        batColor: inn.batTeam.color,
        batAccent: inn.batTeam.accent || '#facc15',
        bowlColor: inn.bowlTeam.color,
        bowlAccent: inn.bowlTeam.accent || '#ffffff',
        pitchTint: match.pitch.tint,
        isTest: match.format === 'TEST',
        batHand: striker.batHand,
        fieldPreset: tactics.field,
        wagonShots: inn.wagonShots,
        pitchPoints: inn.pitchMap
      });
    } else if (subTab === 'analytics') {
      window.ScorecardUI.drawWagonWheel('wagon-canvas', inn.wagonShots, striker.batHand, striker.batSkills);
      window.ScorecardUI.drawPitchMap('pitchmap-canvas', inn.pitchMap);
      window.ScorecardUI.drawManhattan('manhattan-canvas', inn);
      window.ScorecardUI.drawWorm('worm-canvas', match);
    }
  }

  function startQuickExhibition() {
    const state = window.App.state;
    const fmt = document.getElementById('qm-format').value;
    const idA = document.getElementById('qm-teamA').value;
    const idB = document.getElementById('qm-teamB').value;
    if (idA === idB) { window.App.toast('Please pick two different teams!'); return; }
    const teamA = state.nations.find(n => n.id === idA);
    const teamB = state.nations.find(n => n.id === idB);
    startMatchSetup({
      format: fmt, teamA, teamB,
      teamAXI: pickPlayingXI(state.players, idA, false),
      teamBXI: pickPlayingXI(state.players, idB, false),
      isAcl: false, contextLabel: 'International Match'
    });
  }

  function exitMatch() { match = null; isAnimating = false; render(); }
  function hasActiveMatch() { return Boolean(match); }

  return {
    pickPlayingXI, startMatchSetup, resolveToss, launchAfterToss, playBallAnimated,
    simBalls, simInnings, simFullMatch, quickSimFixture, changeBowler, takeDRS,
    declareTestInnings, setTactic, setSubTab, toggleWagon, togglePitchDots,
    startQuickExhibition, exitMatch, hasActiveMatch, render
  };
})();
