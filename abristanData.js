// File: js/data/abristanData.js
// Official Abristan Cricket Board (ACB) Directory & 25-Nation / 24-Team World Cup Setup

window.AbristanHQ = window.AbristanHQ || {};

window.AbristanHQ.ABRISTAN_REGIONS = [
  { name: "Samayun",   subtitle: "Heartland & Premier Cricket Hub" },
  { name: "Paristan",  subtitle: "Scenic Valleys & Traditional Spin/Swing Venues" },
  { name: "Kohistan",  subtitle: "High-Altitude Fast Bowling Fortresses" },
  { name: "Al Nooriz", subtitle: "Day-Night Spectacles & Batting Paradises" },
  { name: "Zanooriz",  subtitle: "Coastal Breeze & Spin/Reverse-Swing Hubs" }
];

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

// Total 25 Registered Countries -> 24 play in the World Cup
window.AbristanHQ.WORLD_COUNTRIES = [
  { rank: 1,  code: "ABR", name: "ABRISTAN", isHost: true, tier: "Full", rating: 96 },
  { rank: 2,  code: "IND", name: "India", tier: "Full", rating: 95 },
  { rank: 3,  code: "AUS", name: "Australia", tier: "Full", rating: 94 },
  { rank: 4,  code: "ENG", name: "England", tier: "Full", rating: 92 },
  { rank: 5,  code: "PAK", name: "Pakistan", tier: "Full", rating: 90 },
  { rank: 6,  code: "RSA", name: "South Africa", tier: "Full", rating: 91 },
  { rank: 7,  code: "NZL", name: "New Zealand", tier: "Full", rating: 90 },
  { rank: 8,  code: "SRL", name: "Sri Lanka", tier: "Full", rating: 86 },
  { rank: 9,  code: "WIN", name: "West Indies", tier: "Full", rating: 85 },
  { rank: 10, code: "BAN", name: "Bangladesh", tier: "Full", rating: 84 },
  { rank: 11, code: "AFG", name: "Afghanistan", tier: "Full", rating: 86 },
  { rank: 12, code: "IRE", name: "Ireland", tier: "Full", rating: 80 },
  { rank: 13, code: "ZIM", name: "Zimbabwe", tier: "Full", rating: 79 },
  { rank: 14, code: "NED", name: "Netherlands", tier: "Associate", rating: 78 },
  { rank: 15, code: "SCO", name: "Scotland", tier: "Associate", rating: 77 },
  { rank: 16, code: "NAM", name: "Namibia", tier: "Associate", rating: 75 },
  { rank: 17, code: "UAE", name: "United Arab Emirates", tier: "Associate", rating: 74 },
  { rank: 18, code: "NEP", name: "Nepal", tier: "Associate", rating: 76 },
  { rank: 19, code: "USA", name: "United States", tier: "Associate", rating: 75 },
  { rank: 20, code: "OMA", name: "Oman", tier: "Associate", rating: 72 },
  { rank: 21, code: "CAN", name: "Canada", tier: "Associate", rating: 71 },
  { rank: 22, code: "PNG", name: "Papua New Guinea", tier: "Associate", rating: 70 },
  { rank: 23, code: "UGA", name: "Uganda", tier: "Associate", rating: 69 },
  { rank: 24, code: "KEN", name: "Kenya", tier: "Associate", rating: 68 },
  { rank: 25, code: "HKG", name: "Hong Kong", tier: "Associate", rating: 67 }
];

window.AbristanHQ.generateWorldCupGroups = function (excludedCode) {
  const safeExclude = excludedCode === "ABR" ? "HKG" : (excludedCode || "HKG");
  const teams24 = window.AbristanHQ.WORLD_COUNTRIES
    .filter((c) => c.code !== safeExclude)
    .slice(0, 24);

  const shuffle = (arr) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const host = teams24.find((c) => c.code === "ABR");
  const pot1 = [host, ...shuffle(teams24.slice(1, 6))];
  const pot2 = shuffle(teams24.slice(6, 12));
  const pot3 = shuffle(teams24.slice(12, 18));
  const pot4 = shuffle(teams24.slice(18, 24));

  const groupNames = ["Group A", "Group B", "Group C", "Group D", "Group E", "Group F"];
  return groupNames.map((name, idx) => ({
    name,
    teams: [pot1[idx], pot2[idx], pot3[idx], pot4[idx]]
  }));
};
