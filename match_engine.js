// File: match_engine.js (v1.01.19 — Real 5-Day Test, Lag-Free 100+ Overs, Extras/Maidens/FOW/Partnerships/Phases & Fielding/WK Stats)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  const RUN_MILESTONES = [500, 1000, 2000, 3000, 4000, 5000, 7500, 10000, 12000, 15000];
  const WKT_MILESTONES = [25, 50, 100, 150, 200, 250, 300, 400, 500];

  const TEST_MAX_DAYS = 5;
  const TEST_DAY_BALLS = 540;      // 90 overs/day
  const TEST_SESSION_BALLS = 180;  // 30 overs/session
  const TEST_MATCH_BALLS = 2700;   // 450 overs total
  const MAX_COMM_LOG = 65;         // Hard cap to guarantee zero lag even after 400+ overs
  const MAX_SHOT_EVENTS = 45;      // Keep canvas redraw lightning-fast on 100+ overs
  const MAX_TEAM_SCORE = { T10: 250, T20I: 500, T25: 560, ODI: 800, TEST: 1100 };
  const SOFT_CAP_SCORE = { T10: 175, T20I: 360, T25: 400, ODI: 560, TEST: 820 };

  const BATTING_PLANS = {
    standard:       { label: "Normal Approach",         w: 0.000,  r: 0.00 },
    anchor:         { label: "Tik Kar Khelo (Anchor)",  w: -0.011, r: -0.07 },
    rotate:         { label: "Rotate Strike (Safe)",    w: -0.005, r: 0.02 },
    counter_attack: { label: "Counter-Attack Bowler",   w: 0.008,  r: 0.09 },
    power_surge:    { label: "All-Out Loft Surge",      w: 0.018,  r: 0.17 }
  };

  const BOWLING_PLANS = {
    standard:           { label: "Standard (No Trap)",        desc: "Normal bowling — wickets jaldi nahi girenge" },
    pitch_exploit:      { label: "Pitch Trap (Auto Exploit)", desc: "Pitch (Pace/Spin/Swing) ke hisaab se trap" },
    off_stump_corridor: { label: "4th-Stump + Slips",         desc: "Seam/Swing + Good/Full + Attacking/Offside" },
    short_ball_trap:    { label: "Short-Ball Bouncer Trap",   desc: "Fast + Short + Leg/Attacking Field" },
    spin_choke:         { label: "Spin Choke & Close-In",     desc: "Spinner + Good/Full + Attacking Field" },
    yorker_squeeze:     { label: "Death Yorker Squeeze",      desc: "Yorker + Boundary Riders vs Sloggers" }
  };

  const FIELD_PRESETS = {
    balanced: {
      label: "Balanced",
      desc: "5 inside ring & 4 on boundary",
      fielders: [
        { name: "1st Slip", x: 162, y: 74 }, { name: "Point", x: 102, y: 118 },
        { name: "Cover", x: 108, y: 170 }, { name: "Mid-Off", x: 148, y: 194 },
        { name: "Mid-On", x: 212, y: 194 }, { name: "Mid-Wkt", x: 256, y: 168 },
        { name: "Deep SqLg", x: 312, y: 118 }, { name: "Fine Leg", x: 256, y: 54 },
        { name: "Third Man", x: 102, y: 54 }
      ]
    },
    attacking: {
      label: "Attacking",
      desc: "3 Slips, Gully & Short Leg — High Wicket Chance!",
      fielders: [
        { name: "1st Slip", x: 166, y: 76 }, { name: "2nd Slip", x: 152, y: 80 },
        { name: "3rd Slip", x: 138, y: 86 }, { name: "Gully", x: 122, y: 102 },
        { name: "Point", x: 104, y: 126 }, { name: "Cover", x: 118, y: 166 },
        { name: "Mid-Off", x: 152, y: 192 }, { name: "Mid-On", x: 210, y: 192 },
        { name: "Short Leg", x: 204, y: 122 }
      ]
    },
    defensive: {
      label: "Defensive",
      desc: "5 Boundary Riders — Cuts 4s & 6s sharply!",
      fielders: [
        { name: "Third Man", x: 92, y: 48 }, { name: "Deep Point", x: 38, y: 126 },
        { name: "Deep Cover", x: 64, y: 206 }, { name: "Long-Off", x: 134, y: 246 },
        { name: "Long-On", x: 226, y: 246 }, { name: "Deep MidWk", x: 298, y: 202 },
        { name: "Deep SqLg", x: 322, y: 124 }, { name: "Mid-Off", x: 150, y: 184 },
        { name: "Mid-On", x: 210, y: 184 }
      ]
    },
    powerplay: {
      label: "Powerplay",
      desc: "7 Inside 30-Yd Ring, Max 2 Outside",
      fielders: [
        { name: "1st Slip", x: 162, y: 78 }, { name: "Point", x: 110, y: 118 },
        { name: "Cover", x: 118, y: 164 }, { name: "Mid-Off", x: 150, y: 192 },
        { name: "Mid-On", x: 210, y: 192 }, { name: "Mid-Wkt", x: 244, y: 164 },
        { name: "Sq Leg", x: 252, y: 118 }, { name: "Fine Leg", x: 266, y: 54 },
        { name: "Third Man", x: 94, y: 54 }
      ]
    },
    offside: {
      label: "Off-Side Trap",
      desc: "Packs Point, Cover & Extra Cover",
      fielders: [
        { name: "1st Slip", x: 160, y: 76 }, { name: "Third Man", x: 96, y: 52 },
        { name: "Deep Point", x: 42, y: 122 }, { name: "Point", x: 106, y: 118 },
        { name: "Cover", x: 108, y: 160 }, { name: "Deep Cover", x: 66, y: 204 },
        { name: "Mid-Off", x: 146, y: 196 }, { name: "Mid-On", x: 214, y: 194 },
        { name: "Sq Leg", x: 264, y: 122 }
      ]
    },
    legside: {
      label: "Leg-Side Trap",
      desc: "Packs Square Leg, Mid-Wicket & Fine Leg",
      fielders: [
        { name: "Point", x: 104, y: 122 }, { name: "Cover", x: 116, y: 170 },
        { name: "Mid-Off", x: 150, y: 196 }, { name: "Long-On", x: 224, y: 244 },
        { name: "Mid-Wkt", x: 246, y: 168 }, { name: "Deep MidWk", x: 300, y: 196 },
        { name: "Sq Leg", x: 254, y: 120 }, { name: "Deep SqLg", x: 320, y: 116 },
        { name: "Fine Leg", x: 264, y: 56 }
      ]
    }
  };

  function fmtOvers(balls) { return Math.floor(balls / 6) + "." + (balls % 6); }

  function isGenuineBowler(player) {
    return !!(player && player.bowlingStyle && player.bowlingStyle !== "None (Non-Bowler)");
  }

  function isWicketkeeper(player) {
    const r = (player && player.role ? player.role : "").toLowerCase();
    return r.includes("wicket") || r.includes("wk") || r.includes("keep");
  }

  function isSpinBowler(bowler) {
    const s = (bowler && bowler.bowlingStyle ? bowler.bowlingStyle : "").toLowerCase();
    return s.includes("spin") || s.includes("break") || s.includes("orthodox");
  }

  function getLivePitch(session) {
    const basePitch = (session && session.stadium && session.stadium.pitch) ? session.stadium.pitch : { batting: 7, pace: 6, spin: 6, swing: 6, dew: 5 };
    const isTest = session && session.format === "TEST";
    const tm = isTest ? session.testMeta : null;
    if (isTest && tm && tm.day >= 4) {
      return {
        batting: Math.max(3, basePitch.batting - (tm.day === 5 ? 1.5 : 0.8)),
        pace: basePitch.pace,
        spin: Math.min(10, basePitch.spin + (tm.day === 5 ? 2.5 : 1.5)),
        swing: basePitch.swing,
        dew: basePitch.dew
      };
    }
    return basePitch;
  }


  function classifyPitchType(pitch) {
    if (!pitch) return "Balanced";
    if (pitch.batting >= 9 && pitch.spin <= 6 && pitch.pace <= 6) return "Flat / Batting";
    if (pitch.pace >= 8 || pitch.swing >= 8) return "Green / Seaming";
    if (pitch.spin >= 8) return "Dusty / Turning";
    return "Balanced / Sporting";
  }

  function pickMatchWeather(pitch) {
    const r = Math.random();
    if (pitch && pitch.swing >= 8) return r < 0.55 ? "Overcast" : r < 0.85 ? "Humid" : "Sunny";
    if (pitch && pitch.spin >= 8) return r < 0.65 ? "Sunny" : "Humid";
    return r < 0.50 ? "Sunny" : r < 0.78 ? "Humid" : "Overcast";
  }

  function getBallAgeInfo(session, inn) {
    const isTest = session && session.format === "TEST";
    const balls = inn ? (inn.balls || 0) : 0;
    const ov = Math.floor(balls / 6);
    if (isTest) {
      const cycleOv = ov % 80;
      if (cycleOv < 15) return { phase: "NEW", label: "New Ball (" + cycleOv + " ov)", swingMod: 0.012, spinMod: -0.004, batMod: -0.04 };
      if (cycleOv >= 40) return { phase: "OLD", label: "Old Ball (" + cycleOv + " ov)", swingMod: 0.008, spinMod: 0.010, batMod: -0.02 };
      return { phase: "MID", label: "Mid Ball (" + cycleOv + " ov)", swingMod: 0.0, spinMod: 0.002, batMod: 0.02 };
    }
    const maxOv = inn ? (inn.maxOvers || 20) : 20;
    const ppEnd = maxOv <= 10 ? 3 : maxOv <= 20 ? 6 : 10;
    if (ov < ppEnd) return { phase: "NEW", label: "New Ball", swingMod: 0.010, spinMod: -0.003, batMod: -0.02 };
    if (ov >= Math.floor(maxOv * 0.7)) return { phase: "OLD", label: "Old Ball (Rev/Spin)", swingMod: 0.007, spinMod: 0.009, batMod: -0.01 };
    return { phase: "MID", label: "Middle Overs", swingMod: 0.0, spinMod: 0.002, batMod: 0.01 };
  }

  function getPlayerScoutReport(player) {
    if (!player) return { strengths: [], weaknesses: [] };
    const strengths = [];
    const weaknesses = [];
    const name = String(player.name || player.fullName || "Player");
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = ((hash << 5) - hash) + name.charCodeAt(i);
    hash = Math.abs(hash);

    const batSkill = Number(player.batSkill || player.baseBatSkill || 65);
    const bowlSkill = Number(player.bowlSkill || player.baseBowlSkill || 35);
    const isBwl = isGenuineBowler(player);
    const isSpin = isSpinBowler(player);
    const hand = player.battingHand === "LHB" ? "LHB" : "RHB";

    // Batting Strengths & Weaknesses
    const batStrPool = ["Cover Drive", "Pull & Hook", "Spin Hitter", "Death Finisher", "Gap Finder", "Straight Drive", "Sweep Master", "Pace Hitter"];
    const batWkPool = ["Short Ball / Bouncer", "Outside Off (4th Stump)", "Googly / Wrist Spin", "Yorker / Toe Crusher", "Early Swing", "Slow Off-Cutters", "Pulling High Pace"];
    if (batSkill >= 75) {
      strengths.push(batStrPool[hash % batStrPool.length]);
      strengths.push(batStrPool[(hash + 3) % batStrPool.length]);
    } else if (batSkill >= 55) {
      strengths.push(batStrPool[hash % batStrPool.length]);
    } else {
      strengths.push("Lower-Order Slog");
    }
    weaknesses.push(batWkPool[hash % batWkPool.length]);
    if (batSkill < 88) weaknesses.push(batWkPool[(hash + 2) % batWkPool.length]);

    // Bowling Strengths & Weaknesses
    if (isBwl) {
      const bwlStrPool = isSpin
        ? ["Sharp Turn", "Deceptive Googly", "Flight & Drift", "Arm Ball Trap", "Tight Economy"]
        : ["Deadly Yorker", "Late Outswing", "Sharp Bouncer", "Off-Cutter", "Seam Movement"];
      const bwlWkPool = isSpin
        ? ["Weak vs Sweep", "Struggles vs LHB", "Expensive in Dew", "Short Pitch Punished"]
        : ["Leaks on Leg Side", "Poor Death Control", "Struggles vs Pull Shot", "Struggles on Flat Pitch"];
      strengths.push("Bowl: " + bwlStrPool[(hash + 1) % bwlStrPool.length]);
      weaknesses.push("Bowl: " + bwlWkPool[(hash + 1) % bwlWkPool.length]);
    }
    return {
      hand,
      isBowler: isBwl,
      strengths: [...new Set(strengths)].slice(0, 3),
      weaknesses: [...new Set(weaknesses)].slice(0, 3)
    };
  }

  function getLiveMatchupTip(striker, bowler) {
    if (!striker || !bowler) return "Play according to pitch & ball age.";
    const bs = getPlayerScoutReport(striker);
    const bws = getPlayerScoutReport(bowler);
    const wk = bs.weaknesses[0] || "Good Length";
    const bwk = (bws.weaknesses.find((x) => x.startsWith("Bowl:")) || "Bowl: Loose Balls").replace("Bowl: ", "");
    return "Target Batter's weakness (" + wk + ") · Batter can attack Bowler's weakness (" + bwk + ")";
  }

  function evaluateBowlingPlanSynergy(session, inn, bowler, planKey, lengthKey) {
    const pk = BOWLING_PLANS[planKey] ? planKey : "standard";
    const len = lengthKey || "good";
    const pitch = getLivePitch(session);
    const spinB = isSpinBowler(bowler);
    const paceB = isGenuineBowler(bowler) && !spinB;
    const activeFielders = (inn && inn.fieldPositions && inn.fieldPositions.length === 9) ? inn.fieldPositions : cloneFielders((inn && inn.fieldPreset) || "balanced");
    const closeCatchers = activeFielders.filter((f) => Math.hypot(f.x - 180, f.y - 108) <= 68).length;
    const circleCounts = countFieldersInsideCircle(activeFielders);
    const preset = (inn && inn.fieldPreset) || "balanced";

    if (pk === "standard") {
      return {
        synergy: 0.12,
        tier: "WEAK",
        label: "NO TRAP",
        tip: "Pitch Pace " + pitch.pace + " · Spin " + pitch.spin + " · Swing " + pitch.swing + " — Wicket ke liye Plan chunein!"
      };
    }

    let score = 0;
    let tip = "";

    if (pk === "pitch_exploit") {
      const spinTrack = pitch.spin >= pitch.pace && pitch.spin >= pitch.swing;
      if (spinTrack) {
        if (spinB) {
          score += 0.42;
          if (pitch.spin >= 7) score += 0.23; else if (pitch.spin >= 5) score += 0.12;
          if (len === "good" || len === "full") score += 0.18;
          if (preset === "attacking" || closeCatchers >= 2) score += 0.17;
          tip = score >= 0.75 ? ("Spin " + pitch.spin + "/10 + Spinner + Close Catchers = LETHAL!") : "Spin Track (" + pitch.spin + "/10) — Good/Full + Attacking Field lagayein!";
        } else {
          score = 0.14;
          tip = "Spin Track (" + pitch.spin + "/10) hai — Spinner laakar pitch ka fayda uthayein!";
        }
      } else {
        if (paceB) {
          const dom = Math.max(pitch.pace, pitch.swing);
          score += 0.42;
          if (dom >= 7) score += 0.23; else if (dom >= 5) score += 0.12;
          if (pitch.pace >= pitch.swing ? (len === "short" || len === "good") : (len === "full" || len === "good")) score += 0.18;
          if (preset === "attacking" || preset === "offside" || closeCatchers >= 2) score += 0.17;
          tip = score >= 0.75 ? ("Pace/Swing " + dom + "/10 + Fast Bowler + Slips = LETHAL!") : "Pace/Swing (" + dom + "/10) — Good/Full/Short + Attacking/Offside Field set karein!";
        } else {
          score = 0.14;
          tip = "Pace/Swing Track (" + Math.max(pitch.pace, pitch.swing) + "/10) hai — Fast Bowler lagayein!";
        }
      }
    } else if (pk === "off_stump_corridor") {
      if (paceB) score += 0.35; else score += 0.10;
      if (pitch.swing >= 7 || pitch.pace >= 7) score += 0.22; else score += 0.10;
      if (len === "good" || len === "full") score += 0.20;
      if (preset === "attacking" || preset === "offside" || closeCatchers >= 2) score += 0.23;
      tip = !paceB ? "4th-Stump Plan ke liye Fast/Swing bowler behtar hai!" : (score >= 0.75 ? "Corridor + Slips Trap LOCKED! Edge lagne ke high chances!" : "Good/Full length + Attacking/Off-Side field set karein!");
    } else if (pk === "short_ball_trap") {
      if (paceB) score += 0.35; else score += 0.05;
      if (pitch.pace >= 7) score += 0.25; else if (pitch.pace >= 5) score += 0.10;
      if (len === "short") score += 0.22;
      if (preset === "legside" || preset === "attacking") score += 0.18;
      tip = !paceB ? "Short-Ball Trap sirf Fast Bowlers ke saath kaam karta hai!" : (len !== "short" ? "Length ko 'Short / Bouncer' set karein!" : (score >= 0.75 ? "Bouncer + Leg-Side Trap LETHAL!" : "Leg-Side ya Attacking field lagayein!"));
    } else if (pk === "spin_choke") {
      if (spinB) score += 0.40; else score += 0.06;
      if (pitch.spin >= 7) score += 0.24; else if (pitch.spin >= 5) score += 0.12;
      if (len === "good" || len === "full") score += 0.18;
      if (preset === "attacking" || closeCatchers >= 2) score += 0.18;
      tip = !spinB ? "Spin Choke ke liye Spinner bowl karein!" : (score >= 0.75 ? "Spin Choke + Close Fielders = Wicket Pressure!" : "Good/Full length + Attacking field se batter ko fasayein!");
    } else if (pk === "yorker_squeeze") {
      if (len === "yorker") score += 0.42; else score += 0.10;
      if (preset === "defensive" || circleCounts.outside >= 4) score += 0.28; else score += 0.10;
      if (paceB) score += 0.20; else score += 0.12;
      if (session && session.format !== "TEST") score += 0.10;
      tip = len !== "yorker" ? "Length ko 'Yorker' par set karein!" : (score >= 0.75 ? "Death Yorker + Boundary Riders = Sloggers Trapped!" : "Defensive / Boundary field lagayein!");
    }

    score = Math.max(0.08, Math.min(1.0, score));
    const tier = score >= 0.75 ? "LETHAL" : score >= 0.45 ? "GOOD" : "WEAK";
    const label = tier === "LETHAL" ? "LETHAL TRAP!" : tier === "GOOD" ? "GOOD PLAN" : "MISMATCH";
    return { synergy: score, tier, label, tip };
  }

  function calcMentalBonus(player) {
    const conf = typeof player.confidence === "number" ? player.confidence : 70;
    const fScore = typeof player.formScore === "number" ? player.formScore : (player.form === "HOT" ? 76 : player.form === "COLD" ? 28 : 60);
    const fat = typeof player.fatigue === "number" ? player.fatigue : 0;
    const confB = conf >= 90 ? 6 : conf >= 75 ? 4 : conf >= 60 ? 2 : conf >= 40 ? 0 : -4;
    const formB = fScore >= 85 ? 5 : fScore >= 70 ? 3 : fScore >= 35 ? 0 : -4;
    const fatP = fat >= 70 ? -4 : fat >= 45 ? -2 : 0;
    return { conf, fScore, fat, bonus: confB + formB + fatP };
  }

  function cloneFielders(presetKey) {
    const pr = FIELD_PRESETS[presetKey] || FIELD_PRESETS.balanced;
    return pr.fielders.map((f) => ({ name: f.name, x: f.x, y: f.y }));
  }

  function isInside30Yard(x, y) {
    const dx = (x - 180) / 90;
    const dy = (y - 142) / 66;
    return (dx * dx + dy * dy) <= 1.04;
  }

  function countFieldersInsideCircle(positions) {
    const list = positions || FIELD_PRESETS.balanced.fielders;
    let inside = 0;
    list.forEach((f) => { if (isInside30Yard(f.x, f.y)) inside++; });
    return { inside, outside: list.length - inside };
  }

  function applyFieldPreset(inn, presetKey) {
    if (!inn) return;
    const key = FIELD_PRESETS[presetKey] ? presetKey : "balanced";
    inn.fieldPreset = key;
    inn.fieldPositions = cloneFielders(key);
  }

  function nextMilestone(val, list) {
    for (const m of list) { if (val < m) return m; }
    return null;
  }

  function pickWeighted(items, weightFn) {
    let total = 0;
    const weights = items.map((it) => {
      const w = Math.max(1, Number(weightFn(it)) || 1);
      total += w;
      return w;
    });
    let r = Math.random() * total;
    for (let i = 0; i < items.length; i++) {
      r -= weights[i];
      if (r <= 0) return items[i];
    }
    return items[0];
  }

  function getBowlerVariations(player) {
    const HQ = window.AbristanHQ;
    const grp = HQ.getBowlingGroup ? HQ.getBowlingGroup(player.bowlingStyle) : "NONE";
    if (grp === "NONE" || !HQ.BOWLING_VARIATION_CATALOG || !HQ.BOWLING_VARIATION_CATALOG[grp]) {
      return (HQ.BOWLING_VARIATION_CATALOG && HQ.BOWLING_VARIATION_CATALOG.MEDIUM_FAST)
        ? HQ.BOWLING_VARIATION_CATALOG.MEDIUM_FAST.variations
        : [{ num: 1, name: "Stock Ball", tag: "pace" }];
    }
    return HQ.BOWLING_VARIATION_CATALOG[grp].variations;
  }

  function pickDelivery(bowler, pitch, isOldBall, preferredVarNum) {
    const vars = bowler.varList;
    if (preferredVarNum) {
      const exact = vars.find((v) => v.num === Number(preferredVarNum));
      if (exact) return exact;
    }
    return pickWeighted(vars, (v) => {
      const skill = (bowler.bowlVariations && bowler.bowlVariations[String(v.num)]) || bowler.bowlSkill || 70;
      let bonus = 0;
      if (v.tag === "spin") bonus += (pitch.spin - 5) * 4;
      if (v.tag === "swing") bonus += (pitch.swing - 5) * 4 + (v.name.includes("Reverse") && isOldBall ? 15 : 0);
      if (v.tag === "pace" || v.tag === "seam") bonus += (pitch.pace - 5) * 4;
      return Math.max(10, skill + bonus);
    });
  }

  function pickBattingShot(batter, runs, preferredShotNum) {
    const HQ = window.AbristanHQ;
    const hand = batter.battingHand === "LHB" ? "LHB" : "RHB";
    const map = (HQ.BATTING_SHOT_MAPS && HQ.BATTING_SHOT_MAPS[hand]) ? HQ.BATTING_SHOT_MAPS[hand].shots : [{ num: 1, name: "Drive", x: 160, y: 190 }];
    if (preferredShotNum) {
      const exact = map.find((s) => s.num === Number(preferredShotNum));
      if (exact) return exact;
    }
    return pickWeighted(map, (s) => {
      const skill = (batter.shotSkills && batter.shotSkills[String(s.num)]) || batter.batSkill || 70;
      let bonus = 0;
      if (runs === 6 && (s.num === 1 || s.num === 6 || s.num === 7 || s.num === 11 || s.num === 12)) bonus += 16;
      if (runs === 4 && (s.num === 2 || s.num === 3 || s.num === 4 || s.num === 10)) bonus += 14;
      return Math.max(10, skill + bonus);
    });
  }

  function maxOversForBowler(format, maxInningsOvers) {
    if (format === "T20I") return 4;
    if (format === "T25") return 5;
    if (format === "T10") return 2;
    if (format === "ODI") return 10;
    return maxInningsOvers || 450;
  }

  // Strictly sorts a squad into proper batting lineup order (Batters -> WK -> Bat AR -> Bowl AR -> Bowlers)
  function batRoleRank(p) {
    const r = ((p && p.role) || "").toLowerCase();
    if (r.includes("open")) return 1;
    if (r.includes("wicket") || r.includes("wk") || r.includes("keep")) return 3;
    if (r.includes("batting all")) return 4;
    if (r.includes("bowling all")) return 5;
    if (r.includes("all")) return 4;
    if (r.includes("bat")) return 2;
    if (r.includes("fast") || r.includes("spin") || r.includes("bowl") || r.includes("pac")) return 6;
    return 5;
  }

  function sortBattingOrder(players) {
    return [...(players || [])].sort((a, b) => {
      const ra = batRoleRank(a), rb = batRoleRank(b);
      if (ra !== rb) return ra - rb;
      return (b.batSkill || 0) - (a.batSkill || 0);
    });
  }

  function getPhaseBucket(format, ballNumberInInn, testSession) {
    if (format === "TEST") {
      return testSession === 1 ? "pp" : (testSession === 2 ? "mid" : "death");
    }
    const overIdx = Math.floor((ballNumberInInn - 1) / 6) + 1;
    if (format === "T10") return overIdx <= 2 ? "pp" : overIdx <= 7 ? "mid" : "death";
    if (format === "T25") return overIdx <= 5 ? "pp" : overIdx <= 19 ? "mid" : "death";
    if (format === "T20I") return overIdx <= 6 ? "pp" : overIdx <= 15 ? "mid" : "death";
    return overIdx <= 10 ? "pp" : overIdx <= 40 ? "mid" : "death"; // ODI
  }

  function buildInningsState({ teamObj, bowlTeamObj, batSquad, bowlSquad, format, maxOvers, target, isFollowOn }) {
    const batters = batSquad.slice(0, 11).map((p) => {
      const priorRuns = (p.career && p.career[format]) ? (p.career[format].runs || 0) : 0;
      const mb = calcMentalBonus(p);
      return {
        id: p.id, name: p.fullName,
        baseBatSkill: p.batSkill || 72,
        confidence: mb.conf, formScore: mb.fScore,
        form: p.form || (mb.fScore >= 85 ? "ON FIRE" : mb.fScore >= 70 ? "HOT" : mb.fScore < 35 ? "COLD" : "NORMAL"),
        skillBonus: mb.bonus,
        batSkill: Math.max(20, Math.min(99, (p.batSkill || 72) + mb.bonus)),
        battingHand: p.battingHand === "LHB" ? "LHB" : "RHB",
        shotSkills: p.shotSkills || {},
        runs: 0, balls: 0, fours: 0, sixes: 0, out: false, howOut: "NOT OUT",
        priorRuns, targetCareerM: nextMilestone(priorRuns, RUN_MILESTONES),
        prior50Streak: (p.career && p.career[format]) ? (p.career[format].cur50Streak || 0) : 0,
        prior100Streak: (p.career && p.career[format]) ? (p.career[format].cur100Streak || 0) : 0,
        streak4s: 0, streak6s: 0,
        htFours: 0, s6Fours: 0, htSixes: 0, s6Sixes: 0,
        nearCareerWarned: false, hitCareerDone: false,
        near50Warned: false, hit50: false, ballsTo50: 0, near100Warned: false, hit100: false, ballsTo100: 0
      };
    });

    const xiBowl11 = bowlSquad.slice(0, 11);
    const genuineBowlPool = xiBowl11.filter((p) => isGenuineBowler(p));
    const usableBowlPool = [...genuineBowlPool];
    // Guarantee at least 5 bowling options in XI so 2-over (T10) / 4-over (T20I) / 10-over (ODI) limits NEVER force 1 bowler to bowl every over!
    if (usableBowlPool.length < 5) {
      const partTimers = xiBowl11
        .filter((p) => !usableBowlPool.includes(p) && !isWicketkeeper(p))
        .sort((a, b) => (b.bowlSkill || 30) - (a.bowlSkill || 30));
      const extras = [...partTimers, ...xiBowl11.filter((p) => !usableBowlPool.includes(p) && !partTimers.includes(p))];
      for (let k = 0; k < extras.length && usableBowlPool.length < 5; k++) {
        usableBowlPool.push({
          ...extras[k],
          bowlingStyle: "Right Arm Fast Medium",
          bowlSkill: Math.max(44, extras[k].bowlSkill || 44),
          _partTime: true
        });
      }
    }
    const bowlers = [...usableBowlPool]
      .sort((a, b) => {
        const ptA = a._partTime ? 1 : 0, ptB = b._partTime ? 1 : 0;
        if (ptA !== ptB) return ptA - ptB;
        return (b.bowlSkill || 40) - (a.bowlSkill || 40);
      })
      .slice(0, 11)
      .map((p) => {
        const priorW = (p.career && p.career[format]) ? (p.career[format].wickets || 0) : 0;
        const mb = calcMentalBonus(p);
        return {
          id: p.id, name: p.fullName,
          baseBowlSkill: p.bowlSkill || 45,
          confidence: mb.conf, formScore: mb.fScore,
          form: p.form || (mb.fScore >= 85 ? "ON FIRE" : mb.fScore >= 70 ? "HOT" : mb.fScore < 35 ? "COLD" : "NORMAL"),
          skillBonus: mb.bonus,
          bowlSkill: Math.max(18, Math.min(99, (p.bowlSkill || 45) + mb.bonus)),
          bowlingStyle: p.bowlingStyle || "None (Non-Bowler)",
          _partTime: !!p._partTime,
          bowlVariations: p.bowlVariations || {},
          varList: getBowlerVariations(p),
          balls: 0, runs: 0, wickets: 0, maidens: 0, overRuns: 0,
          streakWkts: 0, streakMaidens: 0,
          htWickets: 0, s6Wickets: 0, htMaidens: 0, s6Maidens: 0,
          priorW, targetWktM: nextMilestone(priorW, WKT_MILESTONES),
          nearWktWarned: false, hitWktDone: false, near5ferWarned: false, hit5fer: false
        };
      });

    // Lightweight Fielding & Wicketkeeping roster snapshot for dismissals
    const wkObj = bowlSquad.find((p) => isWicketkeeper(p)) || bowlSquad[0] || { id: "", fullName: "WK" };
    const fieldersRoster = bowlSquad.slice(0, 11).map((p) => ({
      id: p.id, name: p.fullName, isWK: p.id === wkObj.id, catches: 0, runOuts: 0, wkCatches: 0, stumpings: 0
    }));

    const commentary = [];
    if (isFollowOn) {
      commentary.push({ type: "milestone-hit", text: "[FOLLOW-ON ENFORCED] " + teamObj.name + " asked to bat again!" });
    }

    const b1Name = batters[0] ? batters[0].name : "Bat 1";
    const b2Name = batters[1] ? batters[1].name : "Bat 2";

    return {
      team: teamObj.name, teamCode: teamObj.code,
      bowlTeam: bowlTeamObj.name, bowlTeamCode: bowlTeamObj.code,
      runs: 0, extras: 0, wickets: 0, balls: 0,
      maxOvers, maxBalls: maxOvers * 6,
      oversText: "0.0",
      target: target !== undefined ? target : null,
      declared: false,
      isFollowOn: !!isFollowOn,
      batters, bowlers, fieldersRoster,
      striker: 0, nonStriker: 1, nextBat: 2,
      activeBowlerIdx: 0, lastOverBowlerIdx: -1,
      overPlan: {},
      fieldPreset: format === "TEST" ? "attacking" : "balanced",
      fieldPositions: cloneFielders(format === "TEST" ? "attacking" : "balanced"),
      fow: [],
      partnerships: [{ wkt: 1, bat1: b1Name, bat2: b2Name, runs: 0, balls: 0, active: true }],
      phaseRuns: { pp: 0, mid: 0, death: 0 },
      dotPressure: 0,
      bouncersThisOver: 0,
      isFreeHit: false,
      drsBatLeft: 2,
      drsBowlLeft: 2,
      pendingDrs: null,
      streakEvents: [],
      lastBalls: [],
      shotEvents: [],
      variationWickets: {},
      commentary,
      completed: false
    };
  }

  function getTeamTotalRuns(session, code) {
    return (session.innings || []).reduce((sum, inn) => sum + (inn.teamCode === code ? inn.runs : 0), 0);
  }

  function getTestStatusMeta(session) {
    if (!session || session.format !== "TEST" || !session.innings.length) return null;
    const inn = session.innings[session.currentInningsIdx];
    const tm = session.testMeta;
    const remBalls = tm ? Math.max(0, TEST_MATCH_BALLS - tm.totalMatchBalls) : 0;
    const remOvers = fmtOvers(remBalls);
    if (session.currentInningsIdx === 0) {
      return {
        badge: "1ST INNINGS",
        text: inn.teamCode + " batting first (" + remOvers + " ov left in match)",
        kind: "neutral",
        isFourthInnings: false,
        remBalls, remOvers
      };
    }
    const batTotal = getTeamTotalRuns(session, inn.teamCode);
    const bowlTotal = getTeamTotalRuns(session, inn.bowlTeamCode);
    const diff = batTotal - bowlTotal;
    if (inn.target !== null) {
      const need = Math.max(0, inn.target - inn.runs);
      const rrr = remBalls > 0 ? (need / (remBalls / 6)).toFixed(2) : "0.00";
      return {
        badge: "4TH INNINGS TARGET " + inn.target,
        text: inn.teamCode + " need " + need + " runs to win (" + remOvers + " ov left · RRR " + rrr + ")",
        kind: "target",
        isFourthInnings: true,
        target: inn.target,
        need,
        remBalls, remOvers, rrr
      };
    }
    if (diff > 0) {
      return {
        badge: "LEAD +" + diff,
        text: inn.teamCode + " LEAD by " + diff + " runs (" + remOvers + " ov left)",
        kind: "lead",
        isFourthInnings: false,
        diff, remBalls, remOvers
      };
    }
    if (diff < 0) {
      return {
        badge: "TRAIL -" + Math.abs(diff),
        text: inn.teamCode + " TRAIL by " + Math.abs(diff) + " runs (" + remOvers + " ov left)",
        kind: "trail",
        isFourthInnings: false,
        diff, remBalls, remOvers
      };
    }
    return {
      badge: "SCORES LEVEL",
      text: "Scores Level! (" + remOvers + " ov left)",
      kind: "neutral",
      isFourthInnings: false,
      diff: 0, remBalls, remOvers
    };
  }

  function getTestLeadText(session) {
    const m = getTestStatusMeta(session);
    return m ? m.text : "";
  }

  function getBowlerOverCap(session) {
    const inn = session.innings[session.currentInningsIdx];
    return maxOversForBowler(session.format, inn ? inn.maxOvers : 50);
  }

  function isBowlerEligible(session, inn, bIdx) {
    if (bIdx < 0 || bIdx >= inn.bowlers.length) return false;
    const cap = maxOversForBowler(session.format, inn.maxOvers);
    const bw = inn.bowlers[bIdx];
    if (!bw || (!isGenuineBowler(bw) && !bw._partTime)) return false;
    if (Math.floor(bw.balls / 6) >= cap) return false;
    if (bIdx === inn.lastOverBowlerIdx && inn.bowlers.length > 1) return false;
    return true;
  }

  function pickNextBowlerIdx(session, inn, preferredBowlerId) {
    const overNum = Math.floor(inn.balls / 6) + 1;
    if (preferredBowlerId) {
      const idx = inn.bowlers.findIndex((b) => b.id === preferredBowlerId);
      if (idx !== -1 && isBowlerEligible(session, inn, idx)) return idx;
    }
    const plannedId = inn.overPlan && inn.overPlan[String(overNum)];
    if (plannedId) {
      const idx = inn.bowlers.findIndex((b) => b.id === plannedId);
      if (idx !== -1 && isBowlerEligible(session, inn, idx)) return idx;
    }

    // Collect all eligible bowlers (strictly under cap & did not bowl previous over)
    const eligible = [];
    for (let i = 0; i < inn.bowlers.length; i++) {
      if (isBowlerEligible(session, inn, i)) eligible.push(i);
    }
    if (eligible.length > 0) {
      // Rotate cleanly: prefer genuine bowlers over part-timers, then fewest overs bowled, then top skill!
      eligible.sort((ia, ib) => {
        const a = inn.bowlers[ia], b = inn.bowlers[ib];
        const ptA = a._partTime ? 1 : 0, ptB = b._partTime ? 1 : 0;
        if (ptA !== ptB) return ptA - ptB;
        const ovA = Math.floor(a.balls / 6), ovB = Math.floor(b.balls / 6);
        if (ovA !== ovB) return ovA - ovB;
        return (b.bowlSkill || 40) - (a.bowlSkill || 40);
      });
      return eligible[0];
    }

    // Emergency fallback if somehow all bowlers hit quota: pick anyone who didn't bowl last over with fewest balls
    let bestFallback = 0, bestBalls = 1e9;
    for (let i = 0; i < inn.bowlers.length; i++) {
      if (i === inn.lastOverBowlerIdx && inn.bowlers.length > 1) continue;
      if (inn.bowlers[i].balls < bestBalls) {
        bestBalls = inn.bowlers[i].balls;
        bestFallback = i;
      }
    }
    return bestFallback;
  }

  function autoFillBowlingPlan(session) {
    const inn = session.innings[session.currentInningsIdx];
    if (!inn) return {};
    const cap = maxOversForBowler(session.format, inn.maxOvers);
    const startOver = Math.floor(inn.balls / 6) + 1;
    const endOver = session.format === "TEST" ? Math.min(450, startOver + 29) : inn.maxOvers;
    const usedOvers = {};
    inn.bowlers.forEach((b) => { usedOvers[b.id] = Math.floor(b.balls / 6); });
    let pool = inn.bowlers.filter((b) => isGenuineBowler(b));
    if (!pool.length) pool = inn.bowlers.slice(0, 5);
    let prevId = (inn.lastOverBowlerIdx >= 0 && inn.bowlers[inn.lastOverBowlerIdx]) ? inn.bowlers[inn.lastOverBowlerIdx].id : null;
    if (inn.balls % 6 !== 0 && inn.bowlers[inn.activeBowlerIdx]) prevId = inn.bowlers[inn.activeBowlerIdx].id;

    const plan = { ...(inn.overPlan || {}) };
    for (let ov = startOver; ov <= endOver; ov++) {
      if (ov === startOver && inn.balls % 6 !== 0 && inn.bowlers[inn.activeBowlerIdx]) {
        plan[String(ov)] = inn.bowlers[inn.activeBowlerIdx].id;
        continue;
      }
      const candidates = pool
        .filter((b) => b.id !== prevId && (usedOvers[b.id] || 0) < cap)
        .sort((a, b) => (usedOvers[a.id] - usedOvers[b.id]) || (b.bowlSkill - a.bowlSkill));
      const chosen = candidates[0] || inn.bowlers.find((b) => b.id !== prevId && (usedOvers[b.id] || 0) < cap) || inn.bowlers[0];
      if (chosen) {
        plan[String(ov)] = chosen.id;
        usedOvers[chosen.id] = (usedOvers[chosen.id] || 0) + 1;
        prevId = chosen.id;
      }
    }
    inn.overPlan = plan;
    return plan;
  }

  function finalizeMatch(session, winnerObj, summaryText) {
    session.status = "FINISHED";
    session.winner = winnerObj || null;
    session.summary = summaryText;
    // Mark winning margin metadata for team records
    const allBats = session.innings.flatMap((i) => i.batters).sort((a, b) => b.runs - a.runs);
    const allBowls = session.innings.flatMap((i) => i.bowlers).sort((a, b) => (b.wickets - a.wickets) || (a.runs - b.runs));
    if (allBowls[0] && allBowls[0].wickets >= 4 && (!allBats[0] || allBats[0].runs < 85)) {
      session.motm = allBowls[0].name + " (" + allBowls[0].wickets + "/" + allBowls[0].runs + ")";
      session.motmPlayerId = allBowls[0].id || null;
      session.motmPlayerName = allBowls[0].name || "";
    } else if (allBats[0]) {
      session.motm = allBats[0].name + " (" + allBats[0].runs + " off " + allBats[0].balls + "b)";
      session.motmPlayerId = allBats[0].id || null;
      session.motmPlayerName = allBats[0].name || "";
    } else {
      session.motm = "-";
      session.motmPlayerId = null;
      session.motmPlayerName = "";
    }
  }

  function getTeamAndSquad(session, code) {
    if (code === session.teamA.code) return { team: session.teamA, squad: session.squadA };
    return { team: session.teamB, squad: session.squadB };
  }

  function startTestInnings3(session, enforceFollowOn) {
    const team1Code = session.innings[0].teamCode;
    const team2Code = session.innings[0].bowlTeamCode;
    const t1 = getTeamAndSquad(session, team1Code);
    const t2 = getTeamAndSquad(session, team2Code);
    if (session.testMeta) {
      session.testMeta.followOnEnforced = !!enforceFollowOn;
      session.testMeta.awaitingFollowOn = false;
    }
    const batSide = enforceFollowOn ? t2 : t1;
    const bowlSide = enforceFollowOn ? t1 : t2;
    const remOvers = Math.max(1, Math.ceil((TEST_MATCH_BALLS - (session.testMeta ? session.testMeta.totalMatchBalls : 0)) / 6));
    session.innings.push(buildInningsState({
      teamObj: batSide.team, bowlTeamObj: bowlSide.team,
      batSquad: batSide.squad, bowlSquad: bowlSide.squad,
      format: "TEST", maxOvers: remOvers, target: null, isFollowOn: !!enforceFollowOn
    }));
    session.currentInningsIdx = 2;
    session.status = "LIVE";
    return session;
  }

  function chooseFollowOn(session, enforce) {
    if (!session || session.status !== "FOLLOW_ON_DECISION") return session;
    return startTestInnings3(session, !!enforce);
  }

  function advanceToNextInningsOrFinish(session) {
    const curInn = session.innings[session.currentInningsIdx];
    curInn.completed = true;
    const isTest = session.format === "TEST";

    if (isTest) {
      const tm = session.testMeta;
      const team1Code = session.innings[0].teamCode;
      const team2Code = session.innings[0].bowlTeamCode;
      const t1 = getTeamAndSquad(session, team1Code);
      const t2 = getTeamAndSquad(session, team2Code);

      if (session.currentInningsIdx === 3) {
        const inn4 = session.innings[3];
        const batSide = getTeamAndSquad(session, inn4.teamCode);
        const bowlSide = getTeamAndSquad(session, inn4.bowlTeamCode);
        if (inn4.target !== null && inn4.runs >= inn4.target) {
          finalizeMatch(session, batSide.team, batSide.team.name + " WON BY " + (10 - inn4.wickets) + " WICKETS");
          return { inningsEnded: true, matchEnded: true };
        }
        if (inn4.wickets >= 10) {
          if (inn4.target !== null && inn4.runs === inn4.target - 1) {
            finalizeMatch(session, null, "TEST MATCH TIED!");
          } else {
            const margin = Math.max(1, (inn4.target || 1) - 1 - inn4.runs);
            finalizeMatch(session, bowlSide.team, bowlSide.team.name + " WON BY " + margin + " RUNS");
          }
          return { inningsEnded: true, matchEnded: true };
        }
        finalizeMatch(session, null, "TEST MATCH DRAWN (450 OVERS)");
        return { inningsEnded: true, matchEnded: true };
      }

      if (tm && tm.totalMatchBalls >= TEST_MATCH_BALLS) {
        if (session.currentInningsIdx === 2) {
          const t1Tot = getTeamTotalRuns(session, team1Code);
          const t2Tot = getTeamTotalRuns(session, team2Code);
          if (tm.followOnEnforced && t2Tot < t1Tot && curInn.wickets >= 10) {
            finalizeMatch(session, t1.team, t1.team.name + " WON BY AN INNINGS & " + (t1Tot - t2Tot) + " RUNS");
            return { inningsEnded: true, matchEnded: true };
          }
          if (!tm.followOnEnforced && t1Tot < t2Tot && curInn.wickets >= 10) {
            finalizeMatch(session, t2.team, t2.team.name + " WON BY AN INNINGS & " + (t2Tot - t1Tot) + " RUNS");
            return { inningsEnded: true, matchEnded: true };
          }
        }
        finalizeMatch(session, null, "TEST MATCH DRAWN (450 OVERS)");
        return { inningsEnded: true, matchEnded: true };
      }

      if (session.currentInningsIdx === 0) {
        const remOvers = Math.max(1, Math.ceil((TEST_MATCH_BALLS - tm.totalMatchBalls) / 6));
        session.innings.push(buildInningsState({
          teamObj: t2.team, bowlTeamObj: t1.team, batSquad: t2.squad, bowlSquad: t1.squad,
          format: "TEST", maxOvers: remOvers, target: null
        }));
        session.currentInningsIdx = 1;
        return { inningsEnded: true, matchEnded: false };
      }

      if (session.currentInningsIdx === 1) {
        const lead = session.innings[0].runs - session.innings[1].runs;
        if (lead >= 200) {
          if (team1Code === (session.userCode || "ABR") && !session.skipInteractiveDecisions) {
            tm.awaitingFollowOn = true;
            session.status = "FOLLOW_ON_DECISION";
            return { inningsEnded: true, matchEnded: false, awaitingFollowOn: true };
          }
          const remBalls = TEST_MATCH_BALLS - tm.totalMatchBalls;
          startTestInnings3(session, lead >= 225 || remBalls <= 1350);
          return { inningsEnded: true, matchEnded: false };
        }
        startTestInnings3(session, false);
        return { inningsEnded: true, matchEnded: false };
      }

      if (session.currentInningsIdx === 2) {
        const t1Tot = getTeamTotalRuns(session, team1Code);
        const t2Tot = getTeamTotalRuns(session, team2Code);
        if (tm.followOnEnforced) {
          if (t2Tot < t1Tot) {
            finalizeMatch(session, t1.team, t1.team.name + " WON BY AN INNINGS & " + (t1Tot - t2Tot) + " RUNS");
            return { inningsEnded: true, matchEnded: true };
          }
          const target = Math.max(1, t2Tot - t1Tot + 1);
          const remOvers = Math.max(1, Math.ceil((TEST_MATCH_BALLS - tm.totalMatchBalls) / 6));
          session.innings.push(buildInningsState({
            teamObj: t1.team, bowlTeamObj: t2.team, batSquad: t1.squad, bowlSquad: t2.squad,
            format: "TEST", maxOvers: remOvers, target
          }));
          session.currentInningsIdx = 3;
          return { inningsEnded: true, matchEnded: false };
        } else {
          if (t1Tot < t2Tot) {
            finalizeMatch(session, t2.team, t2.team.name + " WON BY AN INNINGS & " + (t2Tot - t1Tot) + " RUNS");
            return { inningsEnded: true, matchEnded: true };
          }
          const target = Math.max(1, t1Tot - t2Tot + 1);
          const remOvers = Math.max(1, Math.ceil((TEST_MATCH_BALLS - tm.totalMatchBalls) / 6));
          session.innings.push(buildInningsState({
            teamObj: t2.team, bowlTeamObj: t1.team, batSquad: t2.squad, bowlSquad: t1.squad,
            format: "TEST", maxOvers: remOvers, target
          }));
          session.currentInningsIdx = 3;
          return { inningsEnded: true, matchEnded: false };
        }
      }
    }

    // Limited Overs (ODI / T20I / T10)
    if (session.currentInningsIdx === 0) {
      const prevBatIsA = curInn.teamCode === session.teamA.code;
      const nextBatTeam = prevBatIsA ? session.teamB : session.teamA;
      const nextBowlTeam = prevBatIsA ? session.teamA : session.teamB;
      const nextBatSq = prevBatIsA ? session.squadB : session.squadA;
      const nextBowlSq = prevBatIsA ? session.squadA : session.squadB;
      const nextOvers = session.format === "T10" ? 10 : session.format === "T25" ? 25 : session.format === "T20I" ? 20 : 50;
      session.innings.push(buildInningsState({
        teamObj: nextBatTeam, bowlTeamObj: nextBowlTeam, batSquad: nextBatSq, bowlSquad: nextBowlSq,
        format: session.format, maxOvers: nextOvers, target: session.innings[0].runs + 1
      }));
      session.currentInningsIdx = 1;
      return { inningsEnded: true, matchEnded: false };
    }

    const firstTeam = session.innings[0].teamCode === session.teamA.code ? session.teamA : session.teamB;
    const secondTeam = firstTeam.code === session.teamA.code ? session.teamB : session.teamA;
    const inn1 = session.innings[0], inn2 = session.innings[1];
    if (inn2.runs > inn1.runs) {
      finalizeMatch(session, secondTeam, secondTeam.name + " WON BY " + (10 - inn2.wickets) + " WICKETS");
    } else if (inn1.runs > inn2.runs) {
      finalizeMatch(session, firstTeam, firstTeam.name + " WON BY " + (inn1.runs - inn2.runs) + " RUNS");
    } else {
      const simOneSuperOver = (batSide, bowlSide) => {
        const top3 = (batSide.squad || []).slice(0, 3);
        const bestBowl = [...(bowlSide.squad || [])].sort((a, b) => (b.bowlSkill || 40) - (a.bowlSkill || 40))[0] || { bowlSkill: 75 };
        let runs = 0, wkts = 0;
        for (let b = 0; b < 6 && wkts < 2; b++) {
          const bat = top3[Math.min(wkts, top3.length - 1)] || { batSkill: 75 };
          const edge = ((bat.batSkill || 75) - (bestBowl.bowlSkill || 75)) / 220;
          const r = Math.random() + edge;
          if (Math.random() < 0.14 - edge * 0.25) { wkts++; }
          else if (r > 0.80) runs += 6;
          else if (r > 0.56) runs += 4;
          else if (r > 0.36) runs += 2;
          else if (r > 0.15) runs += 1;
        }
        return { runs, wkts };
      };
      const t1Obj = getTeamAndSquad(session, firstTeam.code);
      const t2Obj = getTeamAndSquad(session, secondTeam.code);
      let so1 = simOneSuperOver(t2Obj, t1Obj);
      let so2 = simOneSuperOver(t1Obj, t2Obj);
      if (so1.runs === so2.runs) {
        so1 = simOneSuperOver(t2Obj, t1Obj);
        so2 = simOneSuperOver(t1Obj, t2Obj);
      }
      const soWin = so1.runs > so2.runs ? secondTeam : (so2.runs > so1.runs ? firstTeam : (Math.random() < 0.5 ? firstTeam : secondTeam));
      session.superOver = {
        team1: secondTeam.code, score1: so1.runs + "/" + so1.wkts,
        team2: firstTeam.code,  score2: so2.runs + "/" + so2.wkts,
        winner: soWin.name
      };
      finalizeMatch(session, soWin, "TIED! " + soWin.name + " WON SUPER OVER (" + secondTeam.code + " " + so1.runs + "/" + so1.wkts + " vs " + firstTeam.code + " " + so2.runs + "/" + so2.wkts + ")");
    }
    return { inningsEnded: true, matchEnded: true };
  }

  function declareInnings(session) {
    if (!session || session.format !== "TEST" || session.status !== "LIVE") return null;
    if (session.currentInningsIdx >= 3) return null;
    const inn = session.innings[session.currentInningsIdx];
    if (!inn || inn.completed) return null;
    inn.declared = true;
    inn.commentary.unshift({ type: "milestone-hit", text: "[INNINGS DECLARED] " + inn.team + " declare at " + inn.runs + "/" + inn.wickets + "d (" + inn.oversText + " ov)!" });
    if (inn.commentary.length > MAX_COMM_LOG) inn.commentary.length = MAX_COMM_LOG;
    return advanceToNextInningsOrFinish(session);
  }

  function shouldAIDeclare(session, inn) {
    if (session.format !== "TEST" || inn.teamCode === (session.userCode || "ABR") || session.currentInningsIdx >= 3) return false;
    if (inn.balls % 6 !== 0) return false;
    const remBalls = TEST_MATCH_BALLS - session.testMeta.totalMatchBalls;
    if (session.currentInningsIdx === 0) {
      if (inn.runs >= 530 || (inn.runs >= 450 && inn.balls >= 660) || (inn.runs >= 380 && remBalls <= 1620)) return true;
    } else if (session.currentInningsIdx === 1) {
      const lead = inn.runs - session.innings[0].runs;
      if (inn.runs >= 540 || (lead >= 260 && inn.balls >= 540) || (lead >= 180 && remBalls <= 900)) return true;
    } else if (session.currentInningsIdx === 2 && !session.testMeta.followOnEnforced) {
      const lead = getTeamTotalRuns(session, inn.teamCode) - getTeamTotalRuns(session, inn.bowlTeamCode);
      if (lead >= 420 || (lead >= 320 && remBalls <= 600) || (lead >= 250 && remBalls <= 420)) return true;
    }
    return false;
  }

  function pushStreakCelebration(session, inn, { tier, kind, playerName, title, detail }) {
    const evObj = { tier, kind, playerName, title, detail, overs: inn.oversText };
    if (!Array.isArray(inn.streakEvents)) inn.streakEvents = [];
    inn.streakEvents.push(evObj);
    session.latestStreakAlert = evObj;
    const prefix = tier === "SUPER6" ? "[SUPER-6 RECORD!] " : "[HAT-TRICK!] ";
    inn.commentary.unshift({
      type: tier === "SUPER6" ? "milestone-hit" : "milestone-near",
      text: prefix + title + " — " + playerName + " (" + detail + ") @ " + inn.oversText + " ov!"
    });
    return evObj;
  }

  function playBall(session, opts) {
    if (!session || session.status !== "LIVE") return null;
    const o = opts || {};
    const fast = !!o.fastMode;
    const inn = session.innings[session.currentInningsIdx];
    const isTest = session.format === "TEST";
    const tm = isTest ? session.testMeta : null;
    if (tm) tm.breakBanner = null;
    session.latestStreakAlert = null;

    if (inn.completed || inn.wickets >= 10 || (!isTest && inn.balls >= inn.maxBalls) || (isTest && tm.totalMatchBalls >= TEST_MATCH_BALLS) || (inn.target !== null && inn.runs >= inn.target)) {
      const adv = advanceToNextInningsOrFinish(session);
      return { inningsComplete: adv.inningsEnded, matchComplete: adv.matchEnded, skipped: true };
    }

    if (inn.balls % 6 === 0) {
      inn.activeBowlerIdx = pickNextBowlerIdx(session, inn, o.bowlerId);
    }

    const bowler = inn.bowlers[inn.activeBowlerIdx] || inn.bowlers[0];
    const cur = inn.batters[inn.striker];
    const activePship = inn.partnerships[inn.partnerships.length - 1];
    const hardCap = MAX_TEAM_SCORE[session.format] || 800;
    const softZone = SOFT_CAP_SCORE[session.format] || 560;

    inn.pendingDrs = null;
    const isLimitedOvers = !isTest;
    const reqLen = o.length || "good";

    // IPL Rule: Max 2 Bouncers per Over (3rd short ball -> Wide +1, re-bowl!)
    if (isLimitedOvers && reqLen === "short" && (inn.bouncersThisOver || 0) >= 2 && inn.runs < hardCap) {
      inn.extras = (inn.extras || 0) + 1;
      inn.runs += 1;
      bowler.runs += 1;
      bowler.overRuns = (bowler.overRuns || 0) + 1;
      if (activePship) activePship.runs += 1;
      const pkB = getPhaseBucket(session.format, inn.balls + 1, 1);
      inn.phaseRuns[pkB] = (inn.phaseRuns[pkB] || 0) + 1;
      inn.lastBalls.push({ label: "Wd", kind: "run" });
      if (inn.lastBalls.length > 12) inn.lastBalls.shift();
      const bComm = inn.oversText + " ov — [2-BOUNCER LIMIT] 3rd short ball in over by " + bowler.name + " — WIDE +1! (Re-bowl)";
      if (!fast) inn.commentary.unshift({ type: "boundary", text: bComm });
      if (inn.commentary.length > MAX_COMM_LOG) inn.commentary.length = MAX_COMM_LOG;
      return {
        runs: 1, isWicket: false, isExtra: true, isBouncerWide: true,
        batterName: cur.name, batterHand: cur.battingHand, bowlerName: bowler.name, bowlerStyle: bowler.bowlingStyle,
        scoreText: inn.runs + "/" + inn.wickets, oversText: inn.oversText,
        targetX: 180, targetY: 100, isBoundary: false, isSix: false,
        overComplete: false, inningsComplete: false, matchComplete: false, commentaryLine: bComm
      };
    }
    if (isLimitedOvers && reqLen === "short") {
      inn.bouncersThisOver = (inn.bouncersThisOver || 0) + 1;
    }

    // IPL Rule: Rare No-Ball (~1.5% in limited overs) -> +1 Extra & NEXT BALL IS A FREE HIT!
    if (isLimitedOvers && !fast && !inn.isFreeHit && Math.random() < 0.015 && inn.runs < hardCap) {
      inn.extras = (inn.extras || 0) + 1;
      inn.runs += 1;
      bowler.runs += 1;
      bowler.overRuns = (bowler.overRuns || 0) + 1;
      if (activePship) activePship.runs += 1;
      const pkNb = getPhaseBucket(session.format, inn.balls + 1, 1);
      inn.phaseRuns[pkNb] = (inn.phaseRuns[pkNb] || 0) + 1;
      inn.isFreeHit = true;
      inn.lastBalls.push({ label: "NB", kind: "four" });
      if (inn.lastBalls.length > 12) inn.lastBalls.shift();
      const nbComm = inn.oversText + " ov — [NO BALL!] Overstep by " + bowler.name + " (+1 Extra) — NEXT BALL IS A FREE HIT! 🔥";
      inn.commentary.unshift({ type: "milestone-near", text: nbComm });
      if (inn.commentary.length > MAX_COMM_LOG) inn.commentary.length = MAX_COMM_LOG;
      return {
        runs: 1, isWicket: false, isExtra: true, isNoBall: true, freeHitNext: true,
        batterName: cur.name, batterHand: cur.battingHand, bowlerName: bowler.name, bowlerStyle: bowler.bowlingStyle,
        scoreText: inn.runs + "/" + inn.wickets, oversText: inn.oversText,
        targetX: 180, targetY: 112, isBoundary: false, isSix: false,
        overComplete: false, inningsComplete: false, matchComplete: false, commentaryLine: nbComm
      };
    }

    const wasFreeHit = !!inn.isFreeHit;
    if (wasFreeHit) inn.isFreeHit = false;

    // Rare realistic extra (~1.5%) respecting hard ceiling
    if (Math.random() < 0.015 && inn.runs < hardCap) {
      inn.extras = (inn.extras || 0) + 1;
      inn.runs += 1;
      bowler.runs += 1;
      bowler.overRuns = (bowler.overRuns || 0) + 1;
      if (activePship) activePship.runs += 1;
      const pk = getPhaseBucket(session.format, inn.balls + 1, tm ? tm.session : 1);
      inn.phaseRuns[pk] = (inn.phaseRuns[pk] || 0) + 1;
    }

    inn.balls++;
    inn.oversText = fmtOvers(inn.balls);
    bowler.balls++;
    cur.balls++;
    if (activePship) activePship.balls++;
    if (isTest && tm) { tm.dayBalls++; tm.totalMatchBalls++; }

    const phaseKey = getPhaseBucket(session.format, inn.balls, tm ? tm.session : 1);
    const pitch = getLivePitch(session);
    const isT20 = session.format === "T20I" || session.format === "T10";
    const isOldBall = isTest ? ((inn.balls % 480) > 240) : (inn.balls > inn.maxBalls * 0.55);
    const delivery = pickDelivery(bowler, pitch, isOldBall, o.variationNum);
    const varSkill = (bowler.bowlVariations && bowler.bowlVariations[String(delivery.num)]) || bowler.bowlSkill;
    const effectiveBowl = Math.round((bowler.bowlSkill * 0.65) + (varSkill * 0.35));

    // Batter settledness ("eye-in"): new batter vulnerable, settled batter tough to remove without a real plan!
    const bBalls = cur.balls;
    const settleW = bBalls <= 8 ? (isTest ? 0.004 : 0.006) : bBalls <= 22 ? 0 : (isTest ? -0.0035 : -0.006);
    const settleR = bBalls <= 8 ? -0.03 : bBalls <= 22 ? 0.01 : 0.025;

    let batRating = cur.batSkill;
    if (o.shotNum && cur.shotSkills && cur.shotSkills[String(o.shotNum)]) {
      batRating = Math.round(cur.batSkill * 0.6 + cur.shotSkills[String(o.shotNum)] * 0.4);
    }
    const edge = Math.max(-0.16, Math.min(0.16, (batRating - effectiveBowl) / 240));

    const aggKey = o.aggression || "balanced";
    const aggMap = {
      defensive: { w: -0.009, r: -0.14 },
      balanced:  { w:  0.000, r:  0.00 },
      attacking: { w:  0.010, r:  0.095 },
      loft:      { w:  0.024, r:  0.23 }
    };
    const aggMod = aggMap[aggKey] || aggMap.balanced;

    const batPlanKey = BATTING_PLANS[o.batPlan] ? o.batPlan : "standard";
    const bpMod = BATTING_PLANS[batPlanKey];

    // Evaluate Bowling Strategy + Pitch Synergy!
    const userSideCode = session.userCode || (session.aclContext ? session.aclContext.userTeamId : "ABR");
    const isUserBowlNow = inn.bowlTeamCode === userSideCode;
    const rawDiff = String(session.difficulty || window.AbristanHQ._activeDifficulty || "MEDIUM").toUpperCase(); const diffKey = rawDiff === "REALISTIC" ? "HARD" : rawDiff === "NORMAL" ? "MEDIUM" : rawDiff; const aiPlanProb = diffKey === "EASY" ? 0.15 : diffKey === "MEDIUM" ? 0.38 : diffKey === "HARD" ? 0.62 : 0.85; const chosenBowlPlan = isUserBowlNow ? (o.bowlPlan || "standard") : (o.bowlPlan || (Math.random() < aiPlanProb ? "pitch_exploit" : "standard"));
    const chosenLength = o.length || "good";
    const planEval = evaluateBowlingPlanSynergy(session, inn, bowler, chosenBowlPlan, chosenLength);
    // Keep AI bowling synergy fair (~0.25-0.45) so user isn't cheaply rolled out unless user bats recklessly; user gets full 0.0-1.0 strategic power!
    const planSynergy = isUserBowlNow ? planEval.synergy : Math.min(0.45, planEval.synergy * 0.65);

    const lenMap = { yorker: { w: 0.006, r: -0.05 }, full: { w: 0.002, r: 0.02 }, good: { w: 0.004, r: -0.02 }, short: { w: 0.005, r: 0.04 } };
    const lenMod = lenMap[chosenLength] || { w: 0, r: 0 };

    let timingRunBoost = 0, timingWktDelta = 0;
    if (o.timingQuality === "perfect") {
      if (o.timingRole === "bowl") { timingWktDelta = isTest ? 0.016 : 0.024; timingRunBoost = -0.09; }
      else { timingWktDelta = -0.010; timingRunBoost = 0.14; }
    } else if (o.timingQuality === "good") {
      if (o.timingRole === "bowl") { timingWktDelta = 0.007; timingRunBoost = -0.04; }
      else { timingWktDelta = -0.004; timingRunBoost = 0.05; }
    } else if (o.timingQuality === "poor") {
      if (o.timingRole === "bowl") { timingWktDelta = -0.012; timingRunBoost = 0.10; }
      else { timingWktDelta = 0.030; timingRunBoost = -0.11; }
    }

    const activeFielders = (inn.fieldPositions && inn.fieldPositions.length === 9) ? inn.fieldPositions : cloneFielders(inn.fieldPreset || "balanced");
    const closeCatchers = activeFielders.filter((f) => Math.hypot(f.x - 180, f.y - 108) <= 68).length;
    const circleCounts = countFieldersInsideCircle(activeFielders);
    const fieldWktBonus = (closeCatchers - 1) * 0.003;
    const fieldBoundaryMod = (circleCounts.outside >= 5 ? -0.04 : circleCounts.outside <= 2 ? 0.03 : 0);

    const pitchBatBoost = (pitch.batting - 6) * 0.014;
    const pitchDomBowl = isSpinBowler(bowler) ? pitch.spin : Math.max(pitch.pace, pitch.swing);
    const pitchBowlBoost = (pitchDomBowl - 6) * (0.0015 + 0.0045 * planSynergy);
    const confRunBonus = ((typeof cur.confidence === "number" ? cur.confidence : 70) - 60) * 0.0010;
    const confWktControl = ((typeof bowler.confidence === "number" ? bowler.confidence : 70) - 60) * 0.00030 - ((typeof cur.confidence === "number" ? cur.confidence : 70) - 60) * 0.00022;

    const planScale = session.format === "T10" ? 0.028 : session.format === "T20I" ? 0.025 : session.format === "T25" ? 0.020 : session.format === "ODI" ? 0.0125 : 0.0105;
    const baseW = session.format === "T10" ? 0.030 : session.format === "T20I" ? 0.025 : session.format === "T25" ? 0.021 : session.format === "ODI" ? 0.014 : 0.0125;
    const presScale = session.format === "T10" ? 0.016 : session.format === "T20I" ? 0.015 : session.format === "T25" ? 0.012 : session.format === "ODI" ? 0.009 : 0.007;
    const dotPres = Number(inn.dotPressure) || 0;
    const pressureW = (dotPres / 100) * (presScale * (0.35 + 0.90 * planSynergy));
    const planW = (isTest ? -0.004 : -0.005) + (planScale * planSynergy);
    const planR = -0.065 * planSynergy;

    // Bonus wicket chance when a bowler is already on a Hat-Trick / active streak with a LETHAL plan!
    const hatTrickAdrenaline = (bowler.streakWkts >= 2 && planSynergy >= 0.7) ? 0.018 : 0;

    // v1.01.25: 4-Tier Match Difficulty (EASY / MEDIUM / HARD / LEGEND), Ball Age, Weather & Momentum!
    const diffTable = {
      EASY:   { uBatW: -0.008, aiBatW:  0.006, uBatR:  0.060, aiBatR: -0.045 },
      MEDIUM: { uBatW:  0.000, aiBatW:  0.000, uBatR:  0.000, aiBatR:  0.000 },
      HARD:   { uBatW:  0.008, aiBatW: -0.005, uBatR: -0.055, aiBatR:  0.045 },
      LEGEND: { uBatW:  0.015, aiBatW: -0.009, uBatR: -0.095, aiBatR:  0.080 }
    };
    const dMod = diffTable[diffKey] || diffTable.MEDIUM;
    const ballAge = getBallAgeInfo(session, inn);
    const weatherMod = (session.weather === "Overcast" && !isSpinBowler(bowler)) ? 0.008 : (session.weather === "Humid" ? 0.004 : 0);
    const ballAgeW = isSpinBowler(bowler) ? ballAge.spinMod : ballAge.swingMod;

    // Match-Day Form (team-level unpredictability: sometimes big total, sometimes collapse!)
    const teamDayForm = (session.matchDayForm && typeof session.matchDayForm[inn.teamCode] === "number") ? session.matchDayForm[inn.teamCode] : 0;
    const bowlDayForm = (session.matchDayForm && typeof session.matchDayForm[inn.bowlTeamCode] === "number") ? session.matchDayForm[inn.bowlTeamCode] : 0;
    const dayFormW = (bowlDayForm - teamDayForm) * 0.006;

    // Collapse vs Big Partnership Momentum
    const curPshipRuns = activePship ? (activePship.runs || 0) : 0;
    const recentWkts = (inn.fow || []).filter((fw) => {
      const p = String(fw.overs || "0.0").split(".");
      const fwBalls = (Number(p[0]) || 0) * 6 + (Number(p[1]) || 0);
      return (inn.balls - fwBalls) <= 24;
    }).length;
    const collapseW = recentWkts >= 2 ? (isTest ? 0.009 : 0.014) : 0;
    const pshipSafeW = curPshipRuns >= 50 ? (isTest ? -0.005 : -0.007) : 0;

    // Difficult / Realistic mode: User batting is tighter, Opponent AI is smarter & tougher!
    const isUserBatNow = inn.teamCode === userSideCode;
    const diffW = isUserBatNow ? dMod.uBatW : dMod.aiBatW;

    let wChance = baseW + settleW + aggMod.w + bpMod.w + lenMod.w + timingWktDelta + fieldWktBonus + planW + pressureW + pitchBowlBoost + confWktControl + hatTrickAdrenaline + weatherMod + ballAgeW + dayFormW + collapseW + pshipSafeW + diffW - edge * 0.30;
    if (aggKey === "loft" && bBalls <= 6) wChance += 0.015;
    if (batPlanKey === "anchor" && (aggKey === "defensive" || aggKey === "balanced") && planSynergy < 0.5) {
      wChance *= 0.42;
    }
    wChance = Math.min(0.20, Math.max(0.0025, wChance));

    let runs = 0, isWicket = false, dismissalType = "", shot = null, commLine = "";
    let streakTriggered = null;

    const prevStrikerIdx = inn.striker;
    const prevNextBatIdx = inn.nextBat;
    const prevBowlWkts = bowler.wickets;
    const prevFowLen = inn.fow.length;
    const prevPshipLen = inn.partnerships.length;
    const rawWktTrigger = Math.random() < wChance;
    const freeHitBlockedWkt = wasFreeHit && rawWktTrigger && Math.random() >= 0.08;
    if (freeHitBlockedWkt && !fast) {
      inn.commentary.unshift({ type: "milestone-hit", text: inn.oversText + " ov — [FREE HIT SAVED!] " + cur.name + " survives on the Free Hit!" });
    }
    if (rawWktTrigger && !freeHitBlockedWkt) {
      isWicket = true;
      inn.wickets++;
      cur.out = true;
      cur.streak4s = 0;
      cur.streak6s = 0;
      if (activePship) activePship.active = false;
      inn.dotPressure = Math.min(65, dotPres + (planSynergy >= 0.7 ? 16 : 5));

      const fr = inn.fieldersRoster || [];
      const wkF = fr.find((f) => f.isWK) || fr[0];
      const outFielders = fr.filter((f) => !f.isWK);
      const randF = outFielders.length ? outFielders[Math.floor(Math.random() * outFielders.length)] : wkF;
      const dRoll = Math.random();
      const isSpin = delivery.tag === "spin";

      if (dRoll < 0.08) {
        dismissalType = "RUN OUT";
        cur.howOut = "RUN OUT (" + (randF ? randF.name : "Fielder") + ")";
        if (randF) randF.runOuts = (randF.runOuts || 0) + 1;
        bowler.streakWkts = 0; // Run out does not count for bowler hat-trick
      } else {
        bowler.wickets++;
        bowler.streakWkts = (bowler.streakWkts || 0) + 1;
        if (dRoll < 0.24) {
          dismissalType = "Bowled";
          cur.howOut = "b " + bowler.name;
        } else if (dRoll < 0.36) {
          dismissalType = "LBW";
          cur.howOut = "lbw b " + bowler.name;
        } else if (dRoll < 0.45 && isSpin && wkF) {
          dismissalType = "Stumped";
          cur.howOut = "st " + wkF.name + " b " + bowler.name;
          wkF.stumpings = (wkF.stumpings || 0) + 1;
        } else if (dRoll < 0.63 && wkF) {
          dismissalType = "Caught behind";
          cur.howOut = "c " + wkF.name + " b " + bowler.name;
          wkF.wkCatches = (wkF.wkCatches || 0) + 1;
        } else {
          dismissalType = "Caught";
          cur.howOut = "c " + (randF ? randF.name : "Fielder") + " b " + bowler.name;
          if (randF) randF.catches = (randF.catches || 0) + 1;
        }

        // Check Wicket Hat-Trick (3 in 3) & Super-6 Wickets (6 in 6)!
        if (bowler.streakWkts === 3 || (bowler.streakWkts > 3 && bowler.streakWkts % 3 === 0 && bowler.streakWkts % 6 !== 0)) {
          bowler.htWickets = (bowler.htWickets || 0) + 1;
          streakTriggered = pushStreakCelebration(session, inn, {
            tier: "HATTRICK", kind: "WICKETS", playerName: bowler.name,
            title: "WICKET HAT-TRICK! (3 Wickets in 3 Balls)",
            detail: bowler.wickets + "/" + bowler.runs + " (" + delivery.name + ")"
          });
        } else if (bowler.streakWkts > 0 && bowler.streakWkts % 6 === 0) {
          bowler.s6Wickets = (bowler.s6Wickets || 0) + 1;
          streakTriggered = pushStreakCelebration(session, inn, {
            tier: "SUPER6", kind: "WICKETS", playerName: bowler.name,
            title: "SUPER-6 WICKETS! (6 Wickets in 6 Balls!)",
            detail: bowler.wickets + "/" + bowler.runs + " — HISTORIC!"
          });
        }
      }

      inn.fow.push({ wkt: inn.wickets, score: inn.runs, overs: inn.oversText, batterName: cur.name });
      const vKey = "#" + delivery.num + " " + delivery.name;
      inn.variationWickets[vKey] = (inn.variationWickets[vKey] || 0) + 1;
      inn.lastBalls.push({ label: "W", kind: "wicket" });
      if (inn.lastBalls.length > 12) inn.lastBalls.shift();

      if (!fast) {
        const planTag = (isUserBowlNow && planEval.tier === "LETHAL") ? " [PLAN WORKED!]" : "";
        commLine = inn.oversText + " ov — WICKET!" + planTag + " " + cur.name + " " + cur.howOut + " (" + cur.runs + " off " + cur.balls + "). Score: " + inn.runs + "/" + inn.wickets;
        inn.commentary.unshift({ type: "wicket", text: commLine });
        const totW = bowler.priorW + bowler.wickets;
        if (bowler.targetWktM && !bowler.hitWktDone && totW === bowler.targetWktM) {
          bowler.hitWktDone = true;
          inn.commentary.unshift({ type: "milestone-hit", text: "[MILESTONE] " + bowler.name + " reaches " + bowler.targetWktM + " " + session.format + " wickets!" });
        }
      }

      if (inn.nextBat < 11) {
        inn.striker = inn.nextBat++;
        const nb1 = inn.batters[inn.striker];
        const nb2 = inn.batters[inn.nonStriker];
        inn.partnerships.push({
          wkt: inn.wickets + 1,
          bat1: nb1 ? nb1.name : "Bat",
          bat2: nb2 ? nb2.name : "Bat",
          runs: 0, balls: 0, active: true
        });
      }
      if (!fast && !wasFreeHit && isUserBatNow && (dismissalType === "LBW" || dismissalType === "Caught behind") && (inn.drsBatLeft || 0) > 0 && inn.wickets < 10) {
        inn.pendingDrs = {
          type: "BAT",
          batterIdx: prevStrikerIdx,
          batterName: cur.name,
          dismissalType,
          prevNextBat: prevNextBatIdx,
          bowlerIdx: inn.activeBowlerIdx,
          prevBowlWkts,
          prevFowLen,
          prevPshipLen
        };
      }
    } else {
      bowler.streakWkts = 0;

      // Soft-ceiling drag so scores stay naturally below format cap (T20I 500, ODI 800, TEST 1100)
      let capDrag = 0;
      if (inn.runs >= softZone) {
        const frac = Math.min(1, (inn.runs - softZone) / Math.max(1, hardCap - softZone));
        capDrag = -0.26 * frac;
      }

      const diffR = isUserBatNow ? dMod.uBatR : dMod.aiBatR;
      const dayFormR = (teamDayForm - bowlDayForm) * 0.035;
      const pshipR = curPshipRuns >= 50 ? 0.035 : (recentWkts >= 2 ? -0.045 : 0);
      let rawMod = pitchBatBoost + edge + aggMod.r + bpMod.r + lenMod.r + timingRunBoost + fieldBoundaryMod + settleR + planR + confRunBonus + capDrag + ballAge.batMod + diffR + dayFormR + pshipR;
      if (rawMod > 0.24) rawMod = 0.24 + (rawMod - 0.24) * 0.45;
      const roll = Math.random() + rawMod;

      if (isT20) {
        if (roll > 0.945) runs = 6;
        else if (roll > 0.815) runs = 4;
        else if (roll > 0.795) runs = 3;
        else if (roll > 0.680) runs = 2;
        else if (roll > 0.360) runs = 1;
        if (aggKey === "loft" && runs === 4 && Math.random() < 0.48) runs = 6;
      } else if (isTest) {
        if (roll > 0.996) runs = 6;
        else if (roll > 0.945) runs = 4;
        else if (roll > 0.935) runs = 3;
        else if (roll > 0.880) runs = 2;
        else if (roll > 0.670) runs = 1;
        if (aggKey === "loft" && runs === 4 && Math.random() < 0.28) runs = 6;
      } else {
        if (roll > 0.985) runs = 6;
        else if (roll > 0.910) runs = 4;
        else if (roll > 0.892) runs = 3;
        else if (roll > 0.805) runs = 2;
        else if (roll > 0.490) runs = 1;
        if (aggKey === "loft" && runs === 4 && Math.random() < 0.42) runs = 6;
        else if (aggKey === "loft" && runs === 2 && Math.random() < 0.32) runs = 4;
      }

      shot = pickBattingShot(cur, runs, o.shotNum);
      let fieldNote = "";
      if (shot && runs > 0 && runs < 6) {
        const sx = 20 + shot.x, sy = 10 + shot.y;
        let minDist = 1e9;
        activeFielders.forEach((f) => {
          const d = Math.hypot(f.x - sx, f.y - sy);
          if (d < minDist) minDist = d;
        });
        if (runs === 4 && minDist <= 42 && Math.random() < 0.58) {
          runs = minDist <= 24 ? 1 : 2;
          fieldNote = " [Field Save!]";
        } else if (runs === 2 && minDist >= 84 && Math.random() < 0.28) {
          runs = 4;
          fieldNote = " [Gap!]";
        }
      }

      // Hard format ceiling enforcement (T20I <= 500, ODI <= 800, TEST <= 1100, T10 <= 250)
      if (inn.runs + runs > hardCap) {
        runs = Math.max(0, hardCap - inn.runs);
      }

      inn.runs += runs;
      cur.runs += runs;
      bowler.runs += runs;
      bowler.overRuns = (bowler.overRuns || 0) + runs;
      inn.phaseRuns[phaseKey] = (inn.phaseRuns[phaseKey] || 0) + runs;
      if (activePship) activePship.runs += runs;

      // Update Dot Pressure
      if (runs === 0) inn.dotPressure = Math.min(100, dotPres + (planSynergy >= 0.7 ? 15 : 8));
      else if (runs >= 4) inn.dotPressure = Math.max(0, dotPres - 26);
      else inn.dotPressure = Math.max(0, dotPres - 14);

      // Update 4s & 6s Consecutive Streaks (Hat-Trick = 3 in a row, Super-6 = 6 in a row!)
      if (runs === 6) {
        cur.sixes++;
        cur.streak6s = (cur.streak6s || 0) + 1;
        cur.streak4s = 0;
        if (cur.streak6s === 3 || (cur.streak6s > 3 && cur.streak6s % 3 === 0 && cur.streak6s % 6 !== 0)) {
          cur.htSixes = (cur.htSixes || 0) + 1;
          streakTriggered = pushStreakCelebration(session, inn, {
            tier: "HATTRICK", kind: "SIXES", playerName: cur.name,
            title: "6s HAT-TRICK! (3 Sixes in 3 Balls!)",
            detail: cur.runs + "* (" + cur.balls + "b · " + cur.sixes + "x6)"
          });
        } else if (cur.streak6s > 0 && cur.streak6s % 6 === 0) {
          cur.s6Sixes = (cur.s6Sixes || 0) + 1;
          streakTriggered = pushStreakCelebration(session, inn, {
            tier: "SUPER6", kind: "SIXES", playerName: cur.name,
            title: "SUPER-6 SIXES! (6 Sixes in 6 Balls!)",
            detail: cur.runs + "* (" + cur.balls + "b) — MAXIMUM CARNAGE!"
          });
        }
      } else if (runs === 4) {
        cur.fours++;
        cur.streak4s = (cur.streak4s || 0) + 1;
        cur.streak6s = 0;
        if (cur.streak4s === 3 || (cur.streak4s > 3 && cur.streak4s % 3 === 0 && cur.streak4s % 6 !== 0)) {
          cur.htFours = (cur.htFours || 0) + 1;
          streakTriggered = pushStreakCelebration(session, inn, {
            tier: "HATTRICK", kind: "FOURS", playerName: cur.name,
            title: "4s HAT-TRICK! (3 Fours in 3 Balls!)",
            detail: cur.runs + "* (" + cur.balls + "b · " + cur.fours + "x4)"
          });
        } else if (cur.streak4s > 0 && cur.streak4s % 6 === 0) {
          cur.s6Fours = (cur.s6Fours || 0) + 1;
          streakTriggered = pushStreakCelebration(session, inn, {
            tier: "SUPER6", kind: "FOURS", playerName: cur.name,
            title: "SUPER-6 FOURS! (6 Fours in 6 Balls!)",
            detail: cur.runs + "* (" + cur.balls + "b) — BOUNDARY CLINIC!"
          });
        }
      } else {
        cur.streak4s = 0;
        cur.streak6s = 0;
      }

      const kind = runs === 6 ? "six" : runs === 4 ? "four" : runs === 0 ? "dot" : "run";
      inn.lastBalls.push({ label: String(runs), kind });
      if (inn.lastBalls.length > 12) inn.lastBalls.shift();

      if (runs > 0 && !fast) {
        inn.shotEvents.push({ runs, num: shot.num, name: shot.name, x: shot.x, y: shot.y, hand: cur.battingHand });
        if (inn.shotEvents.length > MAX_SHOT_EVENTS) inn.shotEvents.shift();
      }

      if (!fast) {
        if (runs === 6) {
          commLine = inn.oversText + " ov — SIX! " + cur.name + " smashes #" + shot.num + " " + shot.name + " off " + bowler.name + "!";
          inn.commentary.unshift({ type: "boundary", text: commLine });
        } else if (runs === 4) {
          commLine = inn.oversText + " ov — FOUR! " + cur.name + " plays #" + shot.num + " " + shot.name + " off " + bowler.name + "." + fieldNote;
          inn.commentary.unshift({ type: "boundary", text: commLine });
        } else if (runs > 0) {
          commLine = inn.oversText + " ov — " + runs + " run" + (runs > 1 ? "s" : "") + " by " + cur.name + fieldNote;
          inn.commentary.unshift({ type: "", text: commLine });
        } else {
          commLine = inn.oversText + " ov — Dot ball. " + bowler.name + " builds pressure on " + cur.name + ".";
          inn.commentary.unshift({ type: "", text: commLine });
          if (isUserBowlNow && !wasFreeHit && (inn.drsBowlLeft || 0) > 0 && (chosenLength === "good" || chosenLength === "yorker") && Math.random() < 0.18) {
            inn.pendingDrs = {
              type: "BOWL",
              batterIdx: inn.striker,
              batterName: cur.name,
              bowlerIdx: inn.activeBowlerIdx,
              appealKind: Math.random() < 0.55 ? "LBW Appeal" : "Caught Behind Appeal"
            };
          }
        }
      }

      // Live 50 & 100 + Consecutive Innings 50s/100s Hat-Trick (3x) & Super-6 (6x)!
      if (!cur.hit50 && cur.runs >= 50) {
        cur.hit50 = true;
        cur.ballsTo50 = cur.balls;
        if (!fast) inn.commentary.unshift({ type: "milestone-hit", text: "[FIFTY] " + cur.name + " reaches 50 (" + cur.runs + " off " + cur.balls + "b)!" });
        const s50 = (cur.prior50Streak || 0) + 1;
        if (s50 === 3 || (s50 > 3 && s50 % 3 === 0 && s50 % 6 !== 0)) {
          streakTriggered = pushStreakCelebration(session, inn, {
            tier: "HATTRICK", kind: "FIFTIES", playerName: cur.name,
            title: "50s HAT-TRICK! (" + s50 + " Consecutive 50+ Innings!)",
            detail: cur.runs + "* (" + cur.balls + "b)"
          });
        } else if (s50 > 0 && s50 % 6 === 0) {
          streakTriggered = pushStreakCelebration(session, inn, {
            tier: "SUPER6", kind: "FIFTIES", playerName: cur.name,
            title: "SUPER-6 FIFTIES! (" + s50 + " Consecutive 50+ Innings!)",
            detail: cur.runs + "* (" + cur.balls + "b) — CONSISTENCY KING!"
          });
        }
      }
      if (!cur.hit100 && cur.runs >= 100) {
        cur.hit100 = true;
        cur.ballsTo100 = cur.balls;
        if (!fast) inn.commentary.unshift({ type: "milestone-hit", text: "[CENTURY] " + cur.name + " scores 100 (" + cur.runs + " off " + cur.balls + "b)!" });
        const s100 = (cur.prior100Streak || 0) + 1;
        if (s100 === 3 || (s100 > 3 && s100 % 3 === 0 && s100 % 6 !== 0)) {
          streakTriggered = pushStreakCelebration(session, inn, {
            tier: "HATTRICK", kind: "HUNDREDS", playerName: cur.name,
            title: "100s HAT-TRICK! (" + s100 + " Consecutive Centuries!)",
            detail: cur.runs + "* (" + cur.balls + "b)"
          });
        } else if (s100 > 0 && s100 % 6 === 0) {
          streakTriggered = pushStreakCelebration(session, inn, {
            tier: "SUPER6", kind: "HUNDREDS", playerName: cur.name,
            title: "SUPER-6 CENTURIES! (" + s100 + " Consecutive Centuries!)",
            detail: cur.runs + "* (" + cur.balls + "b) — ALL-TIME GREAT!"
          });
        }
      }

      if (runs % 2 === 1) [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker];
    }

    const overComplete = inn.balls % 6 === 0;
    if (overComplete) {
      if ((bowler.overRuns || 0) === 0) {
        bowler.maidens = (bowler.maidens || 0) + 1;
        bowler.streakMaidens = (bowler.streakMaidens || 0) + 1;
        if (bowler.streakMaidens === 3 || (bowler.streakMaidens > 3 && bowler.streakMaidens % 3 === 0 && bowler.streakMaidens % 6 !== 0)) {
          bowler.htMaidens = (bowler.htMaidens || 0) + 1;
          streakTriggered = pushStreakCelebration(session, inn, {
            tier: "HATTRICK", kind: "MAIDENS", playerName: bowler.name,
            title: "MAIDEN HAT-TRICK! (3 Maiden Overs in a Row!)",
            detail: bowler.maidens + " Maidens (" + bowler.wickets + "/" + bowler.runs + ")"
          });
        } else if (bowler.streakMaidens > 0 && bowler.streakMaidens % 6 === 0) {
          bowler.s6Maidens = (bowler.s6Maidens || 0) + 1;
          streakTriggered = pushStreakCelebration(session, inn, {
            tier: "SUPER6", kind: "MAIDENS", playerName: bowler.name,
            title: "SUPER-6 MAIDENS! (6 Maiden Overs in a Row!)",
            detail: bowler.maidens + " Maidens — TOTAL CHOKE!"
          });
        }
      } else {
        bowler.streakMaidens = 0;
      }
      bowler.overRuns = 0;
      inn.bouncersThisOver = 0;
      inn.lastOverBowlerIdx = inn.activeBowlerIdx;
      [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker];
    }

    let testBreak = null;
    if (isTest && tm) {
      if (tm.dayBalls === TEST_SESSION_BALLS) {
        tm.session = 2;
        testBreak = { kind: "LUNCH", title: "LUNCH BREAK — Day " + tm.day, sub: "30 overs · " + inn.team + " " + inn.runs + "/" + inn.wickets };
        tm.breakBanner = testBreak;
        inn.commentary.unshift({ type: "milestone-near", text: "[LUNCH — DAY " + tm.day + "] 30 overs done. " + getTestLeadText(session) });
      } else if (tm.dayBalls === TEST_SESSION_BALLS * 2) {
        tm.session = 3;
        testBreak = { kind: "TEA", title: "TEA BREAK — Day " + tm.day, sub: "60 overs · " + inn.team + " " + inn.runs + "/" + inn.wickets };
        tm.breakBanner = testBreak;
        inn.commentary.unshift({ type: "milestone-near", text: "[TEA — DAY " + tm.day + "] 60 overs done. " + getTestLeadText(session) });
      } else if (tm.dayBalls >= TEST_DAY_BALLS) {
        const finDay = tm.day;
        if (tm.day < TEST_MAX_DAYS) {
          testBreak = { kind: "STUMPS", title: "STUMPS — DAY " + finDay + " CLOSE", sub: "90 overs completed! Day " + (finDay + 1) + " next." };
          tm.breakBanner = testBreak;
          inn.commentary.unshift({ type: "milestone-hit", text: "[STUMPS — DAY " + finDay + "] " + inn.team + " " + inn.runs + "/" + inn.wickets });
          tm.day++; tm.dayBalls = 0; tm.session = 1;
        } else {
          testBreak = { kind: "STUMPS_FINAL", title: "STUMPS — DAY 5 CLOSE (450 OVERS)", sub: "Full 5-day quota done." };
          tm.breakBanner = testBreak;
        }
      }
    }

    if (inn.commentary.length > MAX_COMM_LOG) inn.commentary.length = MAX_COMM_LOG;

    let inningsComplete = false, matchComplete = false;
    const targetHit = inn.target !== null && inn.runs >= inn.target;
    const matchClockExpired = isTest && tm && tm.totalMatchBalls >= TEST_MATCH_BALLS;
    const limitedOversDone = !isTest && inn.balls >= inn.maxBalls;

    if (targetHit || inn.wickets >= 10 || limitedOversDone || matchClockExpired) {
      const adv = advanceToNextInningsOrFinish(session);
      inningsComplete = adv.inningsEnded;
      matchComplete = adv.matchEnded;
    } else if (isTest && shouldAIDeclare(session, inn)) {
      const adv = declareInnings(session);
      inningsComplete = !!(adv && adv.inningsEnded);
      matchComplete = !!(adv && adv.matchEnded);
    }

    return {
      runs, isWicket, dismissalType, shot, delivery,
      batterName: cur.name, batterHand: cur.battingHand,
      bowlerName: bowler.name, bowlerStyle: bowler.bowlingStyle,
      scoreText: inn.runs + "/" + inn.wickets, oversText: inn.oversText,
      targetX: shot ? shot.x : 160, targetY: shot ? shot.y : 120,
      isBoundary: runs === 4 || runs === 6, isSix: runs === 6,
      streakTriggered,
      overComplete, inningsComplete, matchComplete, testBreak, commentaryLine: commLine
    };
  }

  function createLiveSession({ format, teamA, teamB, squadA, squadB, stadium, skipXISelection, seriesContext, tournamentContext, aclContext, matchLabel, showIntro, userCode }) {
    const tossWinner = Math.random() < 0.5 ? teamA : teamB;
    const wantIntro = showIntro !== false && !skipXISelection;
    const activeUserCode = aclContext ? aclContext.userTeamId : (userCode || (teamA && teamA.code) || "ABR");
    const session = {
      id: "LIVE_" + Date.now(),
      userCode: activeUserCode,
      matchLabel: matchLabel || (seriesContext ? seriesContext.seriesName : (tournamentContext ? tournamentContext.badge : (aclContext ? "ICL 25-OVER" : "INTERNATIONAL MATCH"))),
      seriesContext: seriesContext || null,
      tournamentContext: tournamentContext || null,
      aclContext: aclContext || null,
      format, teamA, teamB,
      squadA: sortSquadKeepOrder(squadA || []),
      squadB: sortSquadKeepOrder(squadB || []),
      benchA: [],
      stadium,
      skipInteractiveDecisions: !!skipXISelection,
      tossWinnerCode: tossWinner.code,
      tossWinnerName: tossWinner.name,
      tossDecision: null,
      toss: "",
      status: wantIntro ? "INTRO" : (tossWinner.code === activeUserCode ? "TOSS_DECISION" : "SELECT_XI"),
      testMeta: format === "TEST" ? {
        day: 1, maxDays: TEST_MAX_DAYS, dayBalls: 0, dayMaxBalls: TEST_DAY_BALLS,
        totalMatchBalls: 0, maxMatchBalls: TEST_MATCH_BALLS, session: 1,
        breakBanner: null, followOnEnforced: false, awaitingFollowOn: false
      } : null,
      innings: [],
      currentInningsIdx: 0,
      winner: null,
      summary: "",
      motm: "-",
      difficulty: (arguments[0] && arguments[0].difficulty) || (window.AbristanHQ && window.AbristanHQ._activeDifficulty) || "MEDIUM",
      pitchType: classifyPitchType(stadium && stadium.pitch),
      weather: pickMatchWeather(stadium && stadium.pitch),
      matchDayForm: {
        [teamA.code]: Number(((Math.random() - 0.48) * 2.2).toFixed(2)),
        [teamB.code]: Number(((Math.random() - 0.48) * 2.2).toFixed(2))
      },
      cheeredMilestones: {},
      recorded: false
    };

    if (!wantIntro && tossWinner.code !== activeUserCode) {
      const dec = (stadium.pitch.dew >= 7 && format !== "TEST") ? "Bowl" : (Math.random() < 0.52 ? "Bat" : "Bowl");
      setTossDecision(session, dec, !!skipXISelection);
    }
    return session;
  }

  function sortSquadKeepOrder(arr) {
    // Keep already-ordered squad intact (do not shuffle locked batting order!)
    return [...(arr || [])];
  }

  function proceedFromIntro(session) {
    if (!session || session.status !== "INTRO") return session;
    const userCode = session.userCode || (session.aclContext ? session.aclContext.userTeamId : "ABR");
    if (session.tossWinnerCode === userCode) {
      session.status = "TOSS_DECISION";
    } else {
      const dec = (session.stadium.pitch.dew >= 7 && session.format !== "TEST") ? "Bowl" : (Math.random() < 0.52 ? "Bat" : "Bowl");
      setTossDecision(session, dec, !!session.skipInteractiveDecisions);
    }
    return session;
  }

  function setTossDecision(session, decision, startImmediately) {
    const dec = decision === "Bowl" ? "Bowl" : "Bat";
    session.tossDecision = dec;
    session.toss = session.tossWinnerName + " won toss & elected to " + dec.toLowerCase();
    if (startImmediately) return confirmPlayingXIAndStart(session, session.squadA, []);
    session.status = "SELECT_XI";
    return session;
  }

  function confirmPlayingXIAndStart(session, selectedXI, benchList) {
    const xi = [...(selectedXI || session.squadA || [])].slice(0, 11);
    let rIdx = xi.length + 1;
    while (xi.length < 11) {
      xi.push({
        id: "RES_" + session.teamA.code + "_" + rIdx, countryCode: session.teamA.code,
        fullName: session.teamA.code + " Reserve " + rIdx, jerseyName: "RES" + rIdx, jerseyNumber: 80 + rIdx,
        role: rIdx > 7 ? "Fast Bowler" : "Batsman", region: "Samayun",
        battingHand: "RHB", bowlingStyle: rIdx > 7 ? "Right Arm Fast Medium" : "None (Non-Bowler)",
        batSkill: rIdx > 7 ? 45 : 70, bowlSkill: rIdx > 7 ? 74 : 25, career: {}
      });
      rIdx++;
    }
    const fullBenchA = Array.isArray(benchList) ? benchList : [];
    session.squadA = xi;
    session.benchA = fullBenchA.map((p) => ({ id: p.id, fullName: p.fullName, role: p.role })); // lean!
    session.impactSubsA = fullBenchA.map((p) => ({ ...p }));
    if (Array.isArray(session.impactSubsA) && session.impactSubsA.length > 0) session.impactCandidatesA = session.impactSubsA.slice(0, 5).map((p) => p.id);
    const fullSqB = Array.isArray(session.squadB) ? session.squadB : [];
    session.impactSubsB = fullSqB.slice(11).map((p) => ({ ...p }));
    session.squadB = fullSqB.slice(0, 11);
    session.impactUsedA = false;
    session.impactUsedB = false;
    session.subsLog = [];

    const dec = session.tossDecision || "Bat";
    const tossTeam = session.tossWinnerCode === session.teamA.code ? session.teamA : session.teamB;
    const otherTeam = tossTeam.code === session.teamA.code ? session.teamB : session.teamA;
    const first = dec === "Bat" ? tossTeam : otherTeam;
    const second = first.code === session.teamA.code ? session.teamB : session.teamA;
    const firstSq = first.code === session.teamA.code ? session.squadA : session.squadB;
    const secondSq = second.code === session.teamA.code ? session.squadA : session.squadB;
    const overs = session.format === "T10" ? 10 : session.format === "T25" ? 25 : session.format === "T20I" ? 20 : session.format === "ODI" ? 50 : 450;

    session.innings = [buildInningsState({
      teamObj: first, bowlTeamObj: second, batSquad: firstSq, bowlSquad: secondSq,
      format: session.format, maxOvers: overs, target: null
    })];
    session.currentInningsIdx = 0;
    session.status = "LIVE";
    return session;
  }

  function simOvers(session, mode, opts) {
    if (!session || session.status !== "LIVE") return { ballsSimulated: 0, lastEvent: null };
    const o = opts || {};
    const startInnIdx = session.currentInningsIdx;
    const isTest = session.format === "TEST";
    const tm = isTest ? session.testMeta : null;
    const stopAtInnings = o.stopAtInningsEnd !== false;

    let maxBallsToSim = 6000;
    if (mode === 1 || mode === "1") maxBallsToSim = 6 - (session.innings[startInnIdx].balls % 6);
    else if (mode === "SESSION" && isTest && tm) {
      const nextMark = (Math.floor(tm.dayBalls / TEST_SESSION_BALLS) + 1) * TEST_SESSION_BALLS;
      maxBallsToSim = Math.max(1, nextMark - tm.dayBalls);
    } else if (mode === "DAY" && isTest && tm) {
      maxBallsToSim = Math.max(1, TEST_DAY_BALLS - tm.dayBalls);
    } else if (mode !== "INNINGS" && mode !== "MATCH") {
      maxBallsToSim = Number(mode) * 6;
    }

    const useFast = maxBallsToSim > 12;
    let ballsSimulated = 0, lastEvent = null;
    while (session.status === "LIVE" && ballsSimulated < maxBallsToSim) {
      if (stopAtInnings && mode !== "MATCH" && session.currentInningsIdx !== startInnIdx) break;
      const keepLog = !useFast || (ballsSimulated >= maxBallsToSim - 6);
      const ev = playBall(session, { ...(o.ballOpts || {}), fastMode: !keepLog });
      if (!ev) break;
      lastEvent = ev;
      ballsSimulated++;
      if (ev.matchComplete || session.status !== "LIVE") break;
      if (stopAtInnings && mode !== "MATCH" && ev.inningsComplete) break;
    }
    return {
      ballsSimulated, lastEvent,
      inningsEnded: !!(lastEvent && lastEvent.inningsComplete),
      matchEnded: session.status === "FINISHED"
    };
  }

  function toRecordableResult(session) {
    return {
      format: session.format,
      stadium: session.stadium,
      teamA: session.teamA,
      teamB: session.teamB,
      toss: session.toss,
      innings: session.innings,
      winner: session.winner,
      summary: session.summary,
      motm: session.motm,
      motmPlayerId: session.motmPlayerId || null,
      motmPlayerName: session.motmPlayerName || "",
      matchLabel: session.matchLabel || ""
    };
  }

  function simulateMatch({ format, teamA, teamB, squadA, squadB, stadium, difficulty }) {
    const sess = createLiveSession({
      format, teamA, teamB, squadA, squadB, stadium, difficulty: difficulty || (window.AbristanHQ && window.AbristanHQ._activeDifficulty) || "MEDIUM", skipXISelection: true, showIntro: false
    });
    if (sess.status === "TOSS_DECISION" || sess.status === "INTRO") {
      const dec = (stadium.pitch.dew >= 7 && format !== "TEST") ? "Bowl" : (Math.random() < 0.52 ? "Bat" : "Bowl");
      setTossDecision(sess, dec, true);
    }
    simOvers(sess, "MATCH", { stopAtInningsEnd: false });
    return toRecordableResult(sess);
  }


  function useDrsReview(session) {
    if (!session || session.status !== "LIVE") return null;
    const inn = session.innings[session.currentInningsIdx];
    if (!inn || !inn.pendingDrs) return null;
    const drs = inn.pendingDrs;
    inn.pendingDrs = null;

    const overturned = Math.random() < 0.44;
    if (drs.type === "BAT") {
      if (overturned) {
        const bat = inn.batters[drs.batterIdx];
        const bwl = inn.bowlers[drs.bowlerIdx];
        if (bat) { bat.out = false; bat.howOut = "NOT OUT"; }
        inn.wickets = Math.max(0, inn.wickets - 1);
        inn.striker = drs.batterIdx;
        inn.nextBat = drs.prevNextBat;
        if (bwl) bwl.wickets = drs.prevBowlWkts;
        if (inn.fow.length > drs.prevFowLen) inn.fow.length = drs.prevFowLen;
        if (inn.partnerships.length > drs.prevPshipLen) {
          inn.partnerships.length = drs.prevPshipLen;
          if (inn.partnerships.length) inn.partnerships[inn.partnerships.length - 1].active = true;
        }
        if (inn.lastBalls.length && inn.lastBalls[inn.lastBalls.length - 1].kind === "wicket") {
          inn.lastBalls[inn.lastBalls.length - 1] = { label: "0", kind: "dot" };
        }
        const msg = "[DRS OVERTURNED!] UltraEdge/Ball-Tracking: NOT OUT! " + drs.batterName + " stays! (Review Retained: " + inn.drsBatLeft + " left)";
        inn.commentary.unshift({ type: "milestone-hit", text: msg });
        return { overturned: true, type: "BAT", message: msg };
      } else {
        inn.drsBatLeft = Math.max(0, (inn.drsBatLeft || 1) - 1);
        const msg = "[DRS: OUT STANDS!] Three Reds on Ball-Tracking — " + drs.batterName + " is OUT! (" + inn.drsBatLeft + " reviews left)";
        inn.commentary.unshift({ type: "wicket", text: msg });
        return { overturned: false, type: "BAT", message: msg };
      }
    } else if (drs.type === "BOWL") {
      if (overturned) {
        const bat = inn.batters[drs.batterIdx];
        const bwl = inn.bowlers[drs.bowlerIdx];
        if (bat && !bat.out) {
          bat.out = true;
          bat.howOut = (drs.appealKind === "LBW Appeal" ? "lbw b " : "c WK b ") + (bwl ? bwl.name : "Bowler");
          inn.wickets++;
          if (bwl) bwl.wickets++;
          const activeP = inn.partnerships[inn.partnerships.length - 1];
          if (activeP) activeP.active = false;
          inn.fow.push({ wkt: inn.wickets, score: inn.runs, overs: inn.oversText, batterName: bat.name });
          if (inn.lastBalls.length) inn.lastBalls[inn.lastBalls.length - 1] = { label: "W", kind: "wicket" };
          if (inn.nextBat < 11) {
            inn.striker = inn.nextBat++;
            const nb1 = inn.batters[inn.striker], nb2 = inn.batters[inn.nonStriker];
            inn.partnerships.push({ wkt: inn.wickets + 1, bat1: nb1 ? nb1.name : "Bat", bat2: nb2 ? nb2.name : "Bat", runs: 0, balls: 0, active: true });
          }
          if (inn.wickets >= 10) advanceToNextInningsOrFinish(session);
        }
        const msg = "[DRS OVERTURNED -> OUT!] " + drs.batterName + " given OUT on Review! (Bowling Review Retained: " + inn.drsBowlLeft + " left)";
        inn.commentary.unshift({ type: "milestone-hit", text: msg });
        return { overturned: true, type: "BOWL", message: msg };
      } else {
        inn.drsBowlLeft = Math.max(0, (inn.drsBowlLeft || 1) - 1);
        const msg = "[DRS: NOT OUT!] Pitching outside / Umpire's Call — Review Lost (" + inn.drsBowlLeft + " left)";
        inn.commentary.unshift({ type: "", text: msg });
        return { overturned: false, type: "BOWL", message: msg };
      }
    }
    return null;
  }

  function applyImpactSub(session, teamCode, outPlayerId, inPlayerId, fallbackSubObj) {
    if (!session || session.status !== "LIVE") return { ok: false, msg: "Match live nahi hai." };
    const isSideA = teamCode === session.teamA.code;
    if (isSideA && session.impactUsedA) return { ok: false, msg: "Substitute pehle hi use ho chuka hai!" };
    if (!isSideA && session.impactUsedB) return { ok: false, msg: "Substitute pehle hi use ho chuka hai!" };

    const subs = isSideA ? (session.impactSubsA || []) : (session.impactSubsB || []);
    let subP = subs.find((p) => p.id === inPlayerId) || fallbackSubObj || null;
    if (!subP) return { ok: false, msg: "Substitute player bench mein nahi mila." };
    subP = { ...subP, fullName: subP.fullName || subP.name || "Substitute" };

    const sq = isSideA ? session.squadA : session.squadB;
    const outSqIdx = sq.findIndex((p) => p.id === outPlayerId);
    const outName = outSqIdx !== -1 ? (sq[outSqIdx].fullName || sq[outSqIdx].name) : "Player";
    if (outSqIdx !== -1) sq[outSqIdx] = { ...subP };

    // Remove chosen player from bench list so they cannot be picked twice
    if (isSideA && Array.isArray(session.impactSubsA)) {
      session.impactSubsA = session.impactSubsA.filter((p) => p.id !== subP.id);
    }

    const inn = session.innings[session.currentInningsIdx];
    const mb = calcMentalBonus(subP);
    if (inn && inn.teamCode === teamCode) {
      let bIdx = inn.batters.findIndex((b) => b.id === outPlayerId && !b.out && b.balls === 0);
      if (bIdx === -1) bIdx = inn.batters.findIndex((b, idx) => !b.out && b.balls === 0 && idx >= inn.nextBat);
      if (bIdx === -1) bIdx = inn.batters.findIndex((b) => b.id === outPlayerId && !b.out);
      if (bIdx !== -1) {
        inn.batters[bIdx] = {
          id: subP.id, name: subP.fullName,
          baseBatSkill: subP.batSkill || 75, confidence: mb.conf, formScore: mb.fScore, form: "NORMAL",
          skillBonus: mb.bonus, batSkill: Math.max(20, Math.min(99, (subP.batSkill || 75) + mb.bonus)),
          battingHand: subP.battingHand === "LHB" ? "LHB" : "RHB", shotSkills: subP.shotSkills || {},
          runs: 0, balls: 0, fours: 0, sixes: 0, out: false, howOut: "NOT OUT (SUB)",
          priorRuns: 0, targetCareerM: null, prior50Streak: 0, prior100Streak: 0,
          streak4s: 0, streak6s: 0, htFours: 0, s6Fours: 0, htSixes: 0, s6Sixes: 0,
          nearCareerWarned: false, hitCareerDone: false, near50Warned: false, hit50: false, ballsTo50: 0, near100Warned: false, hit100: false, ballsTo100: 0
        };
      }
    } else if (inn && inn.bowlTeamCode === teamCode) {
      const canBowl = isGenuineBowler(subP);
      if (canBowl) {
        const newBowler = {
          id: subP.id, name: subP.fullName,
          baseBowlSkill: subP.bowlSkill || 74, confidence: mb.conf, formScore: mb.fScore, form: "NORMAL",
          skillBonus: mb.bonus, bowlSkill: Math.max(18, Math.min(99, (subP.bowlSkill || 74) + mb.bonus)),
          bowlingStyle: subP.bowlingStyle, _partTime: false,
          bowlVariations: subP.bowlVariations || {}, varList: getBowlerVariations(subP),
          balls: 0, runs: 0, wickets: 0, maidens: 0, overRuns: 0,
          streakWkts: 0, streakMaidens: 0, htWickets: 0, s6Wickets: 0, htMaidens: 0, s6Maidens: 0,
          priorW: 0, targetWktM: null, nearWktWarned: false, hitWktDone: false, near5ferWarned: false, hit5fer: false
        };
        const bwIdx = inn.bowlers.findIndex((b, idx) => b.id === outPlayerId && b.balls === 0 && idx !== inn.activeBowlerIdx && idx !== inn.lastOverBowlerIdx);
        if (bwIdx !== -1) inn.bowlers[bwIdx] = newBowler;
        else inn.bowlers.push(newBowler); // Push safely — never shift activeBowlerIdx / lastOverBowlerIdx!
      }
      if (Array.isArray(inn.fieldersRoster)) {
        const fIdx = inn.fieldersRoster.findIndex((f) => f.id === outPlayerId);
        if (fIdx !== -1) inn.fieldersRoster[fIdx] = { id: subP.id, name: subP.fullName, isWK: isWicketkeeper(subP), catches: 0, runOuts: 0, wkCatches: 0, stumpings: 0 };
      }
    }

    if (isSideA) {
      session.impactUsedA = true;
      session.impactSubSummaryA = subP.fullName + " IN · " + outName + " OUT";
    } else {
      session.impactUsedB = true;
      session.impactSubSummaryB = subP.fullName + " IN · " + outName + " OUT";
    }
    if (!Array.isArray(session.subsLog)) session.subsLog = [];
    session.subsLog.push({ teamCode, inName: subP.fullName, outName, overs: inn ? inn.oversText : "0.0" });

    const label = (session.format === "T10" || session.format === "T25" || session.format === "T20I") ? "IMPACT SUB ⚡" : "SUBSTITUTE 🔄";
    const msg = "[" + label + "] " + subP.fullName + " replaces " + outName + "!";
    if (inn) inn.commentary.unshift({ type: "milestone-hit", text: msg });
    return { ok: true, msg };
  }

  window.AbristanHQ.MatchEngine = {
    MAX_TEAM_SCORE, BATTING_PLANS, BOWLING_PLANS,
    fmtOvers, isGenuineBowler, isWicketkeeper, isSpinBowler, calcMentalBonus,
    getLivePitch, evaluateBowlingPlanSynergy, classifyPitchType, getBallAgeInfo, getPlayerScoutReport, getLiveMatchupTip,
    sortBattingOrder, batRoleRank,
    FIELD_PRESETS, applyFieldPreset, countFieldersInsideCircle, isInside30Yard,
    createLiveSession, proceedFromIntro, setTossDecision, confirmPlayingXIAndStart,
    startAfterToss: (s, d) => setTossDecision(s, d, false),
    chooseFollowOn, declareInnings, getTestStatusMeta, getTestLeadText,
    playBall, simOvers, autoFillBowlingPlan, getBowlerOverCap, isBowlerEligible,
    toRecordableResult, simulateMatch, useDrsReview, applyImpactSub,

    createWorldCupState(countries, hostCode, excludedCode, format, userCode) {
      const uCode = userCode || "ABR";
      const safeEx = excludedCode === hostCode ? (countries.find((c) => c.code !== hostCode && c.code !== uCode)?.code || "HKG") : excludedCode;
      const sorted = [...countries].sort((a, b) => (b.ratings[format] || 0) - (a.ratings[format] || 0));
      const teams24 = sorted.filter((c) => c.code !== safeEx).slice(0, 24);
      const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
      const hostObj = teams24.find((c) => c.code === hostCode) || teams24[0];
      const ordered = [hostObj, ...shuffle(teams24.filter((c) => c.code !== hostObj.code))];
      const groupNames = ["Group A", "Group B", "Group C", "Group D"];
      const groups = groupNames.map((name, gIdx) => {
        const tList = [];
        for (let k = 0; k < 6; k++) tList.push(ordered[gIdx + k * 4]);
        const table = tList.map((t) => ({
          code: t.code, name: t.name, isHost: t.code === hostCode, isUser: t.code === uCode,
          p: 0, w: 0, l: 0, pts: 0, rf: 0, of: 0, ra: 0, oa: 0, nrr: 0
        }));
        const fixtures = [];
        for (let i = 0; i < tList.length; i++) for (let j = i + 1; j < tList.length; j++) fixtures.push({ a: tList[i].code, b: tList[j].code, played: false });
        return { name, table, fixtures };
      });
      return { format, hostCode, excludedCode: safeEx, stage: "GROUP_STAGE", groups, super12: [], knockouts: { qf: [], sf: [], final: null }, champion: null };
    }
  };
})();
