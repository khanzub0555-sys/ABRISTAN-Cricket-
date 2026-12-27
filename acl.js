/**
 * ABRISTAN CRICKET HQ — ACL MODULE (acl.js)
 * Plug-and-play JS module for your game.
 *
 * Features:
 * - Exact 6 ACL Teams: Samayun, Abriyah, Kohistan, Al Noor, Zanooriz, Paristan
 * - Top 20 Countries x 15 Players = 300 Named Players Pool
 * - ACL Bidding Pool + Live Team Squad Viewer (Purse, Domestic/Overseas, Bought Players)
 * - Top 20 Nations Squad Viewer & ACL T10 Quick Match Simulator
 * - Auto-saves to localStorage ('abristan_acl_6teams_js_v1')
 *
 * Usage in your index.html:
 *   <div id="acl-root"></div>
 *   <script src="acl.js"></script>
 *   <script>ACLModule.mount("acl-root");</script>
 */

(function (global) {
  "use strict";

  const STORAGE_KEY = "abristan_acl_6teams_js_v1";

  const ACL_FRANCHISE_NAMES = [
    "Samayun",
    "Abriyah",
    "Kohistan",
    "Al Noor",
    "Zanooriz",
    "Paristan"
  ];

  const TOP_20_TEAMS_DATA = {
    India: [
      "Rohit Sharma|BAT|92","Virat Kohli|BAT|94","Shubman Gill|BAT|88","Suryakumar Yadav|BAT|91","Yashasvi Jaiswal|BAT|87",
      "Rishabh Pant|WK|89","KL Rahul|WK|86","Hardik Pandya|AR|90","Ravindra Jadeja|AR|89","Axar Patel|AR|85",
      "Jasprit Bumrah|BOWL|95","Mohammed Shami|BOWL|90","Mohammed Siraj|BOWL|87","Kuldeep Yadav|BOWL|88","Arshdeep Singh|BOWL|86"
    ],
    Pakistan: [
      "Babar Azam|BAT|92","Fakhar Zaman|BAT|87","Saim Ayub|BAT|84","Saud Shakeel|BAT|85","Salman Ali Agha|BAT|83",
      "Mohammad Rizwan|WK|90","Azam Khan|WK|80","Shadab Khan|AR|86","Iftikhar Ahmed|AR|83","Imad Wasim|AR|84",
      "Shaheen Afridi|BOWL|91","Naseem Shah|BOWL|88","Haris Rauf|BOWL|87","Abrar Ahmed|BOWL|84","Mohammad Amir|BOWL|85"
    ],
    Australia: [
      "Travis Head|BAT|92","Steve Smith|BAT|90","David Warner|BAT|88","Marnus Labuschagne|BAT|86","Tim David|BAT|85",
      "Josh Inglis|WK|86","Alex Carey|WK|84","Mitchell Marsh|AR|89","Glenn Maxwell|AR|90","Marcus Stoinis|AR|86",
      "Pat Cummins|BOWL|93","Mitchell Starc|BOWL|91","Josh Hazlewood|BOWL|90","Adam Zampa|BOWL|88","Nathan Ellis|BOWL|84"
    ],
    England: [
      "Joe Root|BAT|91","Harry Brook|BAT|89","Phil Salt|BAT|88","Ben Duckett|BAT|86","Liam Livingstone|BAT|85",
      "Jos Buttler|WK|92","Jonny Bairstow|WK|86","Ben Stokes|AR|91","Sam Curran|AR|86","Will Jacks|AR|85",
      "Jofra Archer|BOWL|90","Mark Wood|BOWL|88","Adil Rashid|BOWL|89","Chris Woakes|BOWL|86","Reece Topley|BOWL|84"
    ],
    NewZealand: [
      "Kane Williamson|BAT|92","Daryl Mitchell|BAT|88","Devon Conway|BAT|87","Glenn Phillips|BAT|87","Finn Allen|BAT|84",
      "Tom Latham|WK|85","Tim Seifert|WK|82","Rachin Ravindra|AR|88","Mitchell Santner|AR|87","Michael Bracewell|AR|84",
      "Trent Boult|BOWL|91","Matt Henry|BOWL|88","Lockie Ferguson|BOWL|87","Tim Southee|BOWL|86","Ish Sodhi|BOWL|84"
    ],
    SouthAfrica: [
      "Aiden Markram|BAT|88","David Miller|BAT|89","Reeza Hendricks|BAT|85","Tristan Stubbs|BAT|86","Temba Bavuma|BAT|84",
      "Heinrich Klaasen|WK|92","Quinton de Kock|WK|90","Marco Jansen|AR|87","Wiaan Mulder|AR|82","Andile Phehlukwayo|AR|81",
      "Kagiso Rabada|BOWL|92","Anrich Nortje|BOWL|89","Keshav Maharaj|BOWL|88","Tabraiz Shamsi|BOWL|86","Gerald Coetzee|BOWL|85"
    ],
    SriLanka: [
      "Pathum Nissanka|BAT|87","Charith Asalanka|BAT|86","Avishka Fernando|BAT|82","Kamindu Mendis|BAT|86","Bhanuka Rajapaksa|BAT|81",
      "Kusal Mendis|WK|86","Sadeera Samarawickrama|WK|83","Wanindu Hasaranga|AR|90","Dasun Shanaka|AR|83","Dunith Wellalage|AR|84",
      "Matheesha Pathirana|BOWL|88","Maheesh Theekshana|BOWL|87","Dilshan Madushanka|BOWL|84","Dushmantha Chameera|BOWL|84","Nuwan Thushara|BOWL|83"
    ],
    Bangladesh: [
      "Najmul Hossain Shanto|BAT|84","Towhid Hridoy|BAT|85","Tanzid Hasan|BAT|82","Mahmudullah|BAT|83","Soumya Sarkar|BAT|81",
      "Litton Das|WK|85","Mushfiqur Rahim|WK|85","Shakib Al Hasan|AR|89","Mehidy Hasan Miraz|AR|86","Mahedi Hasan|AR|82",
      "Mustafizur Rahman|BOWL|88","Taskin Ahmed|BOWL|86","Shoriful Islam|BOWL|84","Rishad Hossain|BOWL|84","Tanzim Hasan Sakib|BOWL|82"
    ],
    Afghanistan: [
      "Ibrahim Zadran|BAT|86","Sediqullah Atal|BAT|82","Najibullah Zadran|BAT|81","Hashmatullah Shahidi|BAT|82","Darwish Rasooli|BAT|80",
      "Rahmanullah Gurbaz|WK|88","Ikram Alikhil|WK|80","Mohammad Nabi|AR|86","Azmatullah Omarzai|AR|86","Gulbadin Naib|AR|83",
      "Rashid Khan|BOWL|93","Fazalhaq Farooqi|BOWL|87","Naveen-ul-Haq|BOWL|85","Noor Ahmad|BOWL|87","Mujeeb Ur Rahman|BOWL|86"
    ],
    WestIndies: [
      "Brandon King|BAT|84","Rovman Powell|BAT|86","Shimron Hetmyer|BAT|85","Sherfane Rutherford|BAT|84","Johnson Charles|BAT|82",
      "Nicholas Pooran|WK|91","Shai Hope|WK|86","Andre Russell|AR|90","Jason Holder|AR|85","Romario Shepherd|AR|84",
      "Alzarri Joseph|BOWL|87","Akeal Hosein|BOWL|86","Gudakesh Motie|BOWL|85","Shamar Joseph|BOWL|84","Obed McCoy|BOWL|82"
    ],
    Abristan: [
      "Zubaid Khan|BAT|91","Zaid Khan|BAT|88","Abdul Haq|BAT|86","Faiz Ahmed|BAT|84","Rehan Malik|BAT|83",
      "Javed Ali|WK|87","Farhan Qureshi|WK|82","Shadab Khan (ABR)|AR|89","Nadeem Ahmed|AR|86","Waseem Rizvi|AR|85",
      "Junaid Khan|BOWL|90","Tariq Mahmood|BOWL|87","Sameer Hussain|BOWL|85","Imran Siddiqui|BOWL|84","Bilal Warsi|BOWL|83"
    ],
    Ireland: [
      "Paul Stirling|BAT|84","Andrew Balbirnie|BAT|82","Harry Tector|BAT|85","Ross Adair|BAT|79","Gareth Delany|BAT|79",
      "Lorcan Tucker|WK|82","Neil Rock|WK|76","Curtis Campher|AR|82","Mark Adair|AR|84","George Dockrell|AR|81",
      "Josh Little|BOWL|85","Barry McCarthy|BOWL|81","Craig Young|BOWL|80","Ben White|BOWL|78","Graham Hume|BOWL|78"
    ],
    Zimbabwe: [
      "Craig Ervine|BAT|82","Brian Bennett|BAT|80","Dion Myers|BAT|78","Tadiwanashe Marumani|BAT|78","Takudzwanashe Kaitano|BAT|76",
      "Clive Madande|WK|78","Joylord Gumbie|WK|76","Sikandar Raza|AR|89","Sean Williams|AR|85","Ryan Burl|AR|81",
      "Blessing Muzarabani|BOWL|85","Richard Ngarava|BOWL|83","Wellington Masakadza|BOWL|80","Tendai Chatara|BOWL|79","Faraz Akram|BOWL|77"
    ],
    Netherlands: [
      "Max O'Dowd|BAT|82","Vikramjit Singh|BAT|79","Sybrand Engelbrecht|BAT|80","Wesley Barresi|BAT|77","Teja Nidamanuru|BAT|79",
      "Scott Edwards|WK|84","Noah Croes|WK|76","Bas de Leede|AR|85","Logan van Beek|AR|83","Roelof van der Merwe|AR|81",
      "Paul van Meekeren|BOWL|83","Aryan Dutt|BOWL|81","Vivian Kingma|BOWL|79","Kyle Klein|BOWL|78","Tim Pringle|BOWL|78"
    ],
    Scotland: [
      "George Munsey|BAT|83","Richie Berrington|BAT|83","Ollie Hairs|BAT|78","Michael Jones|BAT|79","Charlie Tear|BAT|77",
      "Matthew Cross|WK|80","Tomas Mackintosh|WK|75","Brandon McMullen|AR|83","Michael Leask|AR|81","Chris Greaves|AR|79",
      "Mark Watt|BOWL|83","Brad Wheal|BOWL|81","Safyaan Sharif|BOWL|80","Brad Currie|BOWL|79","Chris Sole|BOWL|80"
    ],
    Namibia: [
      "Michael van Lingen|BAT|79","Nikolaas Davin|BAT|78","Malan Kruger|BAT|77","JP Kotze|BAT|78","Dylan Leicher|BAT|75",
      "Zane Green|WK|79","Lohan Louwrens|WK|76","Gerhard Erasmus|AR|84","JJ Smit|AR|82","David Wiese|AR|84",
      "Ruben Trumpelmann|BOWL|83","Bernard Scholtz|BOWL|82","Tangeni Lungameni|BOWL|78","Ben Shikongo|BOWL|77","Jack Brassell|BOWL|76"
    ],
    UAE: [
      "Muhammad Waseem|BAT|84","Alishan Sharafu|BAT|80","Asif Khan|BAT|80","Vishnu Sukumaran|BAT|77","Tanish Suri|BAT|76",
      "Vriitya Aravind|WK|81","Aryansh Sharma|WK|77","Basil Hameed|AR|79","Aayan Afzal Khan|AR|81","Ali Naseer|AR|80",
      "Junaid Siddique|BOWL|81","Muhammad Jawadullah|BOWL|79","Zahoor Khan|BOWL|80","Karthik Meiyappan|BOWL|79","Omid Shafi Rahman|BOWL|76"
    ],
    Nepal: [
      "Rohit Paudel|BAT|82","Kushal Bhurtel|BAT|81","Aarif Sheikh|BAT|78","Bhim Sharki|BAT|78","Sundeep Jora|BAT|77",
      "Aasif Sheikh|WK|81","Anil Sah|WK|77","Dipendra Singh Airee|AR|85","Kushal Malla|AR|81","Gulshan Jha|AR|80",
      "Sandeep Lamichhane|BOWL|86","Sompal Kami|BOWL|81","Karan KC|BOWL|81","Lalit Rajbanshi|BOWL|79","Abinash Bohara|BOWL|79"
    ],
    USA: [
      "Aaron Jones|BAT|82","Steven Taylor|BAT|80","Nitish Kumar|BAT|80","Milind Kumar|BAT|79","Shayan Jahangir|BAT|77",
      "Monank Patel|WK|82","Andries Gous|WK|83","Corey Anderson|AR|82","Harmeet Singh|AR|80","Shadley van Schalkwyk|AR|79",
      "Saurabh Netravalkar|BOWL|84","Ali Khan|BOWL|82","Nosthush Kenjige|BOWL|80","Jasdeep Singh|BOWL|78","Kenjige Patel|BOWL|76"
    ],
    Oman: [
      "Kashyap Prajapati|BAT|78","Jatinder Singh|BAT|80","Khalid Kail|BAT|77","Shoaib Khan|BAT|77","Hammad Mirza|BAT|76",
      "Pratik Athavale|WK|77","Naseem Khushi|WK|78","Aqib Ilyas|AR|82","Zeeshan Maqsood|AR|81","Ayaan Khan|AR|79",
      "Bilal Khan|BOWL|82","Kaleemullah|BOWL|79","Fayyaz Butt|BOWL|79","Shakeel Ahmed|BOWL|78","Mehran Khan|BOWL|79"
    ]
  };

  let state = null;
  let rootEl = null;

  function injectStyles() {
    if (document.getElementById("acl-module-styles")) return;
    const style = document.createElement("style");
    style.id = "acl-module-styles";
    style.textContent = `
      .acl-wrap { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color: #f9fafb; background: #0b1120; border-radius: 12px; overflow: hidden; border: 1px solid #374151; }
      .acl-wrap * { box-sizing: border-box; }
      .acl-header { background: linear-gradient(135deg, #064e3b, #0f172a); padding: 14px 16px; border-bottom: 1px solid #374151; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }
      .acl-header h2 { margin: 0; font-size: 17px; }
      .acl-header small { color: #a7f3d0; font-size: 12px; display: block; }
      .acl-tabs { display: flex; gap: 6px; padding: 10px 12px; background: #0f172a; border-bottom: 1px solid #374151; overflow-x: auto; }
      .acl-tab-btn { background: #1f2937; color: #f9fafb; border: 1px solid #374151; padding: 8px 13px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 13px; white-space: nowrap; }
      .acl-tab-btn.active { background: #10b981; color: #022c22; border-color: #10b981; }
      .acl-body { padding: 14px; }
      .acl-grid-2 { display: grid; grid-template-columns: 1.2fr 1fr; gap: 14px; }
      @media (max-width: 820px) { .acl-grid-2 { grid-template-columns: 1fr; } }
      .acl-panel { background: #111827; border: 1px solid #374151; border-radius: 12px; padding: 14px; margin-bottom: 14px; }
      .acl-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
      .acl-select { background: #1f2937; color: #f9fafb; border: 1px solid #374151; border-radius: 8px; padding: 7px 10px; font-size: 13px; }
      .acl-btn { background: #3b82f6; color: #fff; border: none; border-radius: 8px; padding: 8px 13px; font-weight: 600; font-size: 13px; cursor: pointer; }
      .acl-btn-green { background: #10b981; color: #022c22; }
      .acl-btn-warn { background: #f59e0b; color: #111; }
      .acl-btn-red { background: #ef4444; color: #fff; }
      .acl-btn-ghost { background: #1f2937; color: #f9fafb; border: 1px solid #374151; }
      .acl-btn:disabled { opacity: 0.45; cursor: not-allowed; }
      .acl-badge { display: inline-block; padding: 2px 7px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #1e293b; color: #e2e8f0; }
      .acl-badge-BAT { background: #1d4ed8; color: #dbeafe; }
      .acl-badge-WK { background: #7e22ce; color: #f3e8ff; }
      .acl-badge-AR { background: #b45309; color: #fef3c7; }
      .acl-badge-BOWL { background: #047857; color: #d1fae5; }
      .acl-player-card { background: linear-gradient(145deg, #1e293b, #0f172a); border: 1px solid #334155; border-radius: 12px; padding: 14px; margin: 10px 0; }
      .acl-player-name { font-size: 19px; font-weight: 800; margin: 4px 0; }
      .acl-stat-line { color: #9ca3af; font-size: 13px; margin-bottom: 10px; }
      .acl-bid-box { background: #020617; border: 1px solid #1e293b; border-radius: 10px; padding: 10px 12px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }
      .acl-bid-amt { font-size: 21px; font-weight: 800; color: #10b981; }
      .acl-meta-bar { font-size: 12px; color: #9ca3af; background: #0f172a; padding: 8px 10px; border-radius: 8px; margin-top: 8px; display: flex; gap: 12px; flex-wrap: wrap; }
      .acl-meta-bar b { color: #f9fafb; }
      .acl-list-box { max-height: 360px; overflow-y: auto; display: grid; gap: 6px; margin-top: 10px; }
      .acl-list-item { display: flex; justify-content: space-between; align-items: center; background: #1f2937; padding: 8px 10px; border-radius: 8px; font-size: 13px; gap: 8px; }
      .acl-log-box { background: #020617; border: 1px solid #1e293b; border-radius: 8px; padding: 10px; max-height: 140px; overflow-y: auto; font-size: 12px; color: #cbd5e1; margin-top: 10px; }
      .acl-hidden { display: none !important; }
    `;
    document.head.appendChild(style);
  }

  function buildInitialState() {
    const pool = [];
    let id = 1;
    Object.entries(TOP_20_TEAMS_DATA).forEach(([country, list]) => {
      list.forEach(item => {
        const [name, role, rating] = item.split("|");
        const r = Number(rating);
        pool.push({
          id: id++,
          name,
          country,
          role,
          rating: r,
          basePrice: r >= 90 ? 200 : r >= 85 ? 100 : 50,
          status: "AVAILABLE",
          soldTo: null,
          soldPrice: 0
        });
      });
    });

    pool.sort((a, b) => (b.rating + Math.random() * 6) - (a.rating + Math.random() * 6));

    const teams = ACL_FRANCHISE_NAMES.map((name, i) => ({
      id: i,
      name,
      purse: 5000,
      squad: []
    }));

    return {
      userTeamId: 0,
      teams,
      pool,
      currentIndex: 0,
      currentBid: pool[0].basePrice,
      highestBidderId: null,
      logs: ["ACL Mega Auction shuru! 6 Teams • 20 Nations × 15 Players = 300 Players pool ready."]
    };
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        state = JSON.parse(saved);
        return;
      }
    } catch (e) {}
    state = buildInitialState();
    saveState();
  }

  function addLog(msg) {
    state.logs.unshift(msg);
    if (state.logs.length > 40) state.logs.pop();
  }

  function getCurrentPlayer() {
    return state.pool[state.currentIndex] || null;
  }

  function canTeamBid(team, player, amount) {
    if (team.squad.length >= 15) return false;
    if (team.purse < amount) return false;
    const overseas = team.squad.filter(p => p.country !== "Abristan").length;
    if (player.country !== "Abristan" && overseas >= 8) return false;
    return true;
  }

  function qs(id) {
    return rootEl ? rootEl.querySelector("#" + id) : null;
  }

  function renderUI() {
    if (!rootEl) return;
    rootEl.innerHTML = `
      <div class="acl-wrap">
        <div class="acl-header">
          <div>
            <h2>ABRISTAN CRICKET HQ — ACL AUCTION</h2>
            <small>6 ACL Teams • Top 20 Nations × 15 Players (300 Pool) • Live Squad Viewer</small>
          </div>
          <div class="acl-row">
            <select class="acl-select" id="aclUserTeamSelect"></select>
            <button class="acl-btn acl-btn-red" id="aclBtnReset">Reset</button>
          </div>
        </div>

        <div class="acl-tabs">
          <button class="acl-tab-btn active" data-tab="auction">ACL Bidding Pool & Live Squads</button>
          <button class="acl-tab-btn" data-tab="nations">Top 20 Nations (300 Players)</button>
          <button class="acl-tab-btn" data-tab="match">ACL T10 Quick Match</button>
        </div>

        <div class="acl-body">
          <div id="acl-tab-auction">
            <div class="acl-grid-2">
              <div class="acl-panel">
                <div class="acl-row" style="justify-content:space-between;">
                  <h3 style="margin:0; font-size:15px;">ACL Bidding Pool</h3>
                  <div class="acl-row">
                    <select class="acl-select" id="aclPoolRoleFilter">
                      <option value="ALL">All Roles</option>
                      <option value="BAT">BAT</option>
                      <option value="WK">WK</option>
                      <option value="AR">AR</option>
                      <option value="BOWL">BOWL</option>
                    </select>
                    <select class="acl-select" id="aclPoolCountryFilter"></select>
                  </div>
                </div>

                <div id="aclCurrentPlayerCard" class="acl-player-card"></div>

                <div class="acl-row" style="margin-top:10px;">
                  <button class="acl-btn acl-btn-green" id="aclBtnBid">Bid (+20L)</button>
                  <button class="acl-btn" id="aclBtnAiBid">AI Bid Round</button>
                  <button class="acl-btn acl-btn-warn" id="aclBtnSold">Sell / Pass</button>
                  <button class="acl-btn acl-btn-ghost" id="aclBtnAuto">Auto-Sim Rest</button>
                </div>

                <div class="acl-log-box" id="aclLogBox"></div>

                <h4 style="margin:12px 0 6px; font-size:14px;">Upcoming Players (<span id="aclRemainingCount">0</span>)</h4>
                <div class="acl-list-box" id="aclPoolList" style="max-height:220px;"></div>
              </div>

              <div class="acl-panel">
                <div class="acl-row" style="justify-content:space-between;">
                  <h3 style="margin:0; font-size:15px;">ACL Live Team Squads</h3>
                  <select class="acl-select" id="aclSquadTeamSelect"></select>
                </div>
                <div class="acl-meta-bar" id="aclSquadMeta"></div>
                <div class="acl-list-box" id="aclSquadList" style="max-height:470px;"></div>
              </div>
            </div>
          </div>

          <div id="acl-tab-nations" class="acl-hidden">
            <div class="acl-panel">
              <div class="acl-row" style="justify-content:space-between;">
                <h3 style="margin:0; font-size:15px;">Top 20 International Squads (15 Players Each = 300)</h3>
                <select class="acl-select" id="aclNationViewSelect"></select>
              </div>
              <div class="acl-meta-bar" id="aclNationMeta"></div>
              <div class="acl-list-box" id="aclNationSquadList" style="max-height:500px;"></div>
            </div>
          </div>

          <div id="acl-tab-match" class="acl-hidden">
            <div class="acl-panel">
              <h3 style="margin-top:0; font-size:15px;">ACL T10 Quick Match</h3>
              <div class="acl-row">
                <select class="acl-select" id="aclMatchTeamA"></select>
                <span>vs</span>
                <select class="acl-select" id="aclMatchTeamB"></select>
                <button class="acl-btn acl-btn-green" id="aclBtnSimMatch">Simulate T10</button>
              </div>
              <div id="aclMatchResult" class="acl-player-card" style="margin-top:12px;">
                2 ACL teams select karein aur Simulate dabayein.
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    bindEvents();
    populateDropdowns();
    renderAll();
  }

  function populateDropdowns() {
    const teamOpts = state.teams.map(t => `<option value="${t.id}">${t.name}</option>`).join("");
    qs("aclUserTeamSelect").innerHTML = teamOpts;
    qs("aclUserTeamSelect").value = state.userTeamId;

    qs("aclSquadTeamSelect").innerHTML = teamOpts;
    qs("aclSquadTeamSelect").value = state.userTeamId;

    qs("aclMatchTeamA").innerHTML = teamOpts;
    qs("aclMatchTeamB").innerHTML = teamOpts;
    qs("aclMatchTeamB").value = 1;

    const countries = Object.keys(TOP_20_TEAMS_DATA);
    qs("aclPoolCountryFilter").innerHTML =
      `<option value="ALL">All 20 Countries</option>` +
      countries.map(c => `<option value="${c}">${c}</option>`).join("");

    qs("aclNationViewSelect").innerHTML =
      countries.map(c => `<option value="${c}">${c} (15)</option>`).join("");
  }

  function bindEvents() {
    qs("aclUserTeamSelect").onchange = function () {
      state.userTeamId = Number(this.value);
      qs("aclSquadTeamSelect").value = state.userTeamId;
      saveState();
      renderAll();
    };

    qs("aclBtnReset").onclick = function () {
      if (!confirm("ACL Auction reset karein?")) return;
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
      state = buildInitialState();
      saveState();
      populateDropdowns();
      renderAll();
    };

    qs("aclPoolRoleFilter").onchange = renderPoolPreview;
    qs("aclPoolCountryFilter").onchange = renderPoolPreview;
    qs("aclSquadTeamSelect").onchange = renderAclTeamSquad;
    qs("aclNationViewSelect").onchange = renderNationSquad;

    qs("aclBtnBid").onclick = userPlaceBid;
    qs("aclBtnAiBid").onclick = aiCompeteBid;
    qs("aclBtnSold").onclick = finalizeCurrentPlayer;
    qs("aclBtnAuto").onclick = autoCompleteAuction;
    qs("aclBtnSimMatch").onclick = simulateT10Match;

    rootEl.querySelectorAll(".acl-tab-btn").forEach(btn => {
      btn.onclick = function () {
        const tab = this.getAttribute("data-tab");
        ["auction", "nations", "match"].forEach(t => {
          qs("acl-tab-" + t).classList.toggle("acl-hidden", t !== tab);
        });
        rootEl.querySelectorAll(".acl-tab-btn").forEach(b => b.classList.remove("active"));
        this.classList.add("active");
        if (tab === "nations") renderNationSquad();
      };
    });
  }

  function userPlaceBid() {
    const p = getCurrentPlayer();
    if (!p) return;
    const team = state.teams[state.userTeamId];
    const nextBid = state.highestBidderId === null ? p.basePrice : state.currentBid + 20;
    if (!canTeamBid(team, p, nextBid)) {
      alert("Purse kam hai, squad full (15) hai, ya overseas limit (8) poori ho gayi!");
      return;
    }
    state.currentBid = nextBid;
    state.highestBidderId = team.id;
    addLog(`${team.name} bid ${nextBid}L for ${p.name}`);
    saveState();
    renderAll();
  }

  function aiCompeteBid() {
    const p = getCurrentPlayer();
    if (!p) return;
    const nextBid = state.highestBidderId === null ? p.basePrice : state.currentBid + 20;
    const maxVal = p.basePrice + (p.rating - 70) * 18;
    if (nextBid > maxVal) {
      addLog(`AI teams backed out for ${p.name} at ${state.currentBid}L.`);
      renderAll();
      return;
    }
    const candidates = state.teams.filter(t => t.id !== state.highestBidderId && canTeamBid(t, p, nextBid));
    if (!candidates.length) {
      addLog(`Koi aur AI team ${p.name} ke liye bid nahi kar sakti.`);
      renderAll();
      return;
    }
    const bidder = candidates[Math.floor(Math.random() * candidates.length)];
    state.currentBid = nextBid;
    state.highestBidderId = bidder.id;
    addLog(`${bidder.name} (AI) bid ${nextBid}L for ${p.name}`);
    saveState();
    renderAll();
  }

  function finalizeCurrentPlayer() {
    const p = getCurrentPlayer();
    if (!p) return;
    if (state.highestBidderId !== null) {
      const team = state.teams[state.highestBidderId];
      p.status = "SOLD";
      p.soldTo = team.name;
      p.soldPrice = state.currentBid;
      team.purse -= state.currentBid;
      team.squad.push(p);
      addLog(`SOLD! ${p.name} (${p.country}) -> ${team.name} for ${state.currentBid}L`);
      qs("aclSquadTeamSelect").value = team.id;
    } else {
      p.status = "UNSOLD";
      addLog(`UNSOLD: ${p.name} (${p.country})`);
    }
    state.currentIndex++;
    const nextP = getCurrentPlayer();
    state.currentBid = nextP ? nextP.basePrice : 0;
    state.highestBidderId = null;
    saveState();
    renderAll();
  }

  function autoCompleteAuction() {
    while (state.currentIndex < state.pool.length) {
      const p = getCurrentPlayer();
      const eligible = state.teams.filter(t => canTeamBid(t, p, p.basePrice));
      if (eligible.length > 0) {
        eligible.sort((a, b) => a.squad.length - b.squad.length);
        const winner = eligible[0];
        const price = Math.min(winner.purse, p.basePrice + Math.floor(Math.random() * 4) * 20);
        p.status = "SOLD";
        p.soldTo = winner.name;
        p.soldPrice = price;
        winner.purse -= price;
        winner.squad.push(p);
      } else {
        p.status = "UNSOLD";
      }
      state.currentIndex++;
    }
    addLog("Auto-Sim complete! Sabhi 6 ACL teams ke squads ready hain.");
    saveState();
    renderAll();
  }

  function renderCurrentPlayer() {
    const box = qs("aclCurrentPlayerCard");
    const p = getCurrentPlayer();
    if (!p) {
      box.innerHTML = `<div class="acl-player-name">Auction Complete!</div><div class="acl-stat-line">Sabhi 300 players process ho chuke hain.</div>`;
      qs("aclBtnBid").disabled = true;
      qs("aclBtnAiBid").disabled = true;
      qs("aclBtnSold").disabled = true;
      return;
    }
    qs("aclBtnBid").disabled = false;
    qs("aclBtnAiBid").disabled = false;
    qs("aclBtnSold").disabled = false;

    const bidderName = state.highestBidderId !== null ? state.teams[state.highestBidderId].name : "No Bid Yet";
    box.innerHTML = `
      <div class="acl-row" style="justify-content:space-between;">
        <span class="acl-badge acl-badge-${p.role}">${p.role}</span>
        <span class="acl-badge">${p.country}</span>
        <span class="acl-badge">OVR ${p.rating}</span>
      </div>
      <div class="acl-player-name">${p.name}</div>
      <div class="acl-stat-line">Base Price: <b>${p.basePrice}L</b> • Pool #${state.currentIndex + 1} / ${state.pool.length}</div>
      <div class="acl-bid-box">
        <div>
          <div style="font-size:11px; color:#9ca3af;">CURRENT BID</div>
          <div class="acl-bid-amt">${state.currentBid}L</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:11px; color:#9ca3af;">HIGHEST BIDDER</div>
          <div style="font-weight:700; color:#fbbf24;">${bidderName}</div>
        </div>
      </div>
    `;
  }

  function renderPoolPreview() {
    const roleF = qs("aclPoolRoleFilter").value;
    const countryF = qs("aclPoolCountryFilter").value;
    const upcoming = state.pool.slice(state.currentIndex).filter(p => {
      if (roleF !== "ALL" && p.role !== roleF) return false;
      if (countryF !== "ALL" && p.country !== countryF) return false;
      return true;
    });
    qs("aclRemainingCount").textContent = upcoming.length;
    qs("aclPoolList").innerHTML = upcoming.slice(0, 60).map(p => `
      <div class="acl-list-item">
        <span><b>${p.name}</b> <small style="color:#9ca3af;">(${p.country})</small></span>
        <span><span class="acl-badge acl-badge-${p.role}">${p.role}</span> <b>${p.rating}</b> • ${p.basePrice}L</span>
      </div>
    `).join("") || `<div style="color:#9ca3af; font-size:13px;">Is filter mein koi player bacha nahi hai.</div>`;
  }

  function renderAclTeamSquad() {
    const teamId = Number(qs("aclSquadTeamSelect").value || 0);
    const team = state.teams[teamId];
    if (!team) return;
    const overseas = team.squad.filter(p => p.country !== "Abristan").length;
    const domestic = team.squad.length - overseas;
    qs("aclSquadMeta").innerHTML = `
      <span>Purse Left: <b>${team.purse}L</b></span>
      <span>Squad: <b>${team.squad.length}/15</b></span>
      <span>Domestic: <b>${domestic}</b></span>
      <span>Overseas: <b>${overseas}/8</b></span>
    `;
    const list = qs("aclSquadList");
    if (!team.squad.length) {
      list.innerHTML = `<div style="color:#9ca3af; font-size:13px;">Is team ne abhi koi player nahi kharida hai.</div>`;
      return;
    }
    list.innerHTML = team.squad.map((p, idx) => `
      <div class="acl-list-item">
        <span>${idx + 1}. <b>${p.name}</b> <small style="color:#9ca3af;">(${p.country})</small></span>
        <span><span class="acl-badge acl-badge-${p.role}">${p.role}</span> <b style="color:#34d399;">${p.soldPrice}L</b></span>
      </div>
    `).join("");
  }

  function renderNationSquad() {
    const country = qs("aclNationViewSelect").value;
    const players = state.pool.filter(p => p.country === country);
    const avg = Math.round(players.reduce((s, p) => s + p.rating, 0) / players.length);
    qs("aclNationMeta").innerHTML = `
      <span>Country: <b>${country}</b></span>
      <span>Total Players: <b>${players.length}</b></span>
      <span>Avg Rating: <b>${avg}</b></span>
    `;
    qs("aclNationSquadList").innerHTML = players.map((p, i) => `
      <div class="acl-list-item">
        <span>${i + 1}. <b>${p.name}</b></span>
        <span>
          <span class="acl-badge acl-badge-${p.role}">${p.role}</span>
          OVR <b>${p.rating}</b> •
          <small style="color:${p.soldTo ? '#34d399' : '#9ca3af'}">${p.soldTo ? p.soldTo + ' (' + p.soldPrice + 'L)' : 'In Pool'}</small>
        </span>
      </div>
    `).join("");
  }

  function simulateT10Match() {
    const tA = state.teams[Number(qs("aclMatchTeamA").value)];
    const tB = state.teams[Number(qs("aclMatchTeamB").value)];
    if (tA.id === tB.id) { alert("Do alag teams select karein!"); return; }
    if (tA.squad.length < 5 || tB.squad.length < 5) {
      alert("Dono teams mein kam se kam 5 players hone chahiye (Auto-Sim Rest dabayein).");
      return;
    }
    const strA = tA.squad.reduce((s, p) => s + p.rating, 0) / tA.squad.length;
    const strB = tB.squad.reduce((s, p) => s + p.rating, 0) / tB.squad.length;
    const scoreA = Math.round(75 + (strA - 75) * 2.2 + Math.random() * 45);
    const wktsA = Math.floor(Math.random() * 7) + 1;
    const scoreB = Math.round(75 + (strB - 75) * 2.2 + Math.random() * 45);
    const wktsB = Math.floor(Math.random() * 7) + 1;
    const winner = scoreA > scoreB ? `${tA.name} won by ${scoreA - scoreB} runs!`
                 : scoreB > scoreA ? `${tB.name} won by ${10 - wktsB} wickets!`
                 : "Match Tied! Super Over!";
    qs("aclMatchResult").innerHTML = `
      <div class="acl-player-name">${winner}</div>
      <div class="acl-stat-line">
        <b>${tA.name}:</b> ${scoreA}/${wktsA} (10.0 ov)<br/>
        <b>${tB.name}:</b> ${scoreB}/${wktsB} (10.0 ov)
      </div>
    `;
  }

  function renderAll() {
    renderCurrentPlayer();
    renderPoolPreview();
    renderAclTeamSquad();
    qs("aclLogBox").innerHTML = state.logs.map(l => `<div>• ${l}</div>`).join("");
  }

  // Public API for your main game
  const ACLModule = {
    FRANCHISES: ACL_FRANCHISE_NAMES,
    TOP_20_TEAMS: TOP_20_TEAMS_DATA,
    mount: function (containerId) {
      injectStyles();
      loadState();
      rootEl = typeof containerId === "string" ? document.getElementById(containerId) : containerId;
      if (!rootEl) {
        rootEl = document.createElement("div");
        rootEl.id = "acl-root";
        document.body.appendChild(rootEl);
      }
      renderUI();
    },
    getState: function () {
      if (!state) loadState();
      return state;
    },
    getTeamSquad: function (teamName) {
      if (!state) loadState();
      const t = state.teams.find(x => x.name.toLowerCase() === String(teamName).toLowerCase());
      return t ? t.squad : [];
    }
  };

  global.ACLModule = ACLModule;
  global.ACL_TOP_20_TEAMS = TOP_20_TEAMS_DATA;
  global.ACL_FRANCHISE_NAMES = ACL_FRANCHISE_NAMES;

  // Auto-mount if an element with id="acl-root" already exists on page load
  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", function () {
      if (document.getElementById("acl-root")) {
        ACLModule.mount("acl-root");
      }
    });
  }
})(window);
