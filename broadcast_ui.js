// File: broadcast_ui.js (v1.01.16 — TV Broadcast Intro, Batting Scorecard w/ 4s/6s & Partnerships, Bowling Scorecard w/ Maidens & FOW, Match Summary w/ POTM — Flags Only)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  const HQ = window.AbristanHQ;

  function getFlag(code) {
    return HQ.Flags ? HQ.Flags.getFlagUrl(code) : "";
  }
  function getCols(code) {
    return HQ.Flags ? HQ.Flags.getTeamColors(code) : { primary: "#0f3d7a", secondary: "#1e40af", accent: "#eab308", text: "#fff" };
  }

  // 1. MATCH START INTRO SCREEN (Matches 15849.jpg — Night Stadium + Circular Flags + VS + Green Ribbon)
  function buildIntroScreenHTML(session) {
    const fA = getFlag(session.teamA.code);
    const fB = getFlag(session.teamB.code);
    const ribbonTop = String(session.matchLabel || (session.format + " MATCH")).toUpperCase();
    const ribbonBot = "LIVE FROM " + String(session.stadium.name + ", " + session.stadium.city).toUpperCase();

    return '<div class="bc-intro-stage">'
      + '<div class="bc-intro-bg"></div>'
      + '<div class="bc-intro-content">'
      + '<div class="bc-intro-matchup">'
      + '<div class="bc-intro-flag-ring"><img src="' + fA + '" alt="' + session.teamA.code + '" /></div>'
      + '<div class="bc-intro-vs-col">'
      + '<div class="bc-intro-team">' + session.teamA.name.toUpperCase() + '</div>'
      + '<div class="bc-intro-vs">VS</div>'
      + '<div class="bc-intro-team">' + session.teamB.name.toUpperCase() + '</div>'
      + '</div>'
      + '<div class="bc-intro-flag-ring"><img src="' + fB + '" alt="' + session.teamB.code + '" /></div>'
      + '</div>'
      + '<div class="bc-intro-ribbon">'
      + '<div class="bc-intro-ribbon-tag">' + ribbonTop + '</div>'
      + '<div class="bc-intro-ribbon-main">' + ribbonBot + '</div>'
      + '</div>'
      + '<div class="bc-intro-actions">'
      + '<button class="btn btn-gold" id="btnIntroProceed" type="button" style="min-width:190px;">Proceed to Toss</button>'
      + '<button class="btn btn-danger btn-sm" id="btnIntroExit" type="button">Exit</button>'
      + '</div>'
      + '</div></div>';
  }

  // 2. BATTING SCORECARD (Matches 15847.jpg — Circular Flag + Metallic Frame + NOT OUT Red Highlight + 4s/6s + Partnerships!)
  function buildBattingScorecardHTML(inn, session, innNum) {
    const col = getCols(inn.teamCode);
    const flag = getFlag(inn.teamCode);
    const subTitle = (session.matchLabel || (session.format + " INTERNATIONAL")).toUpperCase() + (innNum ? (" · INNINGS " + innNum) : "") + (inn.isFollowOn ? " (F/O)" : "");

    const rows = inn.batters.map((b, bi) => {
      const hasBatted = (b.balls > 0 || b.out || bi === inn.striker || bi === inn.nonStriker);
      const isNotOut = hasBatted && !b.out;
      const dism = !hasBatted ? "" : (b.out ? b.howOut : "NOT OUT");
      const rTxt = hasBatted ? String(b.runs) : "";
      const bTxt = hasBatted ? String(b.balls) : "";
      const fTxt = hasBatted ? String(b.fours || 0) : "";
      const sTxt = hasBatted ? String(b.sixes || 0) : "";
      return '<tr class="' + (isNotOut ? "bc-not-out-row" : "") + '">'
        + '<td class="bc-name">' + b.name.toUpperCase() + '</td>'
        + '<td class="bc-dism">' + dism + '</td>'
        + '<td class="bc-num"><b>' + rTxt + '</b></td>'
        + '<td class="bc-num">' + bTxt + '</td>'
        + '<td class="bc-num bc-f">' + fTxt + '</td>'
        + '<td class="bc-num bc-s">' + sTxt + '</td>'
        + '</tr>';
    }).join("");

    const pships = (inn.partnerships || []).filter((p) => p.runs > 0 || p.balls > 0 || p.active);
    const pshipHtml = pships.length
      ? '<div class="bc-pship-strip">'
        + '<span class="bc-pship-lbl">PARTNERSHIPS</span>'
        + '<div class="bc-pship-list">'
        + pships.map((p) => '<span class="bc-pship-chip' + (p.active ? " act" : "") + '"><b>' + p.wkt + 'w:</b> ' + p.bat1.split(" ").slice(-1)[0] + ' &amp; ' + p.bat2.split(" ").slice(-1)[0] + ' <b>' + p.runs + '</b>(' + p.balls + ')</span>').join("")
        + '</div></div>'
      : "";

    const totalTxt = inn.runs + "-" + inn.wickets + (inn.declared ? "d" : "");
    return '<div class="bc-card" style="--tc1:' + col.primary + ';--tc2:' + col.secondary + ';">'
      + '<div class="bc-head">'
      + '<div class="bc-flag-badge"><img src="' + flag + '" alt="' + inn.teamCode + '" /></div>'
      + '<div class="bc-head-txt"><div class="bc-team-title">' + inn.team.toUpperCase() + '</div>'
      + '<div class="bc-sub-bar">' + subTitle + '</div></div></div>'
      + '<div class="bc-table-wrap"><table class="bc-table">'
      + '<thead><tr><th>BATTER</th><th></th><th class="bc-num">RUNS</th><th class="bc-num">BALLS</th><th class="bc-num">4s</th><th class="bc-num">6s</th></tr></thead>'
      + '<tbody>' + rows + '</tbody></table></div>'
      + pshipHtml
      + '<div class="bc-foot">'
      + '<span>EXTRAS <b>' + (inn.extras || 0) + '</b></span>'
      + '<span>OVERS <b>' + inn.oversText + '</b></span>'
      + '<span class="bc-total">TOTAL <b>' + totalTxt + '</b></span>'
      + '</div></div>';
  }

  // 3. BOWLING SCORECARD (Matches 15848.jpg — Circular Flag + Maidens + Fall of Wickets Grid!)
  function buildBowlingScorecardHTML(inn, session, innNum) {
    const col = getCols(inn.bowlTeamCode);
    const flag = getFlag(inn.bowlTeamCode);
    const subTitle = (session.matchLabel || (session.format + " INTERNATIONAL")).toUpperCase() + (innNum ? (" · INNINGS " + innNum + " BOWLING") : " · BOWLING");
    const usedBowlers = inn.bowlers.filter((bw) => bw.balls > 0);
    const rows = usedBowlers.length
      ? usedBowlers.map((bw) => {
          const econ = bw.balls > 0 ? (bw.runs / (bw.balls / 6)).toFixed(2) : "0.00";
          return '<tr>'
            + '<td class="bc-name">' + bw.name.toUpperCase() + '</td>'
            + '<td class="bc-num">' + HQ.MatchEngine.fmtOvers(bw.balls) + '</td>'
            + '<td class="bc-num">' + (bw.maidens || 0) + '</td>'
            + '<td class="bc-num">' + bw.runs + '</td>'
            + '<td class="bc-num"><b>' + bw.wickets + '</b></td>'
            + '<td class="bc-num">' + econ + '</td>'
            + '</tr>';
        }).join("")
      : '<tr><td colspan="6" style="text-align:center;color:#cbd5e1;">No overs bowled yet</td></tr>';

    const fow = inn.fow || [];
    const fowOrd = (n) => n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : (n + "th");
    const fowHtml = '<div class="bc-fow-bar">'
      + '<div class="bc-fow-lbl">FALL OF WICKETS</div>'
      + '<div class="bc-fow-grid">'
      + (fow.length ? fow.map((f) => '<div class="bc-fow-item"><span>' + fowOrd(f.wkt) + '</span><b>' + f.score + '</b></div>').join("") : '<span style="font-size:0.7rem;color:#cbd5e1;">No wickets yet</span>')
      + '</div></div>';

    const totalTxt = inn.runs + "-" + inn.wickets + (inn.declared ? "d" : "");
    return '<div class="bc-card" style="--tc1:' + col.primary + ';--tc2:' + col.secondary + ';">'
      + '<div class="bc-head">'
      + '<div class="bc-flag-badge"><img src="' + flag + '" alt="' + inn.bowlTeamCode + '" /></div>'
      + '<div class="bc-head-txt"><div class="bc-team-title">' + inn.bowlTeam.toUpperCase() + '</div>'
      + '<div class="bc-sub-bar">' + subTitle + '</div></div></div>'
      + '<div class="bc-table-wrap"><table class="bc-table">'
      + '<thead><tr><th>BOWLER</th><th class="bc-num">OVERS</th><th class="bc-num">MAIDENS</th><th class="bc-num">RUNS</th><th class="bc-num">WICKETS</th><th class="bc-num">ECON</th></tr></thead>'
      + '<tbody>' + rows + '</tbody></table></div>'
      + fowHtml
      + '<div class="bc-foot">'
      + '<span>EXTRAS <b>' + (inn.extras || 0) + '</b></span>'
      + '<span>OVERS <b>' + inn.oversText + '</b></span>'
      + '<span class="bc-total">TOTAL <b>' + totalTxt + '</b></span>'
      + '</div></div>';
  }

  // 4. MATCH END SUMMARY SCREEN (Matches 15850.jpg — Metallic Summary + Top 4 Bat/Bowl per Team + Result + Player of the Match!)
  function buildMatchSummaryHTML(session) {
    const inns = session.innings || [];
    const buildStrip = (inn, idx) => {
      if (!inn) return "";
      const col = getCols(inn.teamCode);
      const flag = getFlag(inn.teamCode);
      const topBat = [...inn.batters].filter((b) => b.balls > 0 || b.out).sort((a, b) => (b.runs - a.runs) || (a.balls - b.balls)).slice(0, 4);
      const topBowl = [...inn.bowlers].filter((b) => b.balls > 0).sort((a, b) => (b.wickets - a.wickets) || (a.runs - b.runs)).slice(0, 4);
      const maxR = Math.max(4, topBat.length, topBowl.length);
      let rows = "";
      for (let i = 0; i < maxR; i++) {
        const bt = topBat[i], bw = topBowl[i];
        rows += '<tr>'
          + '<td class="bcs-name">' + (bt ? bt.name.toUpperCase() : "") + '</td>'
          + '<td class="bcs-num">' + (bt ? ("<b>" + bt.runs + "</b>") : "") + '</td>'
          + '<td class="bcs-num bcs-dim">' + (bt ? bt.balls : "") + '</td>'
          + '<td class="bcs-name bcs-div">' + (bw ? bw.name.toUpperCase() : "") + '</td>'
          + '<td class="bcs-num">' + (bw ? ("<b>" + bw.wickets + "-" + bw.runs + "</b>") : "") + '</td>'
          + '<td class="bcs-num bcs-dim">' + (bw ? HQ.MatchEngine.fmtOvers(bw.balls) : "") + '</td>'
          + '</tr>';
      }
      return '<div class="bcs-strip" style="--tc1:' + col.primary + ';--tc2:' + col.secondary + ';">'
        + '<div class="bcs-strip-head">'
        + '<div class="bcs-team-l"><img class="flag-circle" src="' + flag + '" alt="' + inn.teamCode + '" style="width:22px;height:22px;" /> <b>' + inn.team.toUpperCase() + (inns.length > 2 ? (" (INN " + (idx + 1) + ")") : "") + '</b></div>'
        + '<div class="bcs-score-r">' + inn.oversText + ' Overs | <b>' + inn.runs + '-' + inn.wickets + (inn.declared ? "d" : "") + '</b></div>'
        + '</div>'
        + '<table class="bcs-table"><tbody>' + rows + '</tbody></table>'
        + '</div>';
    };

    return '<div class="bcs-card">'
      + '<div class="bcs-title">MATCH SUMMARY</div>'
      + inns.map((inn, idx) => buildStrip(inn, idx)).join("")
      + '<div class="bcs-result">' + String(session.summary || "MATCH COMPLETED").toUpperCase() + '</div>'
      + (function () {
          const allSt = (inns || []).flatMap((x) => x.streakEvents || []);
          if (!allSt.length) return "";
          return '<div class="bcs-streaks">' + allSt.map((ev) => '<span class="bcs-st-chip ' + (ev.tier === "SUPER6" ? "s6" : "ht") + '">' + ev.title + ' — ' + ev.playerName + '</span>').join("") + '</div>';
        })()
      + '<div class="bcs-potm"><span>PLAYER OF THE MATCH</span><b>' + String(session.motm || "-").toUpperCase() + '</b></div>'
      + '</div>';
  }

  window.AbristanHQ.BroadcastUI = {
    buildIntroScreenHTML,
    buildBattingScorecardHTML,
    buildBowlingScorecardHTML,
    buildMatchSummaryHTML
  };
})();
