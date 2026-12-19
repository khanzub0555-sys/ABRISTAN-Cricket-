// File: storage.js
// 100% Offline localStorage Persistence with migrateState() (Skills, Shot Maps & Pitch Maps)

window.GameStorage = (() => {
  const SAVE_KEY = 'ABRISTAN_CRICKET_2D_PRO_V4';
  const OLD_KEY = 'ABRISTAN_CRICKET_2D_PRO_V3';

  function createFreshState() {
    const players = window.GameData.generateAllPlayers();
    const nations = JSON.parse(JSON.stringify(window.GameData.NATIONS));
    const aclTeams = JSON.parse(JSON.stringify(window.GameData.ACL_FRANCHISES)).map(t => ({
      ...t, squad: [], retained: [], rtmLeft: 2, titles: 0
    }));

    const makeRankings = (offset) => nations.map((n, i) => ({
      id: n.id,
      rating: Math.max(40, n.tier + 25 - Math.floor(i * 1.1) + ((i + offset) % 4)),
      points: 1000 + (20 - i) * 60,
      matches: 15
    })).sort((a, b) => b.rating - a.rating);

    return {
      version: 4,
      season: 2026,
      week: 1,
      userNation: 'ABR',
      userAclTeam: 'ACL_ROY',
      budget: 120,
      morale: 82,
      boardTrust: 78,
      fanSupport: 84,
      activeSponsor: { name: 'Abristan Telecom', bonus: 15, target: 'Win 3 matches this season', winsNeeded: 3, winsDone: 0 },
      nations,
      players,
      aclTeams,
      rankings: {
        T20I: makeRankings(1),
        ODI: makeRankings(2),
        TEST: makeRankings(3)
      },
      wtcTable: nations.slice(0, 9).map(n => ({ id: n.id, p: 0, w: 0, l: 0, d: 0, pts: 0, pct: 0 })),
      records: {
        highestScore: { val: 0, player: '-', vs: '-', format: '-' },
        bestBowling: { wkts: 0, runs: 999, player: '-', vs: '-', format: '-' },
        highestTeam: { val: 0, team: '-', vs: '-', format: '-' },
        fastestFifty: { balls: 99, player: '-', format: '-' },
        fastestHundred: { balls: 199, player: '-', format: '-' },
        worldCupChampions: [],
        aclChampions: [],
        ctChampions: [],
        hallOfFame: []
      },
      activeTournament: null,
      activeSeries: null,
      acl: {
        season: 2026,
        phase: 'SETUP',
        fixtures: [],
        table: [],
        playoffs: null,
        auction: null
      },
      mail: [
        {
          id: 'M_WELCOME',
          date: 'Season 2026 • Wk 1',
          type: 'BOARD',
          title: 'Welcome to ABRISTAN Cricket HQ (2D Pro — Skills & Maps)',
          body: 'Board Chairman: "Har player ke paas ab RHB/LHB 12-Shot Skills aur Bowler Variations (Off-Spin, Leg-Spin, Fast, Medium) unlocked hain! Squad mein skills customize karein aur 2D Pitch par har shot aur delivery live khelein."',
          read: false,
          actioned: false
        },
        {
          id: 'M_SPONSOR_1',
          date: 'Season 2026 • Wk 1',
          type: 'SPONSOR',
          title: 'Jersey Sponsor Offer: Star Airways (₹25 Cr)',
          body: 'Star Airways aapki national & franchise kit sponsor karna chahta hai. Deal accept karne par ₹10 Cr signing bonus aur 5 jeet par ₹15 Cr extra milenge.',
          read: false,
          actioned: false,
          meta: { name: 'Star Airways', upfront: 10, bonus: 15, winsNeeded: 5 }
        }
      ]
    };
  }

  function migrateState(saved) {
    const fresh = createFreshState();
    if (!saved || typeof saved !== 'object') return fresh;
    const merged = { ...fresh, ...saved };
    merged.version = 4;
    merged.rankings = { ...fresh.rankings, ...(saved.rankings || {}) };
    merged.records = { ...fresh.records, ...(saved.records || {}) };
    merged.acl = { ...fresh.acl, ...(saved.acl || {}) };
    if (!Array.isArray(merged.players) || merged.players.length < 50) merged.players = fresh.players;
    if (!Array.isArray(merged.nations) || merged.nations.length < 10) merged.nations = fresh.nations;
    if (!Array.isArray(merged.aclTeams) || merged.aclTeams.length < 10) merged.aclTeams = fresh.aclTeams;
    if (!Array.isArray(merged.mail)) merged.mail = fresh.mail;
    if (!Array.isArray(merged.wtcTable)) merged.wtcTable = fresh.wtcTable;

    merged.players.forEach(p => {
      if (!p.career) p.career = window.GameData.createEmptyCareer();
      if (!Array.isArray(p.career.shotMap)) p.career.shotMap = [];
      if (!Array.isArray(p.career.pitchMap)) p.career.pitchMap = [];
      if (typeof p.form !== 'number') p.form = 75;
      if (typeof p.stamina !== 'number') p.stamina = 90;
      if (typeof p.injuredMatches !== 'number') p.injuredMatches = 0;
      window.GameData.assignDefaultSkills(p);
    });
    return merged;
  }

  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(OLD_KEY);
      if (!raw) return createFreshState();
      return migrateState(JSON.parse(raw));
    } catch (e) {
      return createFreshState();
    }
  }

  function save(state) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Storage save failed:', e);
    }
  }

  function reset() {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(OLD_KEY);
    const fresh = createFreshState();
    save(fresh);
    return fresh;
  }

  function exportJSON(state) {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `abristan_cricket_save_s${state.season}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return { load, save, reset, migrateState, exportJSON };
})();
