// File: abristan_data.js (Place in same root folder as index.html)
window.AbristanHQ = window.AbristanHQ || {};

window.AbristanHQ.FORMATS = ["TEST", "ODI", "T20I"];

window.AbristanHQ.ASSET_SLOTS = [
  { key: "flag",      label: "National Flag" },
  { key: "symbol",    label: "National Symbol" },
  { key: "boardLogo", label: "Board Logo (ACB)" },
  { key: "jersey",    label: "Match Jersey" },
  { key: "helmet",    label: "Helmet" },
  { key: "bat",       label: "Cricket Bat" },
  { key: "ball",      label: "Match Ball" }
];

window.AbristanHQ.ABRISTAN_REGIONS = [
  "Samayun", "Paristan", "Kohistan", "Al Nooriz", "Zanooriz"
];

// Official 15 Venues from Abristan Cricket Board Directory (v2)
window.AbristanHQ.ABRISTAN_STADIUMS = [
  // 1. Samayun Region
  {
    id: "ST_SAM_01", region: "Samayun", city: "Samayun City",
    name: "Sultan-e-Samayun International Cricket Stadium", rank: 1, capacity: "95,000-1,00,000",
    pitchSummary: "Flat Batting Track; assists spinners on Days 4-5",
    pitch: { batting: 9, pace: 4, spin: 7, swing: 4, dew: 5 }
  },
  {
    id: "ST_SAM_02", region: "Samayun", city: "New Samayun",
    name: "New Samayun Crescent Cricket Ground", rank: 4, capacity: "55,000-60,000",
    pitchSummary: "True Bounce Batting Paradise; fast outfield (Ideal for T20/ODI)",
    pitch: { batting: 10, pace: 6, spin: 4, swing: 4, dew: 6 }
  },
  {
    id: "ST_SAM_03", region: "Samayun", city: "Abriyah",
    name: "Abriyah Cloudspire Cricket Ground", rank: null, capacity: "32,000-35,000",
    pitchSummary: "Seam & Swing Friendly (Overcast conditions)",
    pitch: { batting: 5, pace: 8, spin: 3, swing: 9, dew: 4 }
  },
  {
    id: "ST_SAM_04", region: "Samayun", city: "Zarah",
    name: "Zarah Royal Cricket Pavilion", rank: null, capacity: "28,000-30,000",
    pitchSummary: "Slow & Low Track (Favors finger spinners)",
    pitch: { batting: 5, pace: 3, spin: 9, swing: 3, dew: 3 }
  },
  {
    id: "ST_SAM_05", region: "Samayun", city: "Shaan City",
    name: "Shaan-e-Abristan Cricket Stadium", rank: null, capacity: "38,000-42,000",
    pitchSummary: "Balanced All-Round Pitch (Even contest)",
    pitch: { batting: 7, pace: 7, spin: 6, swing: 6, dew: 5 }
  },

  // 2. Paristan Region
  {
    id: "ST_PAR_01", region: "Paristan", city: "Saba",
    name: "Queen of Saba Cricket Stadium", rank: 3, capacity: "65,000-70,000",
    pitchSummary: "Pace & Swing Friendly (Morning breeze & green tinge)",
    pitch: { batting: 6, pace: 9, spin: 4, swing: 9, dew: 5 }
  },
  {
    id: "ST_PAR_02", region: "Paristan", city: "Mohammaddan",
    name: "Mohammaddan Grand Cricket Oval", rank: 5, capacity: "45,000-50,000",
    pitchSummary: "Spin-Friendly Dry Track (Sharp turn & variable bounce)",
    pitch: { batting: 5, pace: 4, spin: 10, swing: 3, dew: 2 }
  },
  {
    id: "ST_PAR_03", region: "Paristan", city: "Zayd",
    name: "Zayd Emerald Cricket Ground", rank: null, capacity: "25,000-28,000",
    pitchSummary: "Lush Green Sporting Pitch (Early help for pacers)",
    pitch: { batting: 6, pace: 8, spin: 4, swing: 8, dew: 5 }
  },

  // 3. Kohistan Region
  {
    id: "ST_KOH_01", region: "Kohistan", city: "Koh-E-Qaf",
    name: "Qaf Summit High-Altitude Cricket Ground", rank: null, capacity: "22,000-25,000",
    pitchSummary: "Extra Pace & Steep Bounce (Thin mountain air; ball travels fast)",
    pitch: { batting: 7, pace: 10, spin: 3, swing: 7, dew: 3 }
  },
  {
    id: "ST_KOH_02", region: "Kohistan", city: "Koh-e-Nidah",
    name: "Nidah Echo Valley Cricket Oval", rank: null, capacity: "18,000-20,000",
    pitchSummary: "Heavy Swing & Seam Movement (Cool valley winds)",
    pitch: { batting: 5, pace: 8, spin: 3, swing: 10, dew: 4 }
  },

  // 4. Al Nooriz Region
  {
    id: "ST_ALN_01", region: "Al Nooriz", city: "Madinat-Ul-Fatah",
    name: "Fatah National Cricket Ground (The Victory Oval)", rank: 2, capacity: "75,000-80,000",
    pitchSummary: "Balanced Sporting Pitch (Good bounce, carry & reverse swing)",
    pitch: { batting: 8, pace: 8, spin: 6, swing: 7, dew: 5 }
  },
  {
    id: "ST_ALN_02", region: "Al Nooriz", city: "Al Noor City",
    name: "Al-Noor Floodlight Cricket Stadium", rank: null, capacity: "35,000-40,000",
    pitchSummary: "Flat Batting Track; dew factor under lights",
    pitch: { batting: 9, pace: 5, spin: 4, swing: 5, dew: 9 }
  },
  {
    id: "ST_ALN_03", region: "Al Nooriz", city: "Al Zahra",
    name: "Al-Zahra Blossom Cricket Ground", rank: null, capacity: "26,000-30,000",
    pitchSummary: "Red-Soil Pitch (Good bounce & spin grip)",
    pitch: { batting: 7, pace: 6, spin: 8, swing: 5, dew: 4 }
  },

  // 5. Zanooriz Region
  {
    id: "ST_ZAN_01", region: "Zanooriz", city: "Zariz",
    name: "Zariz Jewel Cricket Stadium", rank: null, capacity: "30,000-34,000",
    pitchSummary: "Dry & Abrasive Track (Reverse swing & wrist spin)",
    pitch: { batting: 6, pace: 6, spin: 9, swing: 7, dew: 4 }
  },
  {
    id: "ST_ZAN_02", region: "Zanooriz", city: "Arabian City",
    name: "Al-Bahr Coastal Cricket Ground", rank: null, capacity: "35,000-38,000",
    pitchSummary: "Sea-Breeze Swing Early; flattens out for batting",
    pitch: { batting: 8, pace: 6, spin: 5, swing: 8, dew: 7 }
  }
];

// 25 International Countries (24 play in World Cup)
window.AbristanHQ.DEFAULT_COUNTRIES = [
  { code: "ABR", name: "ABRISTAN", isHost: true, tier: "Full", ratings: { TEST: 124, ODI: 126, T20I: 274 } },
  { code: "IND", name: "India", tier: "Full", ratings: { TEST: 122, ODI: 124, T20I: 272 } },
  { code: "AUS", name: "Australia", tier: "Full", ratings: { TEST: 125, ODI: 121, T20I: 266 } },
  { code: "ENG", name: "England", tier: "Full", ratings: { TEST: 116, ODI: 114, T20I: 264 } },
  { code: "PAK", name: "Pakistan", tier: "Full", ratings: { TEST: 104, ODI: 112, T20I: 256 } },
  { code: "RSA", name: "South Africa", tier: "Full", ratings: { TEST: 118, ODI: 116, T20I: 261 } },
  { code: "NZL", name: "New Zealand", tier: "Full", ratings: { TEST: 115, ODI: 115, T20I: 258 } },
  { code: "SRL", name: "Sri Lanka", tier: "Full", ratings: { TEST: 96, ODI: 103, T20I: 244 } },
  { code: "WIN", name: "West Indies", tier: "Full", ratings: { TEST: 88, ODI: 98, T20I: 252 } },
  { code: "BAN", name: "Bangladesh", tier: "Full", ratings: { TEST: 84, ODI: 95, T20I: 238 } },
  { code: "AFG", name: "Afghanistan", tier: "Full", ratings: { TEST: 76, ODI: 104, T20I: 249 } },
  { code: "IRE", name: "Ireland", tier: "Full", ratings: { TEST: 64, ODI: 78, T20I: 218 } },
  { code: "ZIM", name: "Zimbabwe", tier: "Full", ratings: { TEST: 62, ODI: 76, T20I: 214 } },
  { code: "NED", name: "Netherlands", tier: "Associate", ratings: { TEST: 52, ODI: 74, T20I: 212 } },
  { code: "SCO", name: "Scotland", tier: "Associate", ratings: { TEST: 50, ODI: 72, T20I: 210 } },
  { code: "NAM", name: "Namibia", tier: "Associate", ratings: { TEST: 46, ODI: 68, T20I: 204 } },
  { code: "UAE", name: "United Arab Emirates", tier: "Associate", ratings: { TEST: 45, ODI: 66, T20I: 201 } },
  { code: "NEP", name: "Nepal", tier: "Associate", ratings: { TEST: 48, ODI: 70, T20I: 208 } },
  { code: "USA", name: "United States", tier: "Associate", ratings: { TEST: 44, ODI: 69, T20I: 206 } },
  { code: "OMA", name: "Oman", tier: "Associate", ratings: { TEST: 40, ODI: 62, T20I: 194 } },
  { code: "CAN", name: "Canada", tier: "Associate", ratings: { TEST: 39, ODI: 60, T20I: 191 } },
  { code: "PNG", name: "Papua New Guinea", tier: "Associate", ratings: { TEST: 36, ODI: 57, T20I: 186 } },
  { code: "UGA", name: "Uganda", tier: "Associate", ratings: { TEST: 34, ODI: 54, T20I: 182 } },
  { code: "KEN", name: "Kenya", tier: "Associate", ratings: { TEST: 35, ODI: 53, T20I: 180 } },
  { code: "HKG", name: "Hong Kong", tier: "Associate", ratings: { TEST: 32, ODI: 51, T20I: 178 } }
];

window.AbristanHQ.createPlayer = function (p) {
  return {
    id: p.id,
    fullName: p.fullName,
    jerseyName: (p.jerseyName || p.fullName.split(" ").pop()).toUpperCase(),
    jerseyNumber: Number(p.jerseyNumber) || 1,
    role: p.role || "All-Rounder",
    region: p.region || "Samayun",
    battingStyle: p.battingStyle || "Right-Hand Bat",
    bowlingStyle: p.bowlingStyle || "Right-Arm Medium",
    batSkill: Number(p.batSkill) || 78,
    bowlSkill: Number(p.bowlSkill) || 68,
    inXI: p.inXI !== undefined ? p.inXI : false,
    isCaptain: !!p.isCaptain,
    isVC: !!p.isVC,
    stats: p.stats || { matches: 0, runs: 0, highScore: 0, wickets: 0, bestBowl: "0/0" }
  };
};

window.AbristanHQ.DEFAULT_SQUAD = [
  window.AbristanHQ.createPlayer({ id: "ABR01", fullName: "Shaan Khan", jerseyName: "SHAAN", jerseyNumber: 7, role: "Batter", region: "Samayun", batSkill: 94, bowlSkill: 58, inXI: true, isCaptain: true }),
  window.AbristanHQ.createPlayer({ id: "ABR02", fullName: "Zayd Al-Fatah", jerseyName: "ZAYD", jerseyNumber: 10, role: "Opening Batter", region: "Al Nooriz", battingStyle: "Left-Hand Bat", batSkill: 91, bowlSkill: 45, inXI: true, isVC: true }),
  window.AbristanHQ.createPlayer({ id: "ABR03", fullName: "Amaan Samayuni", jerseyName: "AMAAN", jerseyNumber: 18, role: "Top-Order Batter", region: "Samayun", batSkill: 89, bowlSkill: 50, inXI: true }),
  window.AbristanHQ.createPlayer({ id: "ABR04", fullName: "Farhan Paristani", jerseyName: "FARHAN", jerseyNumber: 23, role: "Middle-Order Batter", region: "Paristan", battingStyle: "Left-Hand Bat", batSkill: 86, bowlSkill: 56, inXI: true }),
  window.AbristanHQ.createPlayer({ id: "ABR05", fullName: "Bilal Noori", jerseyName: "BILAL", jerseyNumber: 17, role: "Wicketkeeper", region: "Al Nooriz", bowlingStyle: "Wicketkeeper", batSkill: 85, bowlSkill: 20, inXI: true }),
  window.AbristanHQ.createPlayer({ id: "ABR06", fullName: "Tariq Kohistani", jerseyName: "TARIQ", jerseyNumber: 45, role: "All-Rounder", region: "Kohistan", bowlingStyle: "Right-Arm Fast", batSkill: 83, bowlSkill: 85, inXI: true }),
  window.AbristanHQ.createPlayer({ id: "ABR07", fullName: "Rizwan Zanoori", jerseyName: "RIZWAN", jerseyNumber: 33, role: "All-Rounder", region: "Zanooriz", bowlingStyle: "Right-Arm Fast-Medium", batSkill: 80, bowlSkill: 84, inXI: true }),
  window.AbristanHQ.createPlayer({ id: "ABR08", fullName: "Danish Zariz", jerseyName: "DANISH", jerseyNumber: 9, role: "Leg Spinner", region: "Zanooriz", bowlingStyle: "Right-Arm Legbreak", batSkill: 58, bowlSkill: 90, inXI: true }),
  window.AbristanHQ.createPlayer({ id: "ABR09", fullName: "Imran Mohammaddani", jerseyName: "IMRAN", jerseyNumber: 8, role: "Off Spinner", region: "Paristan", battingStyle: "Left-Hand Bat", bowlingStyle: "Right-Arm Offbreak", batSkill: 60, bowlSkill: 88, inXI: true }),
  window.AbristanHQ.createPlayer({ id: "ABR10", fullName: "Suleman Saba", jerseyName: "SULEMAN", jerseyNumber: 11, role: "Swing Bowler", region: "Paristan", battingStyle: "Left-Hand Bat", bowlingStyle: "Left-Arm Fast-Medium", batSkill: 48, bowlSkill: 91, inXI: true }),
  window.AbristanHQ.createPlayer({ id: "ABR11", fullName: "Hamza Qaf", jerseyName: "HAMZA", jerseyNumber: 99, role: "Fast Bowler", region: "Kohistan", bowlingStyle: "Right-Arm Express Fast", batSkill: 42, bowlSkill: 93, inXI: true }),
  window.AbristanHQ.createPlayer({ id: "ABR12", fullName: "Saif Abriyah", jerseyName: "SAIF", jerseyNumber: 14, role: "Fast Bowler", region: "Samayun", bowlingStyle: "Right-Arm Fast", batSkill: 46, bowlSkill: 86, inXI: false }),
  window.AbristanHQ.createPlayer({ id: "ABR13", fullName: "Nabeel Zahra", jerseyName: "NABEEL", jerseyNumber: 21, role: "Batter", region: "Al Nooriz", batSkill: 84, bowlSkill: 48, inXI: false }),
  window.AbristanHQ.createPlayer({ id: "ABR14", fullName: "Kamran Nidah", jerseyName: "KAMRAN", jerseyNumber: 55, role: "Seam All-Rounder", region: "Kohistan", battingStyle: "Left-Hand Bat", bowlingStyle: "Left-Arm Fast", batSkill: 76, bowlSkill: 84, inXI: false }),
  window.AbristanHQ.createPlayer({ id: "ABR15", fullName: "Arslan Bahr", jerseyName: "ARSLAN", jerseyNumber: 12, role: "Wicketkeeper / Batter", region: "Zanooriz", bowlingStyle: "Wicketkeeper", batSkill: 82, bowlSkill: 20, inXI: false })
];

window.AbristanHQ.ACL_TEAMS = [
  { id: "ACL1", name: "Samayun Sultans", city: "Samayun City", budget: 120, domestic: 6, overseas: 5, rating: 88 },
  { id: "ACL2", name: "Fatah Victorians", city: "Madinat-Ul-Fatah", budget: 120, domestic: 6, overseas: 5, rating: 87 },
  { id: "ACL3", name: "Saba Queens XI", city: "Saba", budget: 120, domestic: 6, overseas: 5, rating: 85 },
  { id: "ACL4", name: "New Samayun Crescents", city: "New Samayun", budget: 120, domestic: 6, overseas: 5, rating: 86 },
  { id: "ACL5", name: "Mohammaddan Spinners", city: "Mohammaddan", budget: 120, domestic: 6, overseas: 5, rating: 84 },
  { id: "ACL6", name: "Shaan City Strikers", city: "Shaan City", budget: 120, domestic: 6, overseas: 5, rating: 89 },
  { id: "ACL7", name: "Koh-E-Qaf Thunder", city: "Koh-E-Qaf", budget: 120, domestic: 6, overseas: 5, rating: 83 },
  { id: "ACL8", name: "Al-Noor Knights", city: "Al Noor City", budget: 120, domestic: 6, overseas: 5, rating: 85 },
  { id: "ACL9", name: "Zariz Jewels", city: "Zariz", budget: 120, domestic: 6, overseas: 5, rating: 82 },
  { id: "ACL10", name: "Arabian Coast Sailors", city: "Arabian City", budget: 120, domestic: 6, overseas: 5, rating: 84 }
];

window.AbristanHQ.buildAIPrompt = function (player, format) {
  const kit = {
    TEST: "classic crisp white Test cricket jersey and trousers with royal blue & gold trim and 'ABRISTAN' crest on the chest",
    ODI: "royal blue and gold international ODI cricket jersey with 'ABRISTAN' printed across the chest and matching blue trousers",
    T20I: "modern navy, royal blue and gold T20I cricket jersey with 'ABRISTAN' printed boldly across the chest"
  }[format] || "royal blue and gold ABRISTAN cricket jersey";
  const r = (player.role || "").toLowerCase();
  const prop = (r.includes("bowler") || r.includes("spinner"))
    ? "holding a match cricket ball"
    : r.includes("keeper")
      ? "wearing wicketkeeping gloves and holding a cricket helmet"
      : "holding a willow cricket bat";
  return `Full-body studio sports portrait of male international cricketer ${player.fullName} representing ABRISTAN, head to toe with zero cropping, ${prop}, wearing ${kit}, jersey number ${player.jerseyNumber} and jersey name '${player.jerseyName}' visible, dark floodlit stadium background, 8K sports photography, vertical 3:4 portrait.`;
};
