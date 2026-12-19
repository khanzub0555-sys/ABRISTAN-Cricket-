// File: data.js
// 20 Nations, 300 Players (RHB/LHB + Bowler Category + Tier-Based Unlocked Skills),
// Exact 12-Shot RHB/LHB Maps & All 4 Bowler Variation Guides (Off-Spin, Leg-Spin, Fast, Medium).

window.GameData = (() => {
  const NATIONS = [
    { id: 'ABR', name: 'Abristan', code: 'ABR', color: '#1d4ed8', accent: '#facc15', tier: 92, home: 'Abristan National Arena' },
    { id: 'IND', name: 'India', code: 'IND', color: '#0284c7', accent: '#f97316', tier: 93, home: 'Mumbai Wankhede Bowl' },
    { id: 'AUS', name: 'Australia', code: 'AUS', color: '#eab308', accent: '#15803d', tier: 92, home: 'Melbourne Grand Oval' },
    { id: 'ENG', name: 'England', code: 'ENG', color: '#1e3a8a', accent: '#ef4444', tier: 89, home: 'London Lords Pavilion' },
    { id: 'PAK', name: 'Pakistan', code: 'PAK', color: '#15803d', accent: '#86efac', tier: 87, home: 'Lahore Gaddafi Park' },
    { id: 'NZ',  name: 'New Zealand', code: 'NZ', color: '#1e293b', accent: '#94a3b8', tier: 88, home: 'Auckland Eden Basin' },
    { id: 'SA',  name: 'South Africa', code: 'SA', color: '#166534', accent: '#facc15', tier: 88, home: 'Cape Town Newlands' },
    { id: 'SL',  name: 'Sri Lanka', code: 'SL', color: '#1d4ed8', accent: '#fbbf24', tier: 83, home: 'Colombo Premadasa' },
    { id: 'WI',  name: 'West Indies', code: 'WI', color: '#7f1d1d', accent: '#facc15', tier: 84, home: 'Barbados Kensington' },
    { id: 'BAN', name: 'Bangladesh', code: 'BAN', color: '#065f46', accent: '#dc2626', tier: 81, home: 'Dhaka Mirpur Ground' },
    { id: 'AFG', name: 'Afghanistan', code: 'AFG', color: '#1e40af', accent: '#dc2626', tier: 83, home: 'Kabul Eagle Stadium' },
    { id: 'IRE', name: 'Ireland', code: 'IRE', color: '#16a34a', accent: '#ffffff', tier: 76, home: 'Dublin Malahide Park' },
    { id: 'ZIM', name: 'Zimbabwe', code: 'ZIM', color: '#b91c1c', accent: '#facc15', tier: 75, home: 'Harare Sports Club' },
    { id: 'NED', name: 'Netherlands', code: 'NED', color: '#ea580c', accent: '#1d4ed8', tier: 75, home: 'Rotterdam VRA Ground' },
    { id: 'SCO', name: 'Scotland', code: 'SCO', color: '#312e81', accent: '#e0e7ff', tier: 74, home: 'Edinburgh Grange' },
    { id: 'NAM', name: 'Namibia', code: 'NAM', color: '#1d4ed8', accent: '#ef4444', tier: 72, home: 'Windhoek Wanderers' },
    { id: 'NEP', name: 'Nepal', code: 'NEP', color: '#dc2626', accent: '#1d4ed8', tier: 74, home: 'Kathmandu TU Ground' },
    { id: 'UAE', name: 'UAE', code: 'UAE', color: '#334155', accent: '#22c55e', tier: 73, home: 'Dubai Ring of Fire' },
    { id: 'USA', name: 'USA', code: 'USA', color: '#1e3a8a', accent: '#ef4444', tier: 74, home: 'Dallas Grand Prairie' },
    { id: 'OMA', name: 'Oman', code: 'OMA', color: '#dc2626', accent: '#16a34a', tier: 71, home: 'Muscat Al Amerat' }
  ];

  const ACL_FRANCHISES = [
    { id: 'ACL_ROY', name: 'Abristan Royals', code: 'ABR', city: 'Abristan City', color: '#1d4ed8', accent: '#facc15', purse: 100 },
    { id: 'ACL_QIL', name: 'Qila Knights', code: 'QIL', city: 'Qila Fort', color: '#6d28d9', accent: '#f59e0b', purse: 100 },
    { id: 'ACL_ZAF', name: 'Zafarabad Strikers', code: 'ZAF', city: 'Zafarabad', color: '#dc2626', accent: '#fef08a', purse: 100 },
    { id: 'ACL_SAM', name: 'Samayun Titans', code: 'SAM', city: 'Samayun', color: '#0f766e', accent: '#fbbf24', purse: 100 },
    { id: 'ACL_FAL', name: 'Northern Falcons', code: 'FAL', city: 'North Ridge', color: '#0284c7', accent: '#e0f2fe', purse: 100 },
    { id: 'ACL_DES', name: 'Desert Warriors', code: 'DES', city: 'Sands Valley', color: '#d97706', accent: '#1e293b', purse: 100 },
    { id: 'ACL_SHA', name: 'Coastal Sharks', code: 'SHA', city: 'Port Bay', color: '#0369a1', accent: '#22d3ee', purse: 100 },
    { id: 'ACL_EME', name: 'Emerald Giants', code: 'EME', city: 'Greenfields', color: '#15803d', accent: '#fde047', purse: 100 },
    { id: 'ACL_CAP', name: 'Capital Kings', code: 'CAP', city: 'Central Metro', color: '#b91c1c', accent: '#cbd5e1', purse: 100 },
    { id: 'ACL_VAL', name: 'Valley Blasters', code: 'VAL', city: 'Silver Valley', color: '#be185d', accent: '#fde68a', purse: 100 }
  ];

  const PITCHES = [
    { id: 'FLAT', name: 'Flat Batting Highway', batMod: 1.16, paceMod: 0.85, spinMod: 0.90, tint: '#dfc296', desc: 'High-scoring deck, true bounce for big shots.' },
    { id: 'GREEN', name: 'Green Seam Track', batMod: 0.90, paceMod: 1.22, spinMod: 0.88, tint: '#b7c78f', desc: 'Lively grass cover; fast bowlers get swing & seam.' },
    { id: 'DUSTY', name: 'Dusty Rank Turner', batMod: 0.92, paceMod: 0.86, spinMod: 1.26, tint: '#d4ab74', desc: 'Dry cracks offer sharp spin and uneven bounce.' },
    { id: 'BALANCED', name: 'Balanced Sporting Pitch', batMod: 1.00, paceMod: 1.02, spinMod: 1.02, tint: '#d6b88a', desc: 'Fair contest between bat and ball throughout.' },
    { id: 'SLOW', name: 'Slow Low Track', batMod: 0.88, paceMod: 0.94, spinMod: 1.15, tint: '#c5a87d', desc: 'Slower cutters & spinners thrive; timing is tricky.' }
  ];

  const WEATHERS = [
    { id: 'SUNNY', name: 'Clear & Sunny', swing: 1.00, rainChance: 0.00 },
    { id: 'OVERCAST', name: 'Overcast & Breezy', swing: 1.16, rainChance: 0.08 },
    { id: 'HUMID', name: 'Humid Evening', swing: 1.06, rainChance: 0.04 },
    { id: 'RAIN', name: 'Rain Threat (DLS Risk)', swing: 1.12, rainChance: 0.35 }
  ];

  // EXACT 360° BATSMAN SHOT MAP CATALOG (RHB & LHB — Broadcast View)
  const BATTING_SHOTS = {
    RHB: [
      { id: 1,  name: 'Straight Drive',      deg: 94,   loft: false, bestLen: ['FULL', 'GOOD'],   bestType: ['FAST', 'MEDIUM', 'OFF_SPIN', 'LEG_SPIN'], power: 1.05, risk: 0.85, desc: 'Straight down the ground past the bowler.' },
      { id: 2,  name: 'Cover Drive',         deg: 142,  loft: false, bestLen: ['FULL', 'GOOD'],   bestType: ['FAST', 'MEDIUM'], power: 1.14, risk: 0.95, desc: 'Through extra cover and point on the off-side.' },
      { id: 3,  name: 'On Drive',            deg: 76,   loft: false, bestLen: ['FULL', 'GOOD'],   bestType: ['FAST', 'MEDIUM'], power: 1.06, risk: 0.88, desc: 'Straight past mid-on toward long-on.' },
      { id: 4,  name: 'Square Cut',          deg: 178,  loft: false, bestLen: ['SHORT', 'GOOD'],  bestType: ['FAST', 'MEDIUM', 'OFF_SPIN', 'LEG_SPIN'], power: 1.15, risk: 1.00, desc: 'Off the back foot square past point (off-side).' },
      { id: 5,  name: 'Late Cut / Third Man',deg: 215,  loft: false, bestLen: ['GOOD', 'SHORT'],  bestType: ['FAST', 'MEDIUM', 'OFF_SPIN'], power: 1.00, risk: 0.82, desc: 'Guided late off the bat face behind point.' },
      { id: 6,  name: 'Pull Shot',           deg: 28,   loft: true,  bestLen: ['SHORT'],          bestType: ['FAST', 'MEDIUM'], power: 1.26, risk: 1.12, desc: 'Back-foot cross-batted shot to mid-wicket / square leg.' },
      { id: 7,  name: 'Hook Shot',           deg: -24,  loft: true,  bestLen: ['SHORT'],          bestType: ['FAST'],           power: 1.32, risk: 1.28, desc: 'Against a head-high bouncer toward fine leg.' },
      { id: 8,  name: 'Sweep Shot',          deg: 4,    loft: false, bestLen: ['FULL', 'GOOD'],   bestType: ['OFF_SPIN', 'LEG_SPIN'], power: 1.14, risk: 1.02, desc: 'On one knee to a spinner toward square/fine leg.' },
      { id: 9,  name: 'Reverse Sweep',       deg: 202,  loft: true,  bestLen: ['FULL', 'GOOD'],   bestType: ['OFF_SPIN', 'LEG_SPIN'], power: 1.24, risk: 1.22, desc: 'Switching hands/stance behind point on the off-side.' },
      { id: 10, name: 'Flick / Leg Glance',  deg: 48,   loft: false, bestLen: ['FULL', 'YORKER'], bestType: ['FAST', 'MEDIUM', 'LEG_SPIN'], power: 1.10, risk: 0.86, desc: 'Wristy turn off the pads toward mid-wicket / fine leg.' },
      { id: 11, name: 'Scoop / Dilscoop',    deg: -88,  loft: true,  bestLen: ['YORKER', 'FULL'], bestType: ['FAST', 'MEDIUM'], power: 1.28, risk: 1.30, desc: 'On one knee, scooping the ball directly over the keeper.' },
      { id: 12, name: 'Upper Cut',           deg: -124, loft: true,  bestLen: ['SHORT'],          bestType: ['FAST'],           power: 1.30, risk: 1.25, desc: 'Ramping a short, wide fast ball over slips/third man.' }
    ],
    LHB: [
      { id: 1,  name: 'Straight Drive',           deg: 86,   loft: false, bestLen: ['FULL', 'GOOD'],   bestType: ['FAST', 'MEDIUM', 'OFF_SPIN', 'LEG_SPIN'], power: 1.05, risk: 0.85, desc: 'Straight down the ground past the bowler.' },
      { id: 2,  name: 'Cover Drive',              deg: 38,   loft: false, bestLen: ['FULL', 'GOOD'],   bestType: ['FAST', 'MEDIUM'], power: 1.14, risk: 0.95, desc: 'Through extra cover and point (right off-side).' },
      { id: 3,  name: 'On Drive',                 deg: 104,  loft: false, bestLen: ['FULL', 'GOOD'],   bestType: ['FAST', 'MEDIUM'], power: 1.06, risk: 0.88, desc: 'Past mid-on toward long-on (left leg-side).' },
      { id: 4,  name: 'Square Cut',               deg: 2,    loft: false, bestLen: ['SHORT', 'GOOD'],  bestType: ['FAST', 'MEDIUM', 'OFF_SPIN', 'LEG_SPIN'], power: 1.15, risk: 1.00, desc: 'Back-foot punch square past point (right side).' },
      { id: 5,  name: 'Late Cut / Third Man',     deg: -35,  loft: false, bestLen: ['GOOD', 'SHORT'],  bestType: ['FAST', 'MEDIUM', 'OFF_SPIN'], power: 1.00, risk: 0.82, desc: 'Guided behind point toward third man (upper right).' },
      { id: 6,  name: 'Pull Shot',                deg: 152,  loft: true,  bestLen: ['SHORT'],          bestType: ['FAST', 'MEDIUM'], power: 1.26, risk: 1.12, desc: 'Cross-batted shot to short ball toward mid-wicket (left).' },
      { id: 7,  name: 'Hook Shot',                deg: 204,  loft: true,  bestLen: ['SHORT'],          bestType: ['FAST'],           power: 1.32, risk: 1.28, desc: 'Played to a bouncer toward fine leg (upper left).' },
      { id: 8,  name: 'Sweep Shot',               deg: 176,  loft: false, bestLen: ['FULL', 'GOOD'],   bestType: ['OFF_SPIN', 'LEG_SPIN'], power: 1.14, risk: 1.02, desc: 'On one knee toward square leg or fine leg (left).' },
      { id: 9,  name: 'Reverse Sweep',            deg: -20,  loft: true,  bestLen: ['FULL', 'GOOD'],   bestType: ['OFF_SPIN', 'LEG_SPIN'], power: 1.24, risk: 1.22, desc: 'Against the spin behind point toward third man (right).' },
      { id: 10, name: 'Flick / Leg Glance',       deg: 132,  loft: false, bestLen: ['FULL', 'YORKER'], bestType: ['FAST', 'MEDIUM', 'LEG_SPIN'], power: 1.10, risk: 0.86, desc: 'Wristy shot off the pads toward mid-wicket (left).' },
      { id: 11, name: 'Inside-Out Lofted Drive',  deg: 56,   loft: true,  bestLen: ['FULL', 'GOOD'],   bestType: ['OFF_SPIN', 'LEG_SPIN'], power: 1.28, risk: 1.16, desc: 'Making room and lofting a spinner over extra cover.' },
      { id: 12, name: 'Switch Hit',               deg: -115, loft: true,  bestLen: ['FULL', 'GOOD'],   bestType: ['OFF_SPIN', 'LEG_SPIN', 'MEDIUM'], power: 1.34, risk: 1.32, desc: 'Changing grip and stance completely to bat right-handed.' }
    ]
  };

  const BOWLER_TYPE_LABELS = {
    OFF_SPIN: 'Off-Spinner (Finger Spin)',
    LEG_SPIN: 'Leg-Spinner (Wrist Spin)',
    FAST: 'Fast Bowler (140+ km/h)',
    MEDIUM: 'Medium Pacer (120–139 km/h)'
  };

  const BOWLING_VARIATIONS = {
    OFF_SPIN: [
      { id: 1, name: 'Off-Break (Stock)',   kmh: 86,  curve: 14,  bounce: 3, defLen: 'GOOD',   wktMod: 1.04, econMod: 0.96, desc: 'Turns sharply from off-stump to leg-stump.' },
      { id: 2, name: 'Doosra',              kmh: 89,  curve: -14, bounce: 3, defLen: 'GOOD',   wktMod: 1.22, econMod: 1.05, desc: 'Turns the opposite way (leg to off) with same action.' },
      { id: 3, name: 'Carrom Ball',         kmh: 92,  curve: -10, bounce: 4, defLen: 'GOOD',   wktMod: 1.20, econMod: 0.92, desc: 'Flicked off middle finger; turns either way with zip.' },
      { id: 4, name: 'Arm Ball',            kmh: 95,  curve: 2,   bounce: 2, defLen: 'FULL',   wktMod: 1.14, econMod: 0.90, desc: 'Floats straight on without turning; traps batters LBW.' },
      { id: 5, name: 'Top-Spinner',         kmh: 88,  curve: 0,   bounce: 7, defLen: 'GOOD',   wktMod: 1.12, econMod: 0.95, desc: 'Overspin makes ball dip early and bounce steeply.' },
      { id: 6, name: 'Undercutter / Slider',kmh: 96,  curve: 4,   bounce: 1, defLen: 'FULL',   wktMod: 1.10, econMod: 0.88, desc: 'Flatter trajectory; skids low and fast after pitching.' },
      { id: 7, name: 'Teesra / Jalebi',     kmh: 91,  curve: -6,  bounce: 2, defLen: 'GOOD',   wktMod: 1.18, econMod: 0.94, desc: 'Drifts and dips late before skidding subtly.' }
    ],
    LEG_SPIN: [
      { id: 1, name: 'Leg-Break (Stock)',   kmh: 84,  curve: -15, bounce: 4, defLen: 'GOOD',   wktMod: 1.08, econMod: 1.00, desc: 'Spins away from leg/middle toward off-stump.' },
      { id: 2, name: "Googly (Wrong'un)",   kmh: 87,  curve: 15,  bounce: 4, defLen: 'GOOD',   wktMod: 1.25, econMod: 0.98, desc: 'Back-of-hand release; turns sharply inward.' },
      { id: 3, name: 'Flipper',             kmh: 94,  curve: 0,   bounce: 1, defLen: 'FULL',   wktMod: 1.18, econMod: 0.90, desc: 'Squeezed out faster; skids very low after pitching.' },
      { id: 4, name: 'Top-Spinner',         kmh: 86,  curve: 0,   bounce: 8, defLen: 'GOOD',   wktMod: 1.14, econMod: 0.96, desc: 'Spins forward, dipping and bouncing steeper.' },
      { id: 5, name: 'Slider',              kmh: 95,  curve: -3,  bounce: 2, defLen: 'FULL',   wktMod: 1.10, econMod: 0.88, desc: 'Slides straight through quickly without turning.' },
      { id: 6, name: 'Zooter',              kmh: 93,  curve: 2,   bounce: 1, defLen: 'YORKER', wktMod: 1.16, econMod: 0.86, desc: 'Rare flipper that floats flat and skids low.' }
    ],
    FAST: [
      { id: 1, name: 'Outswinger',          kmh: 143, curve: -12, bounce: 4, defLen: 'FULL',   wktMod: 1.15, econMod: 0.96, desc: 'Curves away from the batter late in the air.' },
      { id: 2, name: 'Inswinger',           kmh: 144, curve: 12,  bounce: 3, defLen: 'FULL',   wktMod: 1.16, econMod: 0.96, desc: 'Curves inward toward pads and stumps for LBW/Bowled.' },
      { id: 3, name: 'Reverse Swing',       kmh: 147, curve: 16,  bounce: 3, defLen: 'FULL',   wktMod: 1.26, econMod: 0.90, desc: 'Late high-pace swing in the opposite direction.' },
      { id: 4, name: 'Yorker',              kmh: 146, curve: 3,   bounce: 1, defLen: 'YORKER', wktMod: 1.20, econMod: 0.78, desc: 'Pitched right at the base of the stumps or toes.' },
      { id: 5, name: 'Bouncer / Short Ball',kmh: 145, curve: 0,   bounce: 9, defLen: 'SHORT',  wktMod: 1.18, econMod: 1.06, desc: 'Banged in halfway down to rise toward chest/helmet.' },
      { id: 6, name: 'Off-Cutter',          kmh: 132, curve: 10,  bounce: 3, defLen: 'GOOD',   wktMod: 1.14, econMod: 0.88, desc: 'Grips and cuts inward off the pitch.' },
      { id: 7, name: 'Leg-Cutter',          kmh: 131, curve: -10, bounce: 3, defLen: 'GOOD',   wktMod: 1.14, econMod: 0.90, desc: 'Deviates away from the batter off the seam.' },
      { id: 8, name: 'Slower Ball',         kmh: 118, curve: 4,   bounce: 3, defLen: 'GOOD',   wktMod: 1.16, econMod: 0.84, desc: 'Disguised change of pace to deceive early swings.' },
      { id: 9, name: 'Wobble Seam',         kmh: 141, curve: 7,   bounce: 5, defLen: 'GOOD',   wktMod: 1.22, econMod: 0.92, desc: 'Unsteady seam jags unpredictably off the pitch.' }
    ],
    MEDIUM: [
      { id: 1, name: 'Stock Seam-Up',         kmh: 132, curve: -5, bounce: 4, defLen: 'GOOD',   wktMod: 1.06, econMod: 0.92, desc: 'Upright seam aimed at top of off-stump.' },
      { id: 2, name: 'Conventional Swing',    kmh: 130, curve: -11,bounce: 3, defLen: 'FULL',   wktMod: 1.14, econMod: 0.94, desc: 'Controlled late swing in the air.' },
      { id: 3, name: 'Knuckleball',           kmh: 112, curve: 2,  bounce: 2, defLen: 'GOOD',   wktMod: 1.18, econMod: 0.85, desc: 'Floats without rotation and dips late.' },
      { id: 4, name: 'Back-of-Hand Slower',   kmh: 114, curve: 11, bounce: 4, defLen: 'GOOD',   wktMod: 1.17, econMod: 0.86, desc: 'Released off back of wrist with fast arm speed.' },
      { id: 5, name: 'Split-Finger Slower',   kmh: 116, curve: -4, bounce: 3, defLen: 'GOOD',   wktMod: 1.12, econMod: 0.88, desc: 'Wide finger grip reduces speed without altering action.' },
      { id: 6, name: 'Wide Yorker',           kmh: 133, curve: -4, bounce: 1, defLen: 'YORKER', wktMod: 1.08, econMod: 0.76, desc: 'Aimed just inside wide tramline on off-side.' },
      { id: 7, name: 'Slower Bouncer',        kmh: 115, curve: 0,  bounce: 8, defLen: 'SHORT',  wktMod: 1.16, econMod: 0.92, desc: 'Deceptive short ball 15–20 km/h slower.' },
      { id: 8, name: 'Cross-Seam Delivery',   kmh: 134, curve: 6,  bounce: 3, defLen: 'GOOD',   wktMod: 1.13, econMod: 0.90, desc: 'Horizontal seam skids unpredictably off the pitch.' }
    ]
  };

  const PITCH_LENGTHS = [
    { id: 'YORKER', label: 'Yorker', yFrac: 0.08 },
    { id: 'FULL',   label: 'Full',   yFrac: 0.25 },
    { id: 'GOOD',   label: 'Good',   yFrac: 0.48 },
    { id: 'SHORT',  label: 'Short',  yFrac: 0.72 }
  ];

  const PITCH_LINES = [
    { id: 'OFF',    label: 'Off Stump', xOffset: -11 },
    { id: 'MIDDLE', label: 'Middle',    xOffset: 0 },
    { id: 'LEG',    label: 'Leg Stump', xOffset: 11 }
  ];

  function getShotCatalog(batHand) {
    return BATTING_SHOTS[batHand === 'LHB' ? 'LHB' : 'RHB'];
  }

  function getBowlerVariations(bowlType) {
    return BOWLING_VARIATIONS[bowlType] || BOWLING_VARIATIONS.MEDIUM;
  }

  function assignDefaultSkills(p, randFn) {
    const r = randFn || Math.random;
    if (!p.batHand) p.batHand = r() < 0.30 ? 'LHB' : 'RHB';

    if (!p.bowlType) {
      if (p.role === 'SPIN' || p.style === 'Spin AR') {
        p.bowlType = (p.style === 'Leg Spin' || r() < 0.45) ? 'LEG_SPIN' : 'OFF_SPIN';
      } else if (p.role === 'PACE') {
        p.bowlType = (p.style === 'Express' || p.bowl >= 84) ? 'FAST' : 'MEDIUM';
      } else {
        p.bowlType = r() < 0.5 ? 'MEDIUM' : 'OFF_SPIN';
      }
    }

    if (!Array.isArray(p.batSkills) || p.batSkills.length === 0) {
      let count = 2;
      if (p.bat >= 93) count = 12;
      else if (p.bat >= 88) count = 9 + Math.floor(r() * 3);
      else if (p.bat >= 80) count = 6 + Math.floor(r() * 3);
      else if (p.bat >= 68) count = 4 + Math.floor(r() * 2);
      else if (p.bat >= 52) count = 3;
      else count = 2;

      const basePool = [1, 2, 3, 4, 6, 10, 5, 8, 7, 11, 9, 12];
      const picked = new Set([1]);
      if (count >= 2) picked.add(p.bat >= 70 ? 2 : 6);
      const rest = basePool.filter(id => !picked.has(id));
      for (let i = 0; i < rest.length && picked.size < count; i++) picked.add(rest[i]);
      p.batSkills = Array.from(picked).sort((a, b) => a - b);
    }

    const maxVars = getBowlerVariations(p.bowlType).length;
    if (!Array.isArray(p.bowlSkills) || p.bowlSkills.length === 0) {
      let vCount = 2;
      if (p.bowl >= 91) vCount = maxVars;
      else if (p.bowl >= 84) vCount = Math.min(maxVars, 5 + Math.floor(r() * (maxVars - 4)));
      else if (p.bowl >= 74) vCount = Math.min(maxVars, 4 + Math.floor(r() * 2));
      else if (p.bowl >= 58) vCount = Math.min(maxVars, 3);
      else vCount = 2;

      const picked = new Set([1]);
      for (let id = 2; id <= maxVars && picked.size < vCount; id++) picked.add(id);
      p.bowlSkills = Array.from(picked).sort((a, b) => a - b);
    }
    return p;
  }

  const NAME_POOLS = {
    ABR: {
      first: ['Shaan', 'Zubaid', 'Salman', 'Ayaan', 'Farhan', 'Zaid', 'Kabir', 'Armaan', 'Tariq', 'Imran', 'Danish', 'Rehan', 'Sohail', 'Bilal', 'Usman'],
      last: ['Khan', 'Mirza', 'Qureshi', 'Sheikh', 'Raza', 'Siddiqui', 'Malik', 'Ansari', 'Chauhan', 'Pathan', 'Baig', 'Hashmi', 'Zafar', 'Syed', 'Ali']
    },
    IND: {
      first: ['Rohit', 'Virat', 'Shubman', 'Surya', 'Rishabh', 'Hardik', 'Ravindra', 'Jasprit', 'Kuldeep', 'Arshdeep', 'Yashasvi', 'Shreyas', 'Axar', 'Mohammed', 'Sanju'],
      last: ['Sharma', 'Kohli', 'Gill', 'Yadav', 'Pant', 'Pandya', 'Jadeja', 'Bumrah', 'Siraj', 'Singh', 'Jaiswal', 'Iyer', 'Patel', 'Shami', 'Samson']
    },
    AUS: {
      first: ['Travis', 'Steve', 'Marnus', 'Glenn', 'Mitchell', 'Pat', 'Josh', 'Adam', 'Cameron', 'Alex', 'Tim', 'Nathan', 'Jake', 'Marcus', 'Spencer'],
      last: ['Head', 'Smith', 'Labuschagne', 'Maxwell', 'Starc', 'Cummins', 'Hazlewood', 'Zampa', 'Green', 'Carey', 'David', 'Lyon', 'Inglis', 'Stoinis', 'Marsh']
    },
    ENG: {
      first: ['Jos', 'Phil', 'Joe', 'Harry', 'Ben', 'Liam', 'Sam', 'Jofra', 'Mark', 'Adil', 'Gus', 'Ollie', 'Will', 'Reece', 'Chris'],
      last: ['Buttler', 'Salt', 'Root', 'Brook', 'Stokes', 'Livingstone', 'Curran', 'Archer', 'Wood', 'Rashid', 'Atkinson', 'Pope', 'Jacks', 'Topley', 'Woakes']
    },
    PAK: {
      first: ['Babar', 'Mohammad', 'Fakhar', 'Saim', 'Salman', 'Shadab', 'Shaheen', 'Naseem', 'Haris', 'Abrar', 'Iftikhar', 'Saud', 'Agha', 'Zaman', 'Abbas'],
      last: ['Azam', 'Rizwan', 'Zaman', 'Ayub', 'Ali', 'Khan', 'Afridi', 'Shah', 'Rauf', 'Ahmed', 'Chacha', 'Shakeel', 'Jamal', 'Wasim', 'Mir']
    },
    NZ: {
      first: ['Kane', 'Devon', 'Rachin', 'Daryl', 'Glenn', 'Mitchell', 'Trent', 'Matt', 'Lockie', 'Ish', 'Will', 'Tom', 'Mark', 'Kyle', 'Ben'],
      last: ['Williamson', 'Conway', 'Ravindra', 'Mitchell', 'Phillips', 'Santner', 'Boult', 'Henry', 'Ferguson', 'Sodhi', 'Young', 'Latham', 'Chapman', 'Jamieson', 'Sears']
    },
    SA: {
      first: ['Aiden', 'Quinton', 'Heinrich', 'David', 'Tristan', 'Marco', 'Kagiso', 'Anrich', 'Keshav', 'Tabraiz', 'Temba', 'Ryan', 'Gerald', 'Lungi', 'Reeza'],
      last: ['Markram', 'de Kock', 'Klaasen', 'Miller', 'Stubbs', 'Jansen', 'Rabada', 'Nortje', 'Maharaj', 'Shamsi', 'Bavuma', 'Rickelton', 'Coetzee', 'Ngidi', 'Hendricks']
    },
    SL: {
      first: ['Pathum', 'Kusal', 'Charith', 'Sadeera', 'Kamindu', 'Wanindu', 'Dasun', 'Maheesh', 'Matheesha', 'Dushmantha', 'Dunith', 'Avishka', 'Angelo', 'Dilshan', 'Asitha'],
      last: ['Nissanka', 'Mendis', 'Asalanka', 'Samarawickrama', 'Fernando', 'Hasaranga', 'Shanaka', 'Theekshana', 'Pathirana', 'Chameera', 'Wellalage', 'Perera', 'Mathews', 'Madushanka', 'Rajitha']
    },
    WI: {
      first: ['Nicholas', 'Shai', 'Brandon', 'Rovman', 'Shimron', 'Andre', 'Jason', 'Romario', 'Alzarri', 'Akeal', 'Gudakesh', 'Shamar', 'Kyle', 'Roston', 'Obed'],
      last: ['Pooran', 'Hope', 'King', 'Powell', 'Hetmyer', 'Russell', 'Holder', 'Shepherd', 'Joseph', 'Hosein', 'Motie', 'Ford', 'Mayers', 'Chase', 'McCoy']
    },
    BAN: {
      first: ['Litton', 'Najmul', 'Towhid', 'Shakib', 'Mahmudullah', 'Mehidy', 'Taskin', 'Mustafizur', 'Shoriful', 'Rishad', 'Tanzid', 'Soumya', 'Jaker', 'Nahid', 'Hasan'],
      last: ['Das', 'Shanto', 'Hridoy', 'Al Hasan', 'Riyad', 'Miraz', 'Ahmed', 'Rahman', 'Islam', 'Hossain', 'Tamim', 'Sarkar', 'Ali', 'Rana', 'Mahmud']
    },
    AFG: {
      first: ['Rahmanullah', 'Ibrahim', 'Azmatullah', 'Gulbadin', 'Mohammad', 'Rashid', 'Mujeeb', 'Noor', 'Fazalhaq', 'Naveen', 'Hashmatullah', 'Rahmat', 'Karim', 'Fareed', 'Allah'],
      last: ['Gurbaz', 'Zadran', 'Omarzai', 'Naib', 'Nabi', 'Khan', 'Ur Rahman', 'Ahmad', 'Farooqi', 'ul-Haq', 'Shahidi', 'Shah', 'Janat', 'Malik', 'Ghazanfar']
    },
    DEFAULT: {
      first: ['Liam', 'Paul', 'George', 'Max', 'Ryan', 'Colin', 'Mark', 'David', 'Aaron', 'Sean', 'Karan', 'Vikram', 'Aarav', 'Rohan', 'Bilal'],
      last: ['Stirling', 'Tector', 'Campher', 'Adair', 'Little', 'Dockrell', 'Raza', 'Muzarabani', 'Edwards', 'de Leede', 'Munsey', 'Erasmus', 'Paudel', 'Waseem', 'Jones']
    }
  };

  const SQUAD_TEMPLATE = [
    { role: 'BAT',  style: 'Opener',      batBias: 8,   bowlBias: -35, bowlType: 'MEDIUM',   hand: 'RHB' },
    { role: 'BAT',  style: 'Opener',      batBias: 6,   bowlBias: -35, bowlType: 'OFF_SPIN', hand: 'LHB' },
    { role: 'BAT',  style: 'Anchor',      batBias: 9,   bowlBias: -30, bowlType: 'MEDIUM',   hand: 'RHB' },
    { role: 'BAT',  style: 'Finisher',    batBias: 5,   bowlBias: -28, bowlType: 'OFF_SPIN', hand: 'RHB' },
    { role: 'WK',   style: 'Keeper-Bat',  batBias: 4,   bowlBias: -40, bowlType: 'MEDIUM',   hand: 'LHB' },
    { role: 'AR',   style: 'Pace AR',     batBias: 1,   bowlBias: 1,   bowlType: 'MEDIUM',   hand: 'RHB' },
    { role: 'AR',   style: 'Spin AR',     batBias: 0,   bowlBias: 2,   bowlType: 'OFF_SPIN', hand: 'LHB' },
    { role: 'AR',   style: 'Finisher AR', batBias: 2,   bowlBias: -2,  bowlType: 'MEDIUM',   hand: 'RHB' },
    { role: 'PACE', style: 'Express',     batBias: -26, bowlBias: 9,   bowlType: 'FAST',     hand: 'RHB' },
    { role: 'PACE', style: 'Swing',       batBias: -28, bowlBias: 7,   bowlType: 'FAST',     hand: 'LHB' },
    { role: 'PACE', style: 'Death',       batBias: -30, bowlBias: 6,   bowlType: 'MEDIUM',   hand: 'RHB' },
    { role: 'SPIN', style: 'Leg Spin',    batBias: -24, bowlBias: 8,   bowlType: 'LEG_SPIN', hand: 'RHB' },
    { role: 'SPIN', style: 'Off Spin',    batBias: -22, bowlBias: 6,   bowlType: 'OFF_SPIN', hand: 'LHB' },
    { role: 'BAT',  style: 'Reserve Bat', batBias: 1,   bowlBias: -30, bowlType: 'OFF_SPIN', hand: 'RHB' },
    { role: 'WK',   style: 'Reserve WK',  batBias: -1,  bowlBias: -38, bowlType: 'MEDIUM',   hand: 'RHB' }
  ];

  function seededRand(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, Math.round(v))); }

  function createEmptyCareer() {
    return {
      matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, hs: 0, fifties: 0, hundreds: 0,
      wickets: 0, oversBalls: 0, runsConceded: 0, bestWkts: 0, bestRuns: 999, fiveWkts: 0,
      aclRuns: 0, aclWickets: 0, aclMatches: 0,
      shotMap: [],
      pitchMap: []
    };
  }

  function generateAllPlayers() {
    const rand = seededRand(20261219);
    const players = [];
    let pid = 1;

    NATIONS.forEach((nation, nIdx) => {
      const pool = NAME_POOLS[nation.id] || NAME_POOLS.DEFAULT;
      SQUAD_TEMPLATE.forEach((slot, idx) => {
        const fn = pool.first[(idx + nIdx) % pool.first.length];
        const ln = pool.last[(idx * 3 + nIdx) % pool.last.length];
        const fullName = nation.id === 'ABR' && idx === 0
          ? 'Shaan Khan'
          : (nation.id === 'ABR' && idx === 1 ? 'Zubaid Mirza' : `${fn} ${ln}`);

        const jitterBat = (rand() - 0.5) * 10;
        const jitterBowl = (rand() - 0.5) * 10;
        const bat = clamp(nation.tier + slot.batBias + jitterBat, 30, 98);
        const bowl = clamp(nation.tier + slot.bowlBias + jitterBowl, 20, 98);
        const age = clamp(19 + rand() * 16, 18, 36);
        const ovr = slot.role === 'AR'
          ? Math.round((bat + bowl) * 0.54)
          : (slot.role === 'PACE' || slot.role === 'SPIN' ? bowl : bat);

        const p = {
          id: `P${String(pid++).padStart(3, '0')}`,
          name: fullName,
          country: nation.id,
          role: slot.role,
          style: slot.style,
          batHand: slot.hand,
          bowlType: slot.bowlType,
          bat,
          bowl,
          ovr: clamp(ovr, 45, 98),
          age,
          form: clamp(65 + rand() * 30, 45, 99),
          stamina: clamp(82 + rand() * 18, 70, 100),
          injuredMatches: 0,
          aclTeam: null,
          aclPrice: 0,
          basePrice: ovr >= 88 ? 2 : (ovr >= 80 ? 1 : 0.5),
          retired: false,
          batSkills: [],
          bowlSkills: [],
          career: createEmptyCareer()
        };

        assignDefaultSkills(p, rand);
        players.push(p);
      });
    });

    return players;
  }

  return {
    NATIONS,
    ACL_FRANCHISES,
    PITCHES,
    WEATHERS,
    BATTING_SHOTS,
    BOWLING_VARIATIONS,
    BOWLER_TYPE_LABELS,
    PITCH_LENGTHS,
    PITCH_LINES,
    getShotCatalog,
    getBowlerVariations,
    assignDefaultSkills,
    createEmptyCareer,
    generateAllPlayers
  };
})();
