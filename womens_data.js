// File: womens_data.js (v1.01.23 — Women's International Cricket Universe: ABRISTAN Women Starts Empty [0 Players, 0 Ratings], 24 Real Opponent Women's Squads)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  const HQ = window.AbristanHQ;

  const WOMENS_RATINGS = {
    ABR: { TEST: 0,   ODI: 0,   T20I: 0   },
    AUS: { TEST: 128, ODI: 162, T20I: 294 },
    ENG: { TEST: 118, ODI: 128, T20I: 278 },
    IND: { TEST: 116, ODI: 124, T20I: 268 },
    RSA: { TEST: 108, ODI: 115, T20I: 256 },
    NZL: { TEST: 104, ODI: 112, T20I: 264 },
    WIN: { TEST: 92,  ODI: 104, T20I: 254 },
    SRL: { TEST: 86,  ODI: 98,  T20I: 248 },
    PAK: { TEST: 82,  ODI: 94,  T20I: 238 },
    BAN: { TEST: 76,  ODI: 88,  T20I: 226 },
    IRE: { TEST: 64,  ODI: 76,  T20I: 214 },
    ZIM: { TEST: 56,  ODI: 68,  T20I: 204 },
    SCO: { TEST: 54,  ODI: 66,  T20I: 208 },
    NED: { TEST: 50,  ODI: 62,  T20I: 198 },
    UAE: { TEST: 46,  ODI: 58,  T20I: 196 },
    NEP: { TEST: 44,  ODI: 56,  T20I: 194 },
    NAM: { TEST: 44,  ODI: 55,  T20I: 192 },
    PNG: { TEST: 42,  ODI: 54,  T20I: 190 },
    USA: { TEST: 40,  ODI: 52,  T20I: 186 },
    UGA: { TEST: 38,  ODI: 48,  T20I: 182 },
    KEN: { TEST: 36,  ODI: 46,  T20I: 178 },
    HKG: { TEST: 34,  ODI: 45,  T20I: 176 },
    CAN: { TEST: 32,  ODI: 42,  T20I: 172 },
    OMA: { TEST: 30,  ODI: 40,  T20I: 168 },
    AFG: { TEST: 28,  ODI: 38,  T20I: 164 }
  };

  // Real international Women's star squads for top nations + realistic regional rosters for associates
  const WOMENS_ROSTER_NAMES = {
    IND: ["Smriti Mandhana", "Shafali Verma", "Jemimah Rodrigues", "Harmanpreet Kaur", "Richa Ghosh", "Yastika Bhatia", "Deepti Sharma", "Pooja Vastrakar", "Shreyanka Patil", "Radha Yadav", "Renuka Singh", "Arundhati Reddy", "Sneh Rana", "Titas Sadhu", "Amanjot Kaur"],
    AUS: ["Alyssa Healy", "Beth Mooney", "Phoebe Litchfield", "Ellyse Perry", "Tahlia McGrath", "Ashleigh Gardner", "Annabel Sutherland", "Grace Harris", "Georgia Wareham", "Alana King", "Megan Schutt", "Kim Garth", "Darcie Brown", "Jess Jonassen", "Sophie Molineux"],
    ENG: ["Maia Bouchier", "Danni Wyatt-Hodge", "Nat Sciver-Brunt", "Heather Knight", "Sophia Dunkley", "Amy Jones", "Alice Capsey", "Charlie Dean", "Sophie Ecclestone", "Sarah Glenn", "Lauren Bell", "Kate Cross", "Lauren Filer", "Freya Kemp", "Danielle Gibson"],
    RSA: ["Laura Wolvaardt", "Tazmin Brits", "Anneke Bosch", "Sune Luus", "Marizanne Kapp", "Chloe Tryon", "Nadine de Klerk", "Sinalo Jafta", "Annerie Dercksen", "Nonkululeko Mlaba", "Ayabonga Khaka", "Masabata Klaas", "Tumi Sekhukhune", "Ayanda Hlubi", "Mieke de Ridder"],
    NZL: ["Suzie Bates", "Georgia Plimmer", "Amelia Kerr", "Sophie Devine", "Brooke Halliday", "Maddy Green", "Isabella Gaze", "Hannah Rowe", "Lea Tahuhu", "Jess Kerr", "Eden Carson", "Fran Jonas", "Rosemary Mair", "Molly Penfold", "Izzy Sharp"],
    WIN: ["Hayley Matthews", "Qiana Joseph", "Stafanie Taylor", "Shemaine Campbelle", "Deandra Dottin", "Chinelle Henry", "Chedean Nation", "Aaliyah Alleyne", "Afy Fletcher", "Karishma Ramharack", "Shamilia Connell", "Zaida James", "Ashmini Munisar", "Mandy Mangru", "Cherry-Ann Fraser"],
    SRL: ["Chamari Athapaththu", "Vishmi Gunaratne", "Harshitha Samarawickrama", "Kavisha Dilhari", "Nilakshika Silva", "Anushka Sanjeewani", "Hasini Perera", "Sugandika Kumari", "Inoshi Priyadharshani", "Udeshika Prabodhani", "Achini Kulasuriya", "Sachini Nisansala", "Inoka Ranaweera", "Ama Kanchana", "Shashini Gimhani"],
    PAK: ["Muneeba Ali", "Gull Feroza", "Sidra Amin", "Nida Dar", "Omaima Sohail", "Aliya Riaz", "Fatima Sana", "Tuba Hassan", "Sadia Iqbal", "Nashra Sandhu", "Diana Baig", "Syeda Aroob Shah", "Iram Javed", "Najiha Alvi", "Tasmia Rubab"],
    BAN: ["Murshida Khatun", "Dilara Akter", "Nigar Sultana", "Sobhana Mostary", "Taj Nehar", "Shorna Akter", "Ritu Moni", "Fahima Khatun", "Rabeya Khan", "Nahida Akter", "Marufa Akter", "Jahanara Alam", "Sultana Khatun", "Fargana Hoque", "Disha Biswas"],
    IRE: ["Amy Hunter", "Gaby Lewis", "Orla Prendergast", "Laura Delany", "Leah Paul", "Rebecca Stokell", "Una Raymond-Hoey", "Arlene Kelly", "Ava Canning", "Jane Maguire", "Cara Murray", "Freya Sargent", "Alana Dalzell", "Aimee Maguire", "Christina Coulter Reilly"],
    ZIM: ["Kelis Ndhlovu", "Sharne Mayers", "Modester Mupachikwa", "Mary-Anne Musonda", "Josephine Nkomo", "Chipo Mugeri-Tiripano", "Precious Marange", "Loreen Tshuma", "Audrey Mazvishaya", "Nomvelo Sibanda", "Francisca Chipare", "Lindokuhle Mabhero", "Pellagia Mujaji", "Ashley Ndiraya", "Lorraine Phiri"],
    SCO: ["Saskia Horley", "Sarah Bryce", "Kathryn Bryce", "Ailsa Lister", "Priyanaz Chatterji", "Lorna Jack", "Megan McColl", "Katherine Fraser", "Rachel Slater", "Abtaha Maqsood", "Hannah Rainey", "Chloe Abel", "Nayma Sheikh", "Darcey Carter", "Olivia Bell"],
    NED: ["Sterre Kalis", "Babette de Leede", "Phebe Molkenboer", "Robine Rijke", "Iris Zwilling", "Heather Siegers", "Eva Lynch", "Frederique Overdijk", "Caroline de Lange", "Hannah Landheer", "Silver Siegers", "Carlijn van Koolwijk", "Merel Dekeling", "Myrthe van den Raad", "Sanya Khurana"],
    UAE: ["Esha Oza", "Theertha Satish", "Kavisha Egodage", "Khushi Sharma", "Heena Hotchandani", "Samaira Dharnidharka", "Vaishnave Mahesh", "Lavanya Keny", "Suraksha Kotte", "Indhuja Nandakumar", "Rinitha Rajith", "Rishitha Rajith", "Siya Gokhale", "Mehak Thakur", "Al Maseera Jahangir"],
    NEP: ["Indu Barma", "Sita Rana Magar", "Rubina Chhetry", "Kabita Kunwar", "Puja Mahato", "Samjhana Khadka", "Bindu Rawal", "Kajal Shrestha", "Apsari Begam", "Kabita Joshi", "Sabnam Rai", "Asmina Karmacharya", "Sangita Rai", "Dolly Bhatta", "Roma Thapa"],
    NAM: ["Yasmeen Khan", "Sune Wittmann", "Adri van der Merwe", "Kayleen Green", "Merczerly Gorases", "Edelle van Zyl", "Jurriene Diergaardt", "Wilka Mwatile", "Victoria Hamunyela", "Irene van Zyl", "Sylvia Shihepo", "Mekelaye Mwatile", "Bianca Manuel", "Naomi Benjamin", "Saima Tuhadeleni"],
    PNG: ["Brenda Tau", "Tanya Ruma", "Sibona Jimmy", "Pauke Siaka", "Naoani Vare", "Konio Oala", "Henao Thomas", "Isabel Toua", "Vicky Araa", "Geua Tom", "Kaia Arua", "Ravina Oa", "Lakshmi Rajadurai", "Dika Lohia", "Mairi Tom"],
    USA: ["Sindhu Sriharsha", "Disha Dhingra", "Gargi Bhogle", "Anika Kolan", "Ritu Singh", "Isani Vaghela", "Aditi Chudasama", "Geetika Kodali", "Suhani Thadani", "Tara Norris", "Jivana Aras", "Jessica Willathgamuwa", "Pooja Ganesh", "Snigdha Paul", "Chetna Pagydyala"],
    UGA: ["Janet Mbabazi", "Kevin Awino", "Immaculate Nakisuuyi", "Rita Musamali", "Stephani Nampiina", "Prosscovia Alako", "Evelyn Anyipo", "Consylate Aweko", "Sarah Akiteng", "Patricia Malemikia", "Phiona Kulume", "Esther Iloku", "Lorna Anyait", "Malisa Ariokot", "Sarah Walaza"],
    KEN: ["Queentor Abel", "Sharon Juma", "Veronica Abuga", "Esther Wachira", "Daisy Njoroge", "Mary Mwangi", "Venasa Ooko", "Melvin Khagoitsa", "Lavendah Idambo", "Flavia Odhiambo", "Mercyline Ochieng", "Charity Muthoni", "Judith Ajiambo", "Kelvia Ogola", "Monicah Ndhambi"],
    HKG: ["Kary Chan", "Natasha Miles", "Mariko Hill", "Yasmin Daswani", "Shanzeen Shahzad", "Ruchitha Venkatesh", "Maryam Bibi", "Betty Chan", "Iqra Sahar", "Alison Siu", "Hiu Ying Cheung", "Pull To", "Lemon Cheung", "Joyleen Kaur", "Emma Lai"],
    CAN: ["Divya Saxena", "Amarpal Kaur", "Achini Perera", "Saniyah Zia", "Habeeba Bader", "Kainat Qazi", "Mannat Hundal", "Rhea Misra", "Vijayani Vithanage", "Krima Kapadia", "Tiffany Thorpe", "Indomatie Goordial-John", "Vandana Mahajan", "Monali Patel", "Rabbjyot Rajput"],
    OMA: ["Priyanka Mendonca", "Fiza Javed", "Sakshi Shetty", "Vaishali Jesrani", "Nayan Anil", "Sushama Shetty", "Amanda Dcosta", "Sameera Khan", "Akshadha Gunasekar", "Bhakti Shetty", "Sani Zehra", "Afida Aftab", "Alifiya Sayed", "Trupti Pawde", "Nitya Joshi"],
    AFG: ["Nahida Sapan", "Firooza Amiri", "Sabika Noor", "Zainab Rahimi", "Mariam Wardak", "Parwana Ahmadi", "Sadia Safi", "Hasina Stanikzai", "Freshta Karimi", "Nargis Popal", "Mursal Zadran", "Laila Ahmadi", "Sana Noori", "Shabnam Mohammadi", "Farida Hashimi"]
  };

  function emptyTeamRec() {
    return {
      isBaseline: false,
      highestTotal: "0/0", highestTotalVal: 0, highestTotalOpp: "-",
      lowestTotal: "-", lowestTotalVal: 9999, lowestTotalOpp: "-",
      highestChase: "-", highestChaseVal: 0, highestChaseOpp: "-",
      lowestDefend: "-", lowestDefendVal: 9999, lowestDefendOpp: "-",
      highPowerplay: 0, highMiddle: 0, highDeath: 0,
      homeWins: 0, awayWins: 0,
      hugeRunWin: "-", hugeRunWinVal: 0,
      hugeWktWin: "-", hugeWktWinVal: 0,
      hugeBallsSpare: "-", hugeBallsSpareVal: 0,
      lowestMarginWin: "-", lowestMarginWinVal: 9999,
      partnerships: {
        1: { runs: 0, pair: "-", opp: "-" }, 2: { runs: 0, pair: "-", opp: "-" },
        3: { runs: 0, pair: "-", opp: "-" }, 4: { runs: 0, pair: "-", opp: "-" },
        5: { runs: 0, pair: "-", opp: "-" }, 6: { runs: 0, pair: "-", opp: "-" },
        7: { runs: 0, pair: "-", opp: "-" }, 8: { runs: 0, pair: "-", opp: "-" },
        9: { runs: 0, pair: "-", opp: "-" }, 10: { runs: 0, pair: "-", opp: "-" }
      }
    };
  }

  function buildWomensCountryList() {
    const baseCountries = JSON.parse(JSON.stringify(HQ.DEFAULT_COUNTRIES || []));
    return baseCountries.map((c) => {
      const wr = WOMENS_RATINGS[c.code] || { TEST: (c.eligibleFormats && c.eligibleFormats.TEST ? 35 : 0), ODI: (c.eligibleFormats && c.eligibleFormats.ODI ? 45 : 0), T20I: (c.ratings && c.ratings.T20I ? Math.max(120, c.ratings.T20I - 8) : 145) };
      c.ratings = { ...wr };
      if (c.code === "ABR") {
        c.tier = "Women's Newcomer (Unranked)";
        c.teamRecords = { TEST: emptyTeamRec(), ODI: emptyTeamRec(), T20I: emptyTeamRec() };
      } else if (c.teamRecords) {
        // Scale down men's record baselines cleanly to realistic Women's international benchmarks
        ["TEST", "ODI", "T20I"].forEach((fmt) => {
          const tr = c.teamRecords[fmt];
          if (!tr) return;
          const mult = fmt === "TEST" ? 0.72 : fmt === "ODI" ? 0.80 : 0.82;
          tr.highestTotalVal = Math.max(120, Math.round((tr.highestTotalVal || 250) * mult));
          tr.highestTotal = tr.highestTotalVal + "/6";
          tr.highestChaseVal = Math.max(100, Math.round((tr.highestChaseVal || 180) * mult));
          tr.highestChase = tr.highestChaseVal + "/4";
          tr.highPowerplay = Math.max(35, Math.round((tr.highPowerplay || 70) * mult));
          tr.highMiddle = Math.max(55, Math.round((tr.highMiddle || 110) * mult));
          tr.highDeath = Math.max(35, Math.round((tr.highDeath || 70) * mult));
          tr.homeWins = Math.max(2, Math.round((tr.homeWins || 10) * 0.45));
          tr.awayWins = Math.max(1, Math.round((tr.awayWins || 8) * 0.45));
          const names = WOMENS_ROSTER_NAMES[c.code] || [];
          if (tr.partnerships) {
            for (let w = 1; w <= 10; w++) {
              const p = tr.partnerships[String(w)];
              if (p) {
                p.runs = Math.max(10, Math.round((p.runs || 60) * mult));
                if (names.length >= 2) p.pair = names[(w - 1) % names.length] + " & " + names[w % names.length];
              }
            }
          }
        });
      }
      return c;
    });
  }

  function buildWomensPlayersByCountry() {
    const out = { ABR: [] }; // ABRISTAN Women's squad starts EMPTY (0 players) — user builds their own girls' squad!
    const menMap = HQ.DEFAULT_PLAYERS_BY_COUNTRY || {};

    Object.keys(menMap).forEach((cc) => {
      if (cc === "ABR") return;
      const wNames = WOMENS_ROSTER_NAMES[cc] || [];
      const menSquad = menMap[cc] || [];
      const tierBoost = (WOMENS_RATINGS[cc] && WOMENS_RATINGS[cc].ODI >= 110) ? 4 : (WOMENS_RATINGS[cc] && WOMENS_RATINGS[cc].ODI >= 85) ? 0 : -5;

      out[cc] = menSquad.map((mp, idx) => {
        const wName = wNames[idx] || (cc + " Women Player " + (idx + 1));
        const parts = wName.split(" ");
        const jName = parts[parts.length - 1].toUpperCase().slice(0, 14);
        const copy = JSON.parse(JSON.stringify(mp));
        copy.id = "W_" + cc + String(idx + 1).padStart(2, "0");
        copy.fullName = wName;
        copy.jerseyName = jName;
        copy.gender = "WOMEN";
        copy.batSkill = Math.max(25, Math.min(96, (mp.batSkill || 70) + tierBoost));
        copy.bowlSkill = Math.max(20, Math.min(96, (mp.bowlSkill || 45) + tierBoost));
        // Scale baseline career stats cleanly for Women's career leaderboards
        ["TEST", "ODI", "T20I"].forEach((fmt) => {
          const st = copy.career && copy.career[fmt];
          if (!st) return;
          const mFactor = fmt === "TEST" ? 0.25 : 0.65;
          st.matches = Math.max(1, Math.round((st.matches || 10) * mFactor));
          st.innings = Math.max(1, Math.round((st.innings || 8) * mFactor));
          st.runs = Math.round((st.runs || 0) * mFactor);
          st.ballsFaced = Math.round((st.ballsFaced || 0) * mFactor);
          st.fours = Math.round((st.fours || 0) * mFactor);
          st.sixes = Math.round((st.sixes || 0) * mFactor * 0.7);
          st.fifties = Math.round((st.fifties || 0) * mFactor);
          st.hundreds = Math.round((st.hundreds || 0) * mFactor);
          st.wickets = Math.round((st.wickets || 0) * mFactor);
          st.bowlBalls = Math.round((st.bowlBalls || 0) * mFactor);
          st.runsConceded = Math.round((st.runsConceded || 0) * mFactor);
          st.catches = Math.round((st.catches || 0) * mFactor);
          st.runOuts = Math.round((st.runOuts || 0) * mFactor);
          st.wkCatches = Math.round((st.wkCatches || 0) * mFactor);
          st.stumpings = Math.round((st.stumpings || 0) * mFactor);
          st.potmAwards = Math.max(0, Math.round(st.matches * 0.08));
          st.pottAwards = Math.max(0, Math.round(st.matches * 0.02));
          st.fastest50Balls = st.fifties > 0 ? Math.max(18, (fmt === "T20I" ? 24 : fmt === "ODI" ? 36 : 58) + (idx % 12)) : 0;
          st.fastest100Balls = st.hundreds > 0 ? Math.max(46, (fmt === "T20I" ? 50 : fmt === "ODI" ? 76 : 122) + (idx % 18)) : 0;
        });
        return copy;
      });
    });
    return out;
  }

  function buildWomensACLTeams() {
    return [
      { id: "ACL1", name: "Samayun Queens",    region: "Samayun",   city: "Samayun City",     homeVenueId: "ST_SAM_01", budget: 1000, rating: 85, squad: [] },
      { id: "ACL2", name: "Abriyah Strikers",  region: "Samayun",   city: "Abriyah",          homeVenueId: "ST_SAM_03", budget: 1000, rating: 84, squad: [] },
      { id: "ACL4", name: "Kohistan Falcons",  region: "Kohistan",  city: "Koh-E-Qaf",        homeVenueId: "ST_KOH_01", budget: 1000, rating: 82, squad: [] },
      { id: "ACL5", name: "Al Noor Stars",     region: "Al Nooriz", city: "Madinat-Ul-Fatah", homeVenueId: "ST_ALN_01", budget: 1000, rating: 85, squad: [] },
      { id: "ACL6", name: "Zanooriz Pearls",   region: "Zanooriz",  city: "Arabian City",     homeVenueId: "ST_ZAN_02", budget: 1000, rating: 81, squad: [] },
      { id: "ACL3", name: "Paristan Royals",   region: "Paristan",  city: "Mohammaddan",      homeVenueId: "ST_PAR_02", budget: 1000, rating: 83, squad: [] }
    ];
  }

  window.AbristanHQ.WomensData = {
    WOMENS_RATINGS,
    buildWomensCountryList,
    buildWomensPlayersByCountry,
    buildWomensACLTeams
  };
})();
