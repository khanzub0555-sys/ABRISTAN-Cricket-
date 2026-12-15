// ABRISTAN Cricket HQ — Master Data v2.2
// 24 Nations, 389 Players, 15 Stadiums, 2026 Records, 8 Bowling Sub-Categories + Doesn't Bowl, Batting Types, 3 Sponsor Types (Short Title Only)

const BOWLING_SUBCATS = [
  "Doesn't Bowl",
  "Right Arm Fast",
  "Right Arm Fast Medium",
  "Left Arm Fast",
  "Left Arm Fast Medium",
  "RA Off Spinner",
  "RA Leg Spinner",
  "Left Arm Orthodox",
  "Left Arm Wrist Spinner"
];

const BAT_TYPES = [
  "Radical",
  "Brute",
  "Balanced",
  "Defensive"
];

const PLAYER_ROLES = [
  "BAT",
  "WK",
  "Batting AR",
  "Bowling AR",
  "BOWL"
];

const SPONSOR_TYPES = [
  "Match / Series / Tournament",
  "Streaming Partner",
  "Team Sponsor"
];

const BAT_WEAKNESSES = [
  "Short Ball / Bouncer",
  "Outswing Outside Off",
  "Inswing / LBW",
  "Left Arm Orthodox Turn",
  "Leg Spin Googly",
  "Wide Yorker",
  "Slow Off-Cutter"
];

const BOWL_WEAKNESSES = [
  "Short-Ball Pull",
  "Full Toss / Overpitched",
  "Off-Side Loft",
  "Sweep / Reverse Sweep",
  "Step-Out Straight Drive",
  "Upper Cut / Ramp"
];

const DEFAULT_STADIUMS = [
  { id: "st1", name: "Samayun National Stadium", city: "SAMAYUN", region: "Samayun", capacity: 65000, pitch: "Balanced", level: 3 },
  { id: "st2", name: "New Samayun Arena", city: "NEW SAMAYUN", region: "Samayun", capacity: 48000, pitch: "Batting", level: 2 },
  { id: "st3", name: "Shaan City Cricket Ground", city: "SHAAN CITY", region: "Samayun", capacity: 55000, pitch: "Pace", level: 3 },
  { id: "st4", name: "Abriyah International Oval", city: "ABRIYAH", region: "Samayun", capacity: 38000, pitch: "Spin", level: 2 },
  { id: "st5", name: "Zarah Sports Complex", city: "ZARAH", region: "Samayun", capacity: 32000, pitch: "Balanced", level: 1 },
  { id: "st6", name: "Mohammaddan Stadium", city: "Mohammaddan", region: "Paristan", capacity: 50000, pitch: "Spin", level: 2 },
  { id: "st7", name: "Saba Cricket Park", city: "SABA", region: "Paristan", capacity: 40000, pitch: "Batting", level: 2 },
  { id: "st8", name: "Zayed City Superdome", city: "Zayed city", region: "Paristan", capacity: 60000, pitch: "Balanced", level: 3 },
  { id: "st9", name: "Al Nooriz Royal Ground", city: "Al Nooriz", region: "Al Noor", capacity: 45000, pitch: "Batting", level: 2 },
  { id: "st10", name: "Madinat-Ul-Fatah National Arena", city: "Madinat-Ul-Fatah", region: "Al Noor", capacity: 85000, pitch: "Balanced", level: 4 },
  { id: "st11", name: "Zariz Coastal Stadium", city: "Zariz", region: "Zanooriz", capacity: 42000, pitch: "Pace", level: 2 },
  { id: "st12", name: "Safa City Cricket Oval", city: "Safa City", region: "Zanooriz", capacity: 36000, pitch: "Spin", level: 1 },
  { id: "st13", name: "Koh-E-Alf Highland Ground", city: "Koh-E-Alf", region: "Kohistan", capacity: 35000, pitch: "Pace", level: 2 },
  { id: "st14", name: "Koh-E-Qaf Mountain Arena", city: "Koh-E-Qaf", region: "Kohistan", capacity: 44000, pitch: "Pace", level: 2 },
  { id: "st15", name: "Koh-e-Nidah Valley Stadium", city: "Koh-e-Nidah", region: "Kohistan", capacity: 30000, pitch: "Balanced", level: 1 }
];

const DEFAULT_ACL_TEAMS = [
  { id: "acl1", name: "Samayun Strikers", home: "st1", budget: 25, squad: [] },
  { id: "acl2", name: "Madinat Royals", home: "st10", budget: 25, squad: [] },
  { id: "acl3", name: "Shaan City Kings", home: "st3", budget: 25, squad: [] },
  { id: "acl4", name: "Paristan Panthers", home: "st8", budget: 25, squad: [] },
  { id: "acl5", name: "Kohistan Falcons", home: "st14", budget: 25, squad: [] },
  { id: "acl6", name: "Al Noor Knights", home: "st9", budget: 25, squad: [] },
  { id: "acl7", name: "Zanooriz Sharks", home: "st11", budget: 25, squad: [] },
  { id: "acl8", name: "Saba Stallions", home: "st7", budget: 25, squad: [] },
  { id: "acl9", name: "Abriyah Eagles", home: "st4", budget: 25, squad: [] },
  { id: "acl10", name: "Zariz Titans", home: "st12", budget: 25, squad: [] }
];

// 3 Exact Sponsor Types — Short Title is displayed everywhere (not full name), no sponsor logos needed
const DEFAULT_SPONSORS = [
  { id: "sp1", title: "MUSK", name: "Musk Electricals Group", type: "Team Sponsor", value: 18 },
  { id: "sp2", title: "ABRISTAN AIR", name: "Abristan Airways International", type: "Match / Series / Tournament", value: 20 },
  { id: "sp3", title: "DINAR", name: "Dinar Bank Global", type: "Match / Series / Tournament", value: 15 },
  { id: "sp4", title: "SAMAYUN 5G", name: "Samayun Telecom 5G Network", type: "Streaming Partner", value: 22 },
  { id: "sp5", title: "ASN LIVE", name: "Abristan Sports Network", type: "Streaming Partner", value: 16 },
  { id: "sp6", title: "AL NOOR", name: "Al Noor Petroleum Corp", type: "Match / Series / Tournament", value: 24 }
];

function makeFmtStats(m, runs, wkts, f4, s6, w5, w10, hs, bb) {
  return { m, runs, balls: Math.round(runs * 1.15), wkts, runsConceded: wkts * 26, overs: wkts * 5, fours: f4, sixes: s6, w5, w10, hs, bb: bb || (wkts > 0 ? "3/28" : "0/0") };
}

function defaultBatType(role, bat, idxSeed) {
  if (role === "BOWL") return "Defensive";
  const arr = ["Balanced", "Radical", "Brute", "Defensive"];
  if (bat >= 88) return arr[idxSeed % 3];
  return arr[idxSeed % 4];
}

function createPlayer(id, name, nation, role, batStyle, bowlSub, bat, bowl, num, seedStats, batType) {
  const seedNum = (id.charCodeAt(id.length - 1) + bat);
  const bWeak = BAT_WEAKNESSES[seedNum % BAT_WEAKNESSES.length];
  const bwWeak = BOWL_WEAKNESSES[(id.charCodeAt(id.length - 1) + bowl) % BOWL_WEAKNESSES.length];
  const s = seedStats || {
    Test: makeFmtStats(0, 0, 0, 0, 0, 0, 0, 0, "0/0"),
    ODI: makeFmtStats(0, 0, 0, 0, 0, 0, 0, 0, "0/0"),
    T20: makeFmtStats(0, 0, 0, 0, 0, 0, 0, 0, "0/0"),
    T10: makeFmtStats(0, 0, 0, 0, 0, 0, 0, 0, "0/0")
  };
  return {
    id, name, nation, role, batStyle,
    batType: batType || defaultBatType(role, bat, seedNum),
    bowlSub: bowlSub || "Doesn't Bowl",
    bat, bowl, jerseyNo: num || 10,
    batWeakPoint: bWeak,
    bowlWeakPoint: bwWeak,
    stats: s,
    logs: []
  };
}

function getDefaultAbristanSquad() {
  const list = [
    ["abr1", "Salman Khan", "BAT", "Right-Hand Bat", "Doesn't Bowl", 86, 25, 7, "Balanced"],
    ["abr2", "Imran Khan", "BAT", "Left-Hand Bat", "Doesn't Bowl", 84, 28, 10, "Radical"],
    ["abr3", "Alok Kumar", "BAT", "Right-Hand Bat", "Doesn't Bowl", 83, 22, 18, "Balanced"],
    ["abr4", "Abdul Haq", "WK", "Right-Hand Bat", "Doesn't Bowl", 82, 20, 1, "Brute"],
    ["abr5", "Zubaid Khan", "Batting AR", "Right-Hand Bat", "Right Arm Fast Medium", 85, 81, 5, "Radical"],
    ["abr6", "Nadeem Khan", "Bowling AR", "Left-Hand Bat", "Left Arm Orthodox", 78, 83, 12, "Balanced"],
    ["abr7", "Sahil Khan", "Batting AR", "Right-Hand Bat", "RA Leg Spinner", 80, 79, 33, "Brute"],
    ["abr8", "Isteyak Ahmed", "BOWL", "Right-Hand Bat", "Right Arm Fast", 46, 86, 99, "Defensive"],
    ["abr9", "Javed Ali", "BOWL", "Left-Hand Bat", "Left Arm Fast", 44, 85, 56, "Defensive"],
    ["abr10", "Krishna Kumar", "BOWL", "Right-Hand Bat", "RA Off Spinner", 48, 84, 24, "Defensive"],
    ["abr11", "Junaid Khan", "BOWL", "Left-Hand Bat", "Left Arm Fast Medium", 42, 85, 19, "Defensive"],
    ["abr12", "Waseem Rizvi", "BAT", "Right-Hand Bat", "Doesn't Bowl", 78, 20, 23, "Defensive"],
    ["abr13", "Nitin Kumar", "WK", "Right-Hand Bat", "Doesn't Bowl", 76, 18, 45, "Balanced"],
    ["abr14", "Satendra Kumar", "Bowling AR", "Right-Hand Bat", "Right Arm Fast Medium", 73, 78, 14, "Balanced"],
    ["abr15", "Ruzaid Khan", "BAT", "Left-Hand Bat", "Doesn't Bowl", 77, 24, 77, "Brute"],
    ["abr16", "Mohd Shahid", "BOWL", "Right-Hand Bat", "RA Leg Spinner", 45, 81, 88, "Defensive"],
    ["abr17", "Taufiq khan", "BOWL", "Left-Hand Bat", "Left Arm Wrist Spinner", 43, 80, 21, "Defensive"],
    ["abr18", "Arif Khan", "Bowling AR", "Right-Hand Bat", "Right Arm Fast", 72, 80, 63, "Radical"],
    ["abr19", "Rashid Khan", "BOWL", "Right-Hand Bat", "RA Leg Spinner", 58, 88, 19, "Brute"],
    ["abr20", "Mohd Kaif", "BAT", "Right-Hand Bat", "Doesn't Bowl", 79, 22, 11, "Balanced"],
    ["abr21", "Chand Khan", "BOWL", "Left-Hand Bat", "Left Arm Fast Medium", 44, 79, 90, "Defensive"]
  ];
  return list.map(p => createPlayer(p[0], p[1], "ABR", p[2], p[3], p[4], p[5], p[6], p[7], null, p[8]));
}

const OPPONENT_NATIONS_META = [
  { code: "IND", name: "India", rank: 1, extSponsor: "DREAM11 / JIO", players: [
    ["Rohit Sharma","BAT","Right-Hand Bat","Doesn't Bowl",90,30,[67,4301,2,473,88,0,0,212],[273,11168,9,1045,344,0,0,264],[159,4231,1,383,205,0,0,121],"Brute"],
    ["Yashasvi Jaiswal","BAT","Left-Hand Bat","Doesn't Bowl",88,25,[24,2050,0,235,44,0,0,214],[14,640,0,72,18,0,0,118],[28,890,0,98,42,0,0,100],"Radical"],
    ["Shubman Gill","BAT","Right-Hand Bat","Doesn't Bowl",88,22,[38,2420,0,268,36,0,0,128],[58,2840,0,312,64,0,0,208],[26,740,0,75,26,0,0,126],"Balanced"],
    ["Virat Kohli","BAT","Right-Hand Bat","Doesn't Bowl",92,30,[123,9230,0,1027,30,0,0,254],[302,14181,5,1325,152,0,0,183],[125,4188,4,369,124,0,0,122],"Balanced"],
    ["Suryakumar Yadav","BAT","Right-Hand Bat","Doesn't Bowl",87,20,[1,8,0,1,0,0,0,8],[37,773,0,80,19,0,0,72],[85,2720,2,248,152,0,0,117],"Radical"],
    ["Rishabh Pant","WK","Left-Hand Bat","Doesn't Bowl",87,15,[45,3120,0,340,78,0,0,159],[35,980,0,104,28,0,0,125],[76,1209,0,111,44,0,0,65],"Brute"],
    ["KL Rahul","WK","Right-Hand Bat","Doesn't Bowl",85,15,[60,3450,0,410,28,0,0,199],[86,3120,0,248,68,0,0,112],[72,2265,0,191,99,0,0,110],"Balanced"],
    ["Hardik Pandya","Batting AR","Right-Hand Bat","Right Arm Fast Medium",84,82,[11,532,17,68,12,1,0,108],[95,1940,94,142,78,0,0,92],[118,1910,98,144,102,0,0,71],"Brute"],
    ["Ravindra Jadeja","Bowling AR","Left-Hand Bat","Left Arm Orthodox",82,88,[82,3480,330,345,72,15,3,175],[204,2806,231,208,56,2,0,87],[74,515,54,39,14,0,0,46],"Balanced"],
    ["Axar Patel","Bowling AR","Left-Hand Bat","Left Arm Orthodox",78,84,[16,690,58,64,20,5,1,84],[68,780,74,62,28,0,0,64],[74,560,72,44,24,0,0,65],"Balanced"],
    ["Kuldeep Yadav","BOWL","Left-Hand Bat","Left Arm Wrist Spinner",45,88,[14,210,58,24,2,4,0,40],[114,215,182,18,1,2,0,19],[44,52,74,5,0,2,0,23],"Defensive"],
    ["Jasprit Bumrah","BOWL","Right-Hand Bat","Right Arm Fast",42,95,[48,340,218,45,8,13,0,34],[92,98,154,12,1,2,0,16],[75,12,95,1,0,0,0,7],"Defensive"],
    ["Mohammed Siraj","BOWL","Right-Hand Bat","Right Arm Fast",40,86,[38,140,108,16,4,3,0,16],[48,60,76,6,0,1,0,9],[18,14,16,1,0,0,0,7],"Defensive"],
    ["Arshdeep Singh","BOWL","Left-Hand Bat","Left Arm Fast Medium",38,85,[0,0,0,0,0,0,0,0],[12,24,18,2,0,1,0,9],[66,75,104,6,3,0,0,12],"Defensive"],
    ["Mohammed Shami","BOWL","Right-Hand Bat","Right Arm Fast",42,88,[64,750,229,88,25,6,0,56],[108,225,208,18,9,5,0,25],[25,0,27,0,0,0,0,0],"Defensive"],
    ["Shreyas Iyer","BAT","Right-Hand Bat","Doesn't Bowl",85,20,[14,811,0,94,16,0,0,105],[72,2910,0,264,74,0,0,128],[51,1104,0,90,44,0,0,74],"Brute"]
  ]},
  { code: "AUS", name: "Australia", rank: 2, extSponsor: "NRMA / FOX", players: [
    ["Travis Head","Batting AR","Left-Hand Bat","RA Off Spinner",89,55,[58,3890,14,448,42,0,0,175],[74,2840,24,322,68,0,0,154],[42,1190,1,122,56,0,0,91],"Brute"],
    ["Steve Smith","BAT","Right-Hand Bat","Doesn't Bowl",91,35,[118,10420,19,1135,62,0,0,239],[170,5800,28,510,58,0,0,164],[67,1094,17,90,26,0,0,90],"Balanced"],
    ["Marnus Labuschagne","BAT","Right-Hand Bat","RA Leg Spinner",86,48,[58,4480,13,490,18,0,0,215],[66,1920,2,165,18,0,0,124],[1,2,0,0,0,0,0,2],"Defensive"],
    ["Mitchell Marsh","Batting AR","Right-Hand Bat","Right Arm Fast Medium",85,78,[46,2083,51,245,38,1,0,181],[96,2820,57,264,98,1,0,177],[68,1690,17,145,84,0,0,92],"Brute"],
    ["Glenn Maxwell","Batting AR","Right-Hand Bat","RA Off Spinner",86,74,[7,339,8,45,3,0,0,104],[149,3990,77,372,155,0,0,201],[118,2720,45,232,140,0,0,145],"Radical"],
    ["Alex Carey","WK","Left-Hand Bat","Doesn't Bowl",82,15,[42,1920,0,210,16,0,0,111],[82,2180,0,195,28,0,0,106],[38,233,0,19,5,0,0,37],"Balanced"],
    ["Josh Inglis","WK","Right-Hand Bat","Doesn't Bowl",82,15,[4,240,0,28,4,0,0,102],[32,780,0,82,18,0,0,120],[32,780,0,78,34,0,0,110],"Radical"],
    ["Cameron Green","Batting AR","Right-Hand Bat","Right Arm Fast",83,80,[30,1480,38,162,18,1,0,174],[30,680,22,58,16,1,0,89],[14,290,12,28,14,0,0,62],"Balanced"],
    ["Pat Cummins","BOWL","Right-Hand Bat","Right Arm Fast",58,92,[68,1450,298,168,26,13,2,64],[92,510,146,42,10,1,0,37],[58,158,68,12,6,0,0,28],"Defensive"],
    ["Mitchell Starc","BOWL","Left-Hand Bat","Left Arm Fast",55,91,[98,2280,386,264,52,15,2,99],[128,595,248,54,14,9,0,52],[66,98,80,7,3,0,0,14],"Defensive"],
    ["Josh Hazlewood","BOWL","Right-Hand Bat","Right Arm Fast",38,90,[74,510,284,58,2,12,0,39],[92,132,142,12,1,3,0,23],[54,29,70,2,0,0,0,13],"Defensive"],
    ["Adam Zampa","BOWL","Right-Hand Bat","RA Leg Spinner",38,88,[0,0,0,0,0,0,0,0],[112,355,194,28,6,1,0,36],[98,74,122,4,2,1,0,13],"Defensive"],
    ["Nathan Lyon","BOWL","Right-Hand Bat","RA Off Spinner",45,89,[138,1580,554,185,12,24,5,47],[29,77,29,6,0,0,0,30],[2,4,1,0,0,0,0,4],"Defensive"],
    ["Usman Khawaja","BAT","Left-Hand Bat","Doesn't Bowl",85,18,[82,5980,0,665,28,0,0,232],[40,1554,0,155,14,0,0,104],[9,241,0,28,5,0,0,58],"Defensive"],
    ["Marcus Stoinis","Batting AR","Right-Hand Bat","Right Arm Fast Medium",81,76,[0,0,0,0,0,0,0,0],[72,1510,48,122,48,0,0,146],[74,1245,45,98,64,0,0,78],"Brute"],
    ["Tim David","BAT","Right-Hand Bat","Doesn't Bowl",82,25,[0,0,0,0,0,0,0,0],[4,45,0,4,2,0,0,35],[56,1320,5,94,86,0,0,92],"Brute"]
  ]},
  { code: "ENG", name: "England", rank: 3, extSponsor: "CINCH / SKY", players: [
    ["Ben Duckett","BAT","Left-Hand Bat","Doesn't Bowl",86,18,[34,2420,0,290,26,0,0,182],[24,1040,0,122,22,0,0,165],[18,440,0,52,12,0,0,84],"Radical"],
    ["Zak Crawley","BAT","Right-Hand Bat","Doesn't Bowl",83,15,[54,3080,0,385,22,0,0,267],[8,199,0,24,2,0,0,58],[0,0,0,0,0,0,0,0],"Brute"],
    ["Joe Root","Batting AR","Right-Hand Bat","RA Off Spinner",93,65,[154,13050,71,1395,45,1,0,262],[178,6890,27,545,52,0,0,133],[32,893,6,92,16,0,0,90],"Balanced"],
    ["Harry Brook","BAT","Right-Hand Bat","Doesn't Bowl",89,30,[26,2380,1,264,38,0,0,317],[28,940,0,98,28,0,0,110],[44,820,0,74,36,0,0,81],"Radical"],
    ["Jos Buttler","WK","Right-Hand Bat","Doesn't Bowl",88,15,[57,2907,0,322,42,0,0,152],[188,5180,0,428,176,0,0,162],[134,3580,0,322,156,0,0,101],"Brute"],
    ["Ben Stokes","Batting AR","Left-Hand Bat","Right Arm Fast Medium",86,82,[112,6740,210,618,134,4,0,258],[114,3463,74,274,106,1,0,182],[43,585,26,42,24,0,0,52],"Brute"],
    ["Liam Livingstone","Batting AR","Right-Hand Bat","RA Leg Spinner",82,74,[1,16,0,2,0,0,0,9],[38,940,24,74,48,0,0,124],[58,960,34,62,62,0,0,103],"Radical"],
    ["Phil Salt","WK","Right-Hand Bat","Doesn't Bowl",85,15,[0,0,0,0,0,0,0,0],[32,960,0,112,34,0,0,122],[42,1180,0,118,58,0,0,119],"Brute"],
    ["Sam Curran","Bowling AR","Left-Hand Bat","Left Arm Fast Medium",76,82,[24,815,47,94,16,0,0,78],[35,595,33,48,16,1,0,95],[58,340,54,28,14,1,0,50],"Balanced"],
    ["Chris Woakes","Bowling AR","Right-Hand Bat","Right Arm Fast Medium",72,85,[58,1980,184,232,12,5,1,137],[122,1524,173,132,26,3,0,95],[33,147,31,11,6,0,0,37],"Balanced"],
    ["Jofra Archer","BOWL","Right-Hand Bat","Right Arm Fast",45,89,[13,155,42,20,3,3,0,30],[32,90,54,8,3,0,0,38],[34,42,42,3,1,0,0,18],"Defensive"],
    ["Mark Wood","BOWL","Right-Hand Bat","Right Arm Fast",44,88,[38,760,120,94,24,5,0,52],[68,142,80,14,4,0,0,43],[38,32,54,2,1,0,0,10],"Defensive"],
    ["Adil Rashid","BOWL","Right-Hand Bat","RA Leg Spinner",48,88,[19,540,60,68,2,2,0,61],[148,790,214,74,10,2,0,69],[124,126,132,10,2,0,0,22],"Defensive"],
    ["Gus Atkinson","BOWL","Right-Hand Bat","Right Arm Fast",52,85,[12,340,54,44,6,3,1,118],[14,45,18,5,1,0,0,18],[4,4,6,0,0,0,0,4],"Defensive"],
    ["Ollie Pope","BAT","Right-Hand Bat","Doesn't Bowl",82,18,[56,3180,0,342,20,0,0,205],[0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0],"Balanced"],
    ["Reece Topley","BOWL","Right-Hand Bat","Left Arm Fast Medium",35,82,[0,0,0,0,0,0,0,0],[30,42,48,4,0,1,0,15],[34,16,34,1,0,0,0,8],"Defensive"]
  ]},
  { code: "PAK", name: "Pakistan", rank: 4, extSponsor: "PEPSI / PTV", players: [
    ["Babar Azam","BAT","Right-Hand Bat","Doesn't Bowl",90,20,[60,4250,2,495,24,0,0,196],[128,6120,0,558,64,0,0,158],[128,4223,0,447,73,0,0,122],"Balanced"],
    ["Mohammad Rizwan","WK","Right-Hand Bat","Doesn't Bowl",86,15,[40,2280,0,235,28,0,0,171],[88,2580,0,212,42,0,0,131],[106,3414,0,285,95,0,0,104],"Balanced"],
    ["Fakhar Zaman","BAT","Left-Hand Bat","Doesn't Bowl",85,20,[3,192,0,22,2,0,0,94],[86,3680,1,394,82,0,0,210],[92,1848,0,170,76,0,0,91],"Brute"],
    ["Saim Ayub","Batting AR","Left-Hand Bat","RA Off Spinner",83,52,[8,380,4,48,6,0,0,77],[12,560,6,64,18,0,0,113],[28,540,4,58,24,0,0,98],"Radical"],
    ["Salman Ali Agha","Batting AR","Right-Hand Bat","RA Off Spinner",82,72,[20,1280,18,136,16,0,0,132],[36,1020,18,88,20,0,0,134],[8,110,4,10,3,0,0,38],"Balanced"],
    ["Saud Shakeel","BAT","Left-Hand Bat","Doesn't Bowl",84,25,[20,1640,0,172,10,0,0,208],[20,460,0,42,4,0,0,68],[0,0,0,0,0,0,0,0],"Defensive"],
    ["Shadab Khan","Bowling AR","Right-Hand Bat","RA Leg Spinner",76,82,[6,300,14,34,4,0,0,56],[70,855,85,68,26,0,0,86],[104,679,107,48,36,0,0,52],"Brute"],
    ["Shaheen Afridi","BOWL","Left-Hand Bat","Left Arm Fast",52,90,[32,260,118,28,10,4,1,29],[64,260,126,22,12,3,0,25],[76,220,102,16,14,0,0,23],"Defensive"],
    ["Naseem Shah","BOWL","Right-Hand Bat","Right Arm Fast",45,87,[20,160,62,18,4,1,0,33],[26,110,48,10,3,2,0,51],[28,55,26,5,2,0,0,16],"Defensive"],
    ["Haris Rauf","BOWL","Right-Hand Bat","Right Arm Fast",38,86,[1,12,1,2,0,0,0,12],[48,80,86,8,1,1,0,18],[80,115,112,10,3,0,0,22],"Defensive"],
    ["Abrar Ahmed","BOWL","Right-Hand Bat","RA Leg Spinner",38,85,[10,80,46,10,0,2,1,17],[10,12,18,1,0,0,0,8],[10,8,14,1,0,0,0,5],"Defensive"],
    ["Shan Masood","BAT","Left-Hand Bat","Doesn't Bowl",81,18,[42,2380,2,264,14,0,0,156],[9,163,0,14,1,0,0,50],[19,395,0,34,6,0,0,65],"Defensive"],
    ["Abdullah Shafique","BAT","Right-Hand Bat","Doesn't Bowl",82,18,[24,1540,0,175,16,0,0,201],[24,680,0,66,14,0,0,113],[6,64,0,6,2,0,0,41],"Defensive"],
    ["Iftikhar Ahmed","Batting AR","Right-Hand Bat","RA Off Spinner",79,68,[4,61,1,6,1,0,0,27],[28,614,16,52,22,0,0,109],[66,998,8,72,48,0,0,62],"Brute"],
    ["Mohammad Wasim Jr","BOWL","Right-Hand Bat","Right Arm Fast Medium",52,81,[2,16,2,2,0,0,0,8],[22,110,36,8,4,0,0,17],[30,45,38,4,1,0,0,12],"Defensive"],
    ["Noman Ali","BOWL","Left-Hand Bat","Left Arm Orthodox",48,84,[18,310,82,34,6,8,2,97],[0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0],"Defensive"]
  ]},
  { code: "SA", name: "South Africa", rank: 5, extSponsor: "BETWAY / SS", players: [
    ["Temba Bavuma","BAT","Right-Hand Bat","Doesn't Bowl",85,18,[64,3580,1,395,18,0,0,172],[46,1780,0,168,24,0,0,144],[36,670,0,64,14,0,0,72],"Defensive"],
    ["Aiden Markram","Batting AR","Right-Hand Bat","RA Off Spinner",87,68,[46,2940,4,354,28,0,0,152],[78,2420,24,234,54,0,0,175],[58,1380,14,126,56,0,0,70],"Balanced"],
    ["Heinrich Klaasen","WK","Right-Hand Bat","Doesn't Bowl",90,15,[4,104,0,14,0,0,0,35],[62,2180,0,185,84,0,0,174],[58,1000,0,68,58,0,0,81],"Brute"],
    ["David Miller","BAT","Left-Hand Bat","Doesn't Bowl",86,15,[0,0,0,0,0,0,0,0],[178,4611,0,352,140,0,0,139],[130,2591,0,176,130,0,0,106],"Brute"],
    ["Rassie van der Dussen","BAT","Right-Hand Bat","Doesn't Bowl",84,18,[18,905,0,105,6,0,0,98],[70,2640,1,218,52,0,0,134],[50,1257,0,94,54,0,0,94],"Balanced"],
    ["Tristan Stubbs","BAT","Right-Hand Bat","RA Off Spinner",83,45,[10,640,2,72,14,0,0,122],[14,420,0,42,14,0,0,112],[36,680,0,54,36,0,0,76],"Radical"],
    ["Ryan Rickelton","WK","Left-Hand Bat","Doesn't Bowl",84,15,[12,840,0,96,12,0,0,259],[12,410,0,46,10,0,0,103],[14,320,0,34,14,0,0,76],"Radical"],
    ["Marco Jansen","Bowling AR","Right-Hand Bat","Left Arm Fast",74,87,[18,520,76,68,14,3,0,84],[28,440,42,42,18,1,0,75],[18,160,18,12,10,0,0,54],"Brute"],
    ["Kagiso Rabada","BOWL","Left-Hand Bat","Right Arm Fast",50,93,[70,1020,332,125,22,16,4,47],[106,375,168,36,6,2,0,31],[66,148,72,12,6,0,0,22],"Defensive"],
    ["Anrich Nortje","BOWL","Right-Hand Bat","Right Arm Fast",38,88,[19,110,70,14,0,4,0,18],[22,32,36,3,0,0,0,10],[42,16,53,1,0,0,0,4],"Defensive"],
    ["Keshav Maharaj","BOWL","Right-Hand Bat","Left Arm Orthodox",54,87,[58,1260,198,145,28,11,1,84],[48,265,60,24,6,0,0,40],[38,98,38,8,2,0,0,41],"Defensive"],
    ["Lungi Ngidi","BOWL","Right-Hand Bat","Right Arm Fast",36,84,[20,90,58,10,1,3,0,19],[66,85,104,8,1,1,0,19],[44,32,64,2,1,0,0,13],"Defensive"],
    ["Tabraiz Shamsi","BOWL","Right-Hand Bat","Left Arm Wrist Spinner",35,85,[2,20,6,2,0,0,0,18],[52,24,74,2,0,1,0,11],[70,10,89,1,0,1,0,4],"Defensive"],
    ["Wiaan Mulder","Bowling AR","Right-Hand Bat","Right Arm Fast Medium",78,78,[18,740,34,86,12,0,0,105],[22,310,22,28,6,0,0,64],[12,110,10,10,4,0,0,36],"Balanced"],
    ["Tony de Zorzi","BAT","Left-Hand Bat","Doesn't Bowl",81,15,[12,720,0,82,10,0,0,177],[14,490,0,58,12,0,0,119],[0,0,0,0,0,0,0,0],"Balanced"],
    ["Gerald Coetzee","BOWL","Right-Hand Bat","Right Arm Fast",48,84,[4,75,14,10,2,0,0,20],[16,120,34,12,4,0,0,22],[12,42,14,4,2,0,0,19],"Defensive"]
  ]},
  { code: "NZ", name: "New Zealand", rank: 6, extSponsor: "ANZ / TVNZ+", players: [
    ["Kane Williamson","BAT","Right-Hand Bat","Doesn't Bowl",92,35,[106,9380,30,1042,26,0,0,251],[173,7235,37,658,64,0,0,148],[93,2575,6,245,58,0,0,95],"Balanced"],
    ["Rachin Ravindra","Batting AR","Left-Hand Bat","Left Arm Orthodox",87,74,[16,1180,14,132,18,0,0,240],[34,1260,22,128,32,0,0,123],[28,360,14,34,14,0,0,68],"Balanced"],
    ["Devon Conway","WK","Left-Hand Bat","Doesn't Bowl",86,15,[28,1880,0,218,22,0,0,200],[36,1340,0,142,24,0,0,152],[50,1408,0,142,38,0,0,99],"Balanced"],
    ["Daryl Mitchell","Batting AR","Right-Hand Bat","Right Arm Fast Medium",86,68,[32,2080,4,210,36,0,0,190],[50,1880,14,162,56,0,0,134],[72,1440,8,108,68,0,0,72],"Brute"],
    ["Glenn Phillips","Batting AR","Right-Hand Bat","RA Off Spinner",84,74,[14,680,32,74,22,1,0,87],[42,1020,14,84,42,0,0,106],[84,1960,8,142,96,0,0,108],"Radical"],
    ["Tom Latham","WK","Left-Hand Bat","Doesn't Bowl",84,15,[88,5820,0,645,16,0,0,264],[156,4380,0,382,54,0,0,145],[26,516,0,48,14,0,0,65],"Defensive"],
    ["Mitchell Santner","Bowling AR","Left-Hand Bat","Left Arm Orthodox",76,86,[32,1140,74,118,24,1,1,126],[118,1420,126,112,48,1,0,67],[110,740,122,54,36,0,0,77],"Balanced"],
    ["Matt Henry","BOWL","Right-Hand Bat","Right Arm Fast",48,90,[32,680,122,82,18,4,0,72],[92,285,168,26,8,3,0,48],[22,20,28,2,0,0,0,10],"Defensive"],
    ["Trent Boult","BOWL","Right-Hand Bat","Left Arm Fast",45,89,[78,759,317,98,18,10,1,52],[114,213,211,22,4,6,0,21],[61,58,83,5,1,0,0,16],"Defensive"],
    ["Lockie Ferguson","BOWL","Right-Hand Bat","Right Arm Fast",38,86,[1,1,0,0,0,0,0,1],[66,130,100,12,2,1,0,19],[44,24,64,2,0,0,0,14],"Defensive"],
    ["Will O'Rourke","BOWL","Right-Hand Bat","Right Arm Fast",36,84,[12,45,42,6,0,2,0,12],[12,18,18,2,0,0,0,8],[6,4,8,0,0,0,0,4],"Defensive"],
    ["Michael Bracewell","Bowling AR","Left-Hand Bat","RA Off Spinner",79,78,[8,259,24,28,8,0,0,74],[32,620,34,54,28,0,0,140],[26,280,26,22,16,0,0,61],"Brute"],
    ["Will Young","BAT","Right-Hand Bat","Doesn't Bowl",82,18,[20,1080,0,124,10,0,0,89],[44,1620,0,156,28,0,0,120],[20,344,0,32,12,0,0,56],"Balanced"],
    ["Mark Chapman","BAT","Left-Hand Bat","Doesn't Bowl",81,22,[0,0,0,0,0,0,0,0],[30,820,2,74,28,0,0,102],[82,1640,3,134,74,0,0,104],"Brute"],
    ["Ish Sodhi","BOWL","Right-Hand Bat","RA Leg Spinner",44,83,[21,490,54,54,10,0,0,65],[54,160,64,14,4,1,0,35],[120,170,142,12,6,0,0,19],"Defensive"],
    ["Kyle Jamieson","BOWL","Right-Hand Bat","Right Arm Fast",54,86,[20,440,84,52,12,5,1,51],[14,64,16,6,1,0,0,25],[14,42,12,3,2,0,0,30],"Defensive"]
  ]}
];

const EXTRA_NATIONS = [
  ["SL","Sri Lanka",7,"DIALOG / SONYLIV",["Pathum Nissanka","Kusal Mendis","Charith Asalanka","Kamindu Mendis","Angelo Mathews","Dhananjaya de Silva","Wanindu Hasaranga","Maheesh Theekshana","Matheesha Pathirana","Asitha Fernando","Dunith Wellalage","Sadeera Samarawickrama","Kusal Perera","Dushmantha Chameera","Prabath Jayasuriya","Avishka Fernando"]],
  ["WI","West Indies",8,"CG / FLOW",["Shai Hope","Nicholas Pooran","Brandon King","Rovman Powell","Shimron Hetmyer","Sherfane Rutherford","Roston Chase","Jason Holder","Romario Shepherd","Akeal Hosein","Gudakesh Motie","Alzarri Joseph","Shamar Joseph","Jayden Seales","Kraigg Brathwaite","Evin Lewis"]],
  ["AFG","Afghanistan",9,"ETISALAT / RTA",["Rahmanullah Gurbaz","Ibrahim Zadran","Hashmatullah Shahidi","Rahmat Shah","Azmatullah Omarzai","Mohammad Nabi","Gulbadin Naib","Rashid Khan","Noor Ahmad","Mujeeb Ur Rahman","Fazalhaq Farooqi","Naveen-ul-Haq","AM Ghazanfar","Ikram Alikhil","Sediqullah Atal","Fareed Ahmad"]],
  ["BAN","Bangladesh",10,"ROBI / TSPORTS",["Najmul Hossain Shanto","Litton Das","Towhid Hridoy","Mushfiqur Rahim","Mahmudullah","Mehidy Hasan Miraz","Shakib Al Hasan","Taskin Ahmed","Mustafizur Rahman","Nahid Rana","Rishad Hossain","Tanzid Hasan","Soumya Sarkar","Tanzim Hasan Sakib","Taijul Islam","Jaker Ali"]],
  ["IRE","Ireland",11,"CERTAS / TNT",["Paul Stirling","Andy Balbirnie","Harry Tector","Lorcan Tucker","Curtis Campher","George Dockrell","Mark Adair","Josh Little","Barry McCarthy","Craig Young","Gareth Delany","Ross Adair","Ben White","Graham Hume","Stephen Doheny","Matthew Humphreys"]],
  ["ZIM","Zimbabwe",12,"ECONET / ZBC",["Sikandar Raza","Craig Ervine","Sean Williams","Blessing Muzarabani","Richard Ngarava","Ryan Burl","Brian Bennett","Wessly Madhevere","Clive Madande","Wellington Masakadza","Joylord Gumbie","Tadiwanashe Marumani","Dion Myers","Trevor Gwandu","Faraz Akram","Brandon Mavuta"]],
  ["SCO","Scotland",13,"CALEDONIA / BBC",["Richie Berrington","George Munsey","Brandon McMullen","Michael Jones","Matthew Cross","Michael Leask","Mark Watt","Chris Sole","Safyaan Sharif","Brad Wheal","Brad Currie","Charlie Tear","Chris Greaves","Jack Jarvis","Oli Hairs","Hamza Tahir"]],
  ["NED","Netherlands",14,"KNCB / NOS",["Scott Edwards","Max O'Dowd","Vikramjit Singh","Sybrand Engelbrecht","Bas de Leede","Logan van Beek","Aryan Dutt","Paul van Meekeren","Vivian Kingma","Roelof van der Merwe","Michael Levitt","Teja Nidamanuru","Kyle Klein","Tim Pringle","Wesley Barresi","Noah Croes"]],
  ["NAM","Namibia",15,"FNB / NBC",["Gerhard Erasmus","JJ Smit","Jan Frylinck","Ruben Trumpelmann","Bernard Scholtz","Zane Green","Michael van Lingen","Nikolaas Davin","Jan Nicol Loftie-Eaton","Malan Kruger","Tangeni Lungameni","Ben Shikongo","Jack Brassell","JP Kotze","Dylan Leicher","Shaun Fouche"]],
  ["USA","United States",16,"WILLOW / COGNIZANT",["Monank Patel","Aaron Jones","Andries Gous","Steven Taylor","Nitish Kumar","Corey Anderson","Harmeet Singh","Saurabh Netravalkar","Ali Khan","Nosthush Kenjige","Jasdeep Singh","Milind Kumar","Shayan Jahangir","Shadley van Schalkwyk","Nisarg Patel","Juanoy Drysdale"]],
  ["UAE","UAE",17,"EMIRATES / STARZ",["Muhammad Waseem","Vriitya Aravind","Alishan Sharafu","Basil Hameed","Aayan Afzal Khan","Ali Naseer","Junaid Siddique","Muhammad Jawadullah","Zahoor Khan","Asif Khan","Vishnu Sukumaran","Rahul Chopra","Omid Rahman","Sanchit Sharma","Aryansh Sharma","Tanish Suri"]],
  ["NEP","Nepal",18,"NCELL / KANTIPUR",["Rohit Paudel","Aasif Sheikh","Kushal Bhurtel","Dipendra Singh Airee","Kushal Malla","Sompal Kami","Karan KC","Sandeep Lamichhane","Gulsan Jha","Lalit Rajbanshi","Abinash Bohara","Anil Sah","Bhim Sharki","Sundeep Jora","Pratis GC","Aarif Sheikh"]],
  ["OMA","Oman",19,"OMANTEL / OSN",["Aqib Ilyas","Zeeshan Maqsood","Jatinder Singh","Kashyap Prajapati","Ayaan Khan","Mohammad Nadeem","Naseem Khushi","Mehran Khan","Bilal Khan","Kaleemullah","Fayyaz Butt","Shakeel Ahmed","Pratik Athavale","Shoaib Khan","Rafiullah","Khalid Kail"]],
  ["CAN","Canada",20,"ROGERS / CBC",["Saad Bin Zafar","Aaron Johnson","Navneet Dhaliwal","Nicholas Kirton","Shreyas Movva","Harsh Thaker","Dillon Heyliger","Kaleem Sana","Jeremy Gordon","Junaid Siddiqui","Pargat Singh","Ravinderpal Singh","Rayyan Pathan","Dilpreet Bajwa","Nikhil Dutta","Rishiv Joshi"]],
  ["PNG","Papua New Guinea",21,"DIGICEL / TVWAN",["Assad Vala","Tony Ura","Lega Siaka","Sese Bau","Charles Amini","Kiplin Doriga","Chad Soper","Norman Vanua","Alei Nao","Kabua Morea","Semo Kamea","Hiri Hiri","Jack Gardner","John Kariko","Hila Vare","Nosaina Pokana"]],
  ["HK","Hong Kong",22,"CATHAY / RTHK",["Nizakat Khan","Babar Hayat","Anshuman Rath","Yasim Murtaza","Aizaz Khan","Zeeshan Ali","Ehsan Khan","Ayush Shukla","Nasrulla Rana","Martin Coetzee","Haroon Arshad","Ateeq Iqbal","Dhananjay Rao","Shahid Wasif","Adit Gorawara","Mohammad Ghazanfar"]],
  ["UGA","Uganda",23,"MTN / UBC",["Brian Masaba","Riazat Ali Shah","Simon Ssesazi","Roger Mukasa","Alpesh Ramjani","Dinesh Nakrani","Kenneth Waiswa","Frank Nsubuga","Henry Ssenyondo","Cosmas Kyewuta","Juma Miyagi","Bilal Hassun","Robinson Obuya","Ronak Patel","Fred Achelam","Innocent Mwebaze"]]
];

function buildAllNationsAndPlayers() {
  const nations = [{ code: "ABR", name: "Abristan", rank: 8, extSponsor: "ABRISTAN AIR" }];
  const players = [...getDefaultAbristanSquad()];

  OPPONENT_NATIONS_META.forEach(n => {
    nations.push({ code: n.code, name: n.name, rank: n.rank, extSponsor: n.extSponsor });
    n.players.forEach((p, idx) => {
      const [name, role, batStyle, bowlSub, bat, bowl, tSt, oSt, t20St, batType] = p;
      const seed = {
        Test: makeFmtStats(tSt[0], tSt[1], tSt[2], tSt[3], tSt[4], tSt[5], tSt[6], tSt[7]),
        ODI: makeFmtStats(oSt[0], oSt[1], oSt[2], oSt[3], oSt[4], oSt[5], oSt[6], oSt[7]),
        T20: makeFmtStats(t20St[0], t20St[1], t20St[2], t20St[3], t20St[4], t20St[5], t20St[6], t20St[7]),
        T10: makeFmtStats(0, 0, 0, 0, 0, 0, 0, 0)
      };
      players.push(createPlayer(`${n.code.toLowerCase()}${idx+1}`, name, n.code, role, batStyle, bowlSub, bat, bowl, (idx + 1) * 3 % 99 + 1, seed, batType));
    });
  });

  const activeBowlSubcats = BOWLING_SUBCATS.filter(x => x !== "Doesn't Bowl");
  EXTRA_NATIONS.forEach(en => {
    const [code, name, rank, extSponsor, names] = en;
    nations.push({ code, name, rank, extSponsor });
    const tier = rank <= 10 ? 82 : (rank <= 15 ? 74 : 68);
    names.forEach((pName, idx) => {
      const role = idx < 5 ? "BAT" : (idx === 5 ? "WK" : (idx < 8 ? "Batting AR" : (idx < 10 ? "Bowling AR" : "BOWL")));
      const batStyle = idx % 3 === 0 ? "Left-Hand Bat" : "Right-Hand Bat";
      const bowlSub = (role === "BAT" || role === "WK") ? "Doesn't Bowl" : activeBowlSubcats[(idx + rank) % activeBowlSubcats.length];
      const bat = role === "BOWL" ? 42 + (idx % 12) : tier + (5 - (idx % 6));
      const bowl = role === "BAT" || role === "WK" ? 20 + (idx % 10) : tier + (4 - (idx % 5));
      const baseM = rank <= 10 ? 45 : 22;
      const rOdi = role === "BOWL" ? 180 + idx * 15 : baseM * 32 + idx * 80;
      const wOdi = role === "BAT" || role === "WK" ? 0 : baseM + idx * 3;
      const seed = {
        Test: rank <= 12 ? makeFmtStats(Math.floor(baseM*0.6), Math.floor(rOdi*0.8), Math.floor(wOdi*0.9), Math.floor(rOdi*0.09), Math.floor(rOdi*0.008), Math.floor(wOdi/25), Math.floor(wOdi/80), role==="BOWL"?34:142) : makeFmtStats(0,0,0,0,0,0,0,0),
        ODI: makeFmtStats(baseM, rOdi, wOdi, Math.floor(rOdi*0.095), Math.floor(rOdi*0.02), Math.floor(wOdi/35), 0, role==="BOWL"?28:118),
        T20: makeFmtStats(Math.floor(baseM*1.1), Math.floor(rOdi*0.55), Math.floor(wOdi*0.85), Math.floor(rOdi*0.05), Math.floor(rOdi*0.025), Math.floor(wOdi/60), 0, role==="BOWL"?22:88),
        T10: makeFmtStats(0, 0, 0, 0, 0, 0, 0, 0)
      };
      players.push(createPlayer(`${code.toLowerCase()}${idx+1}`, pName, code, role, batStyle, bowlSub, bat, bowl, idx + 1, seed));
    });
  });

  return { nations, players };
}
