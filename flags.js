// File: flags.js (v1.01.23 — Lightweight Offline SVG Flags & Broadcast Team Colors — No Emblems)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  const TEAM_COLORS = {
    ABR: { primary: "#0f3d7a", secondary: "#16a34a", accent: "#eab308", text: "#ffffff" },
    IND: { primary: "#0b4f9c", secondary: "#1d4ed8", accent: "#f97316", text: "#ffffff" },
    AUS: { primary: "#0f6e3a", secondary: "#15803d", accent: "#facc15", text: "#ffffff" },
    RSA: { primary: "#0c5c34", secondary: "#166534", accent: "#eab308", text: "#ffffff" },
    ENG: { primary: "#102d5c", secondary: "#1e3a8a", accent: "#dc2626", text: "#ffffff" },
    NZL: { primary: "#111827", secondary: "#1f2937", accent: "#cbd5e1", text: "#ffffff" },
    PAK: { primary: "#0a4f2c", secondary: "#15803d", accent: "#86efac", text: "#ffffff" },
    SRL: { primary: "#0e2a6d", secondary: "#1e3a8a", accent: "#eab308", text: "#ffffff" },
    AFG: { primary: "#0e3b73", secondary: "#1d4ed8", accent: "#dc2626", text: "#ffffff" },
    WIN: { primary: "#6d1424", secondary: "#7f1d1d", accent: "#f59e0b", text: "#ffffff" },
    BAN: { primary: "#0c5238", secondary: "#047857", accent: "#dc2626", text: "#ffffff" },
    IRE: { primary: "#14532d", secondary: "#16a34a", accent: "#f97316", text: "#ffffff" },
    ZIM: { primary: "#991b1b", secondary: "#b91c1c", accent: "#facc15", text: "#ffffff" },
    NED: { primary: "#c2410c", secondary: "#ea580c", accent: "#1d4ed8", text: "#ffffff" },
    SCO: { primary: "#1e3a8a", secondary: "#2563eb", accent: "#93c5fd", text: "#ffffff" },
    USA: { primary: "#1e3a8a", secondary: "#1d4ed8", accent: "#dc2626", text: "#ffffff" },
    NEP: { primary: "#991b1b", secondary: "#1d4ed8", accent: "#f8fafc", text: "#ffffff" },
    NAM: { primary: "#1e3a8a", secondary: "#1d4ed8", accent: "#dc2626", text: "#ffffff" },
    UAE: { primary: "#334155", secondary: "#0f172a", accent: "#dc2626", text: "#ffffff" },
    OMA: { primary: "#b91c1c", secondary: "#dc2626", accent: "#15803d", text: "#ffffff" },
    CAN: { primary: "#b91c1c", secondary: "#dc2626", accent: "#ffffff", text: "#ffffff" },
    PNG: { primary: "#991b1b", secondary: "#111827", accent: "#facc15", text: "#ffffff" },
    UGA: { primary: "#854d0e", secondary: "#111827", accent: "#facc15", text: "#ffffff" },
    KEN: { primary: "#14532d", secondary: "#991b1b", accent: "#111827", text: "#ffffff" },
    HKG: { primary: "#991b1b", secondary: "#b91c1c", accent: "#f8fafc", text: "#ffffff" },
    ACL1: { primary: "#0f3d7a", secondary: "#1e40af", accent: "#facc15", text: "#ffffff" },
    ACL2: { primary: "#0c5c34", secondary: "#16a34a", accent: "#fde047", text: "#ffffff" },
    ACL3: { primary: "#6d1424", secondary: "#9f1239", accent: "#fbbf24", text: "#ffffff" },
    ACL4: { primary: "#334155", secondary: "#475569", accent: "#38bdf8", text: "#ffffff" },
    ACL5: { primary: "#4c1d95", secondary: "#6d28d9", accent: "#facc15", text: "#ffffff" },
    ACL6: { primary: "#0f766e", secondary: "#0d9488", accent: "#fef08a", text: "#ffffff" },
    JER: { primary: "#b91c1c", secondary: "#dc2626", accent: "#facc15", text: "#ffffff" },
    BER: { primary: "#991b1b", secondary: "#b91c1c", accent: "#38bdf8", text: "#ffffff" },
    ITA: { primary: "#1d4ed8", secondary: "#1e40af", accent: "#16a34a", text: "#ffffff" },
    MAS: { primary: "#1e3a8a", secondary: "#b91c1c", accent: "#facc15", text: "#ffffff" },
    KUW: { primary: "#15803d", secondary: "#166534", accent: "#dc2626", text: "#ffffff" },
    SGP: { primary: "#dc2626", secondary: "#b91c1c", accent: "#ffffff", text: "#ffffff" },
    QAT: { primary: "#7f1d38", secondary: "#581c2e", accent: "#ffffff", text: "#ffffff" },
    KSA: { primary: "#065f46", secondary: "#047857", accent: "#ffffff", text: "#ffffff" },
    BAH: { primary: "#b91c1c", secondary: "#991b1b", accent: "#ffffff", text: "#ffffff" },
    THA: { primary: "#1e3a8a", secondary: "#b91c1c", accent: "#ffffff", text: "#ffffff" },
    JPN: { primary: "#1e3a8a", secondary: "#1e40af", accent: "#dc2626", text: "#ffffff" },
    GER: { primary: "#1f2937", secondary: "#b91c1c", accent: "#facc15", text: "#ffffff" },
    ESP: { primary: "#b91c1c", secondary: "#991b1b", accent: "#facc15", text: "#ffffff" },
    DEN: { primary: "#b91c1c", secondary: "#991b1b", accent: "#ffffff", text: "#ffffff" },
    AUT: { primary: "#b91c1c", secondary: "#991b1b", accent: "#ffffff", text: "#ffffff" },
    NGA: { primary: "#15803d", secondary: "#166534", accent: "#ffffff", text: "#ffffff" },
    TAN: { primary: "#0284c7", secondary: "#15803d", accent: "#facc15", text: "#ffffff" },
    RWA: { primary: "#0284c7", secondary: "#15803d", accent: "#facc15", text: "#ffffff" },
    GHA: { primary: "#b91c1c", secondary: "#15803d", accent: "#facc15", text: "#ffffff" },
    BWA: { primary: "#0284c7", secondary: "#0369a1", accent: "#111827", text: "#ffffff" },
    CAY: { primary: "#1e3a8a", secondary: "#1d4ed8", accent: "#dc2626", text: "#ffffff" },
    ARG: { primary: "#0284c7", secondary: "#38bdf8", accent: "#facc15", text: "#ffffff" },
    BRA: { primary: "#15803d", secondary: "#166534", accent: "#facc15", text: "#ffffff" },
    VAN: { primary: "#15803d", secondary: "#b91c1c", accent: "#facc15", text: "#ffffff" },
    FIJ: { primary: "#0284c7", secondary: "#0369a1", accent: "#dc2626", text: "#ffffff" }
  };

  function makeSvgDataUrl(body) {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">' + body + '</svg>';
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  const RAW_FLAGS = {
    ABR: '<rect width="60" height="60" fill="#0d472b"/><rect y="0" width="60" height="16" fill="#0b3a73"/><rect y="44" width="60" height="16" fill="#0b3a73"/><rect y="15" width="60" height="3" fill="#eab308"/><rect y="42" width="60" height="3" fill="#eab308"/><circle cx="29" cy="30" r="8" fill="#facc15"/><circle cx="32.2" cy="30" r="6.8" fill="#0d472b"/><circle cx="37.5" cy="30" r="2.2" fill="#facc15"/>',
    IND: '<rect width="60" height="20" fill="#ff9933"/><rect y="20" width="60" height="20" fill="#ffffff"/><rect y="40" width="60" height="20" fill="#138808"/><circle cx="30" cy="30" r="6.5" fill="none" stroke="#000080" stroke-width="1.8"/><circle cx="30" cy="30" r="1.5" fill="#000080"/>',
    AUS: '<rect width="60" height="60" fill="#00008b"/><rect width="28" height="24" fill="#012169"/><path d="M0 0L28 24M28 0L0 24" stroke="#fff" stroke-width="4"/><path d="M0 0L28 24M28 0L0 24" stroke="#c8102e" stroke-width="1.8"/><path d="M14 0V24M0 12H28" stroke="#fff" stroke-width="6"/><path d="M14 0V24M0 12H28" stroke="#c8102e" stroke-width="3"/><circle cx="44" cy="18" r="2.1" fill="#fff"/><circle cx="48" cy="30" r="2.1" fill="#fff"/><circle cx="40" cy="34" r="2.1" fill="#fff"/><circle cx="44" cy="45" r="2.5" fill="#fff"/><circle cx="16" cy="44" r="4" fill="#fff"/>',
    RSA: '<rect width="60" height="20" fill="#e03c31"/><rect y="20" width="60" height="20" fill="#ffffff"/><rect y="40" width="60" height="20" fill="#001489"/><path d="M0 0L26 30L0 60Z" fill="#000"/><path d="M0 0L20 22H60V38H20L0 60V50L14 35L14 25L0 10Z" fill="#007749"/><path d="M0 9L18 30L0 51" fill="none" stroke="#ffb81c" stroke-width="3"/>',
    ENG: '<rect width="60" height="60" fill="#ffffff"/><path d="M30 0V60M0 30H60" stroke="#cf142b" stroke-width="11"/>',
    NZL: '<rect width="60" height="60" fill="#00247d"/><rect width="28" height="24" fill="#012169"/><path d="M0 0L28 24M28 0L0 24" stroke="#fff" stroke-width="4"/><path d="M0 0L28 24M28 0L0 24" stroke="#cc142b" stroke-width="1.8"/><path d="M14 0V24M0 12H28" stroke="#fff" stroke-width="6"/><path d="M14 0V24M0 12H28" stroke="#cc142b" stroke-width="3"/><circle cx="45" cy="18" r="2.7" fill="#cc142b" stroke="#fff" stroke-width="0.9"/><circle cx="51" cy="30" r="2.7" fill="#cc142b" stroke="#fff" stroke-width="0.9"/><circle cx="45" cy="44" r="3" fill="#cc142b" stroke="#fff" stroke-width="0.9"/><circle cx="38" cy="29" r="2.4" fill="#cc142b" stroke="#fff" stroke-width="0.9"/>',
    PAK: '<rect width="60" height="60" fill="#01411c"/><rect width="16" height="60" fill="#ffffff"/><circle cx="38" cy="30" r="10.5" fill="#fff"/><circle cx="41.5" cy="27.2" r="9.2" fill="#01411c"/><circle cx="44" cy="24" r="2.8" fill="#fff"/>',
    SRL: '<rect width="60" height="60" fill="#ffbe29"/><rect x="4" y="4" width="10" height="52" fill="#00534e"/><rect x="14" y="4" width="10" height="52" fill="#eb7400"/><rect x="27" y="4" width="29" height="52" fill="#8d153a"/><circle cx="41.5" cy="30" r="8" fill="#ffbe29"/>',
    AFG: '<rect width="20" height="60" fill="#000"/><rect x="20" width="20" height="60" fill="#bf0000"/><rect x="40" width="20" height="60" fill="#009900"/><circle cx="30" cy="30" r="7" fill="none" stroke="#fff" stroke-width="1.8"/>',
    WIN: '<rect width="60" height="60" fill="#7f1d1d"/><circle cx="30" cy="30" r="16" fill="none" stroke="#facc15" stroke-width="2.5"/><path d="M22 40Q30 22 38 40" stroke="#facc15" stroke-width="3" fill="none"/><circle cx="30" cy="22" r="5" fill="#facc15"/>',
    BAN: '<rect width="60" height="60" fill="#006a4e"/><circle cx="27" cy="30" r="13" fill="#f42a41"/>',
    IRE: '<rect width="20" height="60" fill="#169b62"/><rect x="20" width="20" height="60" fill="#fff"/><rect x="40" width="20" height="60" fill="#ff883e"/>',
    ZIM: '<rect width="60" height="8.5" fill="#006400"/><rect y="8.5" width="60" height="8.5" fill="#ffd200"/><rect y="17" width="60" height="8.5" fill="#d40000"/><rect y="25.5" width="60" height="9" fill="#000"/><rect y="34.5" width="60" height="8.5" fill="#d40000"/><rect y="43" width="60" height="8.5" fill="#ffd200"/><rect y="51.5" width="60" height="8.5" fill="#006400"/><polygon points="0,0 24,30 0,60" fill="#fff" stroke="#000" stroke-width="2"/><circle cx="8" cy="30" r="4" fill="#d40000"/>',
    NED: '<rect width="60" height="20" fill="#ae1c28"/><rect y="20" width="60" height="20" fill="#fff"/><rect y="40" width="60" height="20" fill="#21468b"/>',
    SCO: '<rect width="60" height="60" fill="#005eb8"/><path d="M0 0L60 60M60 0L0 60" stroke="#fff" stroke-width="10"/>',
    USA: '<rect width="60" height="60" fill="#fff"/><rect y="0" width="60" height="6" fill="#b22234"/><rect y="12" width="60" height="6" fill="#b22234"/><rect y="24" width="60" height="6" fill="#b22234"/><rect y="36" width="60" height="6" fill="#b22234"/><rect y="48" width="60" height="6" fill="#b22234"/><rect width="28" height="30" fill="#3c3b6e"/><circle cx="14" cy="15" r="5" fill="#fff" opacity="0.85"/>',
    NEP: '<rect width="60" height="60" fill="#003893"/><polygon points="6,4 44,24 22,24 48,54 6,54" fill="#dc143c" stroke="#fff" stroke-width="2"/><circle cx="18" cy="40" r="5" fill="#fff"/>',
    NAM: '<rect width="60" height="60" fill="#003580"/><polygon points="0,60 60,0 60,60" fill="#009543"/><path d="M0 60L60 0" stroke="#fff" stroke-width="14"/><path d="M0 60L60 0" stroke="#d21034" stroke-width="8"/><circle cx="16" cy="16" r="6" fill="#ffce00"/>',
    UAE: '<rect x="16" y="0" width="44" height="20" fill="#00732f"/><rect x="16" y="20" width="44" height="20" fill="#fff"/><rect x="16" y="40" width="44" height="20" fill="#000"/><rect width="16" height="60" fill="#ff0000"/>',
    OMA: '<rect x="16" y="0" width="44" height="20" fill="#fff"/><rect x="16" y="20" width="44" height="20" fill="#db161b"/><rect x="16" y="40" width="44" height="20" fill="#008000"/><rect width="16" height="60" fill="#db161b"/>',
    CAN: '<rect width="15" height="60" fill="#ff0000"/><rect x="15" width="30" height="60" fill="#fff"/><rect x="45" width="15" height="60" fill="#ff0000"/><polygon points="30,15 35,28 43,26 36,34 39,43 30,38 21,43 24,34 17,26 25,28" fill="#ff0000"/>',
    PNG: '<polygon points="0,0 60,0 60,60" fill="#ce1126"/><polygon points="0,0 0,60 60,60" fill="#000"/><circle cx="18" cy="40" r="2.2" fill="#fff"/><circle cx="24" cy="46" r="2.2" fill="#fff"/><circle cx="14" cy="47" r="2" fill="#fff"/><circle cx="42" cy="20" r="6.5" fill="#fcd116"/>',
    UGA: '<rect y="0" width="60" height="10" fill="#000"/><rect y="10" width="60" height="10" fill="#fcdc04"/><rect y="20" width="60" height="10" fill="#d90000"/><rect y="30" width="60" height="10" fill="#000"/><rect y="40" width="60" height="10" fill="#fcdc04"/><rect y="50" width="60" height="10" fill="#d90000"/><circle cx="30" cy="30" r="9" fill="#fff"/><circle cx="30" cy="30" r="4" fill="#000"/>',
    KEN: '<rect y="0" width="60" height="17" fill="#000"/><rect y="17" width="60" height="4" fill="#fff"/><rect y="21" width="60" height="18" fill="#bb0000"/><rect y="39" width="60" height="4" fill="#fff"/><rect y="43" width="60" height="17" fill="#006600"/><ellipse cx="30" cy="30" rx="6" ry="11" fill="#bb0000" stroke="#fff" stroke-width="1.5"/>',
    HKG: '<rect width="60" height="60" fill="#de2910"/><circle cx="30" cy="30" r="10" fill="none" stroke="#fff" stroke-width="3"/><circle cx="30" cy="30" r="3.5" fill="#fff"/>',
    ACL1: '<rect width="60" height="60" fill="#0f3d7a"/><rect y="24" width="60" height="12" fill="#eab308"/><text x="30" y="34" font-size="11" font-weight="bold" text-anchor="middle" fill="#09111d">SM</text>',
    ACL2: '<rect width="60" height="60" fill="#0c5c34"/><rect y="24" width="60" height="12" fill="#fde047"/><text x="30" y="34" font-size="11" font-weight="bold" text-anchor="middle" fill="#09111d">AB</text>',
    ACL3: '<rect width="60" height="60" fill="#6d1424"/><rect y="24" width="60" height="12" fill="#fbbf24"/><text x="30" y="34" font-size="11" font-weight="bold" text-anchor="middle" fill="#09111d">PR</text>',
    ACL4: '<rect width="60" height="60" fill="#334155"/><rect y="24" width="60" height="12" fill="#38bdf8"/><text x="30" y="34" font-size="11" font-weight="bold" text-anchor="middle" fill="#09111d">KH</text>',
    ACL5: '<rect width="60" height="60" fill="#4c1d95"/><rect y="24" width="60" height="12" fill="#facc15"/><text x="30" y="34" font-size="11" font-weight="bold" text-anchor="middle" fill="#09111d">AN</text>',
    ACL6: '<rect width="60" height="60" fill="#0f766e"/><rect y="24" width="60" height="12" fill="#fef08a"/><text x="30" y="34" font-size="11" font-weight="bold" text-anchor="middle" fill="#09111d">ZN</text>',
    JER: '<rect width="60" height="60" fill="#ffffff"/><path d="M0 0L60 60M60 0L0 60" stroke="#cf142b" stroke-width="10"/><circle cx="30" cy="14" r="5" fill="#facc15"/>',
    BER: '<rect width="60" height="60" fill="#cf142b"/><rect width="28" height="24" fill="#012169"/><path d="M0 0L28 24M28 0L0 24" stroke="#fff" stroke-width="3.5"/><path d="M14 0V24M0 12H28" stroke="#cf142b" stroke-width="3"/><circle cx="44" cy="36" r="8" fill="#fff" stroke="#16a34a" stroke-width="2"/>',
    ITA: '<rect width="20" height="60" fill="#009246"/><rect x="20" width="20" height="60" fill="#ffffff"/><rect x="40" width="20" height="60" fill="#ce2b37"/>',
    MAS: '<rect width="60" height="60" fill="#fff"/><rect y="0" width="60" height="6" fill="#cc0001"/><rect y="12" width="60" height="6" fill="#cc0001"/><rect y="24" width="60" height="6" fill="#cc0001"/><rect y="36" width="60" height="6" fill="#cc0001"/><rect y="48" width="60" height="6" fill="#cc0001"/><rect width="30" height="30" fill="#010066"/><circle cx="14" cy="15" r="7" fill="#ffcc00"/><circle cx="17" cy="15" r="5.5" fill="#010066"/>',
    KUW: '<rect width="60" height="20" fill="#007a3d"/><rect y="20" width="60" height="20" fill="#ffffff"/><rect y="40" width="60" height="20" fill="#ce1126"/><polygon points="0,0 18,18 18,42 0,60" fill="#000000"/>',
    SGP: '<rect width="60" height="30" fill="#ef3340"/><rect y="30" width="60" height="30" fill="#ffffff"/><circle cx="18" cy="15" r="7" fill="#fff"/><circle cx="21" cy="15" r="6" fill="#ef3340"/><circle cx="26" cy="15" r="2" fill="#fff"/>',
    QAT: '<rect width="60" height="60" fill="#8d1b3d"/><polygon points="0,0 20,0 26,6 20,12 26,18 20,24 26,30 20,36 26,42 20,48 26,54 20,60 0,60" fill="#ffffff"/>',
    KSA: '<rect width="60" height="60" fill="#006c35"/><rect x="12" y="24" width="36" height="5" rx="2" fill="#ffffff"/><rect x="16" y="34" width="28" height="3" rx="1" fill="#ffffff"/>',
    BAH: '<rect width="60" height="60" fill="#ce1126"/><polygon points="0,0 18,0 26,10 18,20 26,30 18,40 26,50 18,60 0,60" fill="#ffffff"/>',
    THA: '<rect width="60" height="10" fill="#a51931"/><rect y="10" width="60" height="10" fill="#ffffff"/><rect y="20" width="60" height="20" fill="#2d2a4a"/><rect y="40" width="60" height="10" fill="#ffffff"/><rect y="50" width="60" height="10" fill="#a51931"/>',
    JPN: '<rect width="60" height="60" fill="#ffffff"/><circle cx="30" cy="30" r="14" fill="#bc002d"/>',
    GER: '<rect width="60" height="20" fill="#000000"/><rect y="20" width="60" height="20" fill="#dd0000"/><rect y="40" width="60" height="20" fill="#ffce00"/>',
    ESP: '<rect width="60" height="15" fill="#aa151b"/><rect y="15" width="60" height="30" fill="#f1bf00"/><rect y="45" width="60" height="15" fill="#aa151b"/><circle cx="22" cy="30" r="5.5" fill="#aa151b"/>',
    DEN: '<rect width="60" height="60" fill="#c60c30"/><path d="M22 0V60M0 30H60" stroke="#ffffff" stroke-width="9"/>',
    AUT: '<rect width="60" height="20" fill="#ed2939"/><rect y="20" width="60" height="20" fill="#ffffff"/><rect y="40" width="60" height="20" fill="#ed2939"/>',
    NGA: '<rect width="20" height="60" fill="#008751"/><rect x="20" width="20" height="60" fill="#ffffff"/><rect x="40" width="20" height="60" fill="#008751"/>',
    TAN: '<polygon points="0,0 60,0 0,60" fill="#1eb53a"/><polygon points="60,0 60,60 0,60" fill="#00a3dd"/><path d="M0 60L60 0" stroke="#fcd116" stroke-width="15"/><path d="M0 60L60 0" stroke="#000000" stroke-width="9"/>',
    RWA: '<rect width="60" height="30" fill="#00a1de"/><rect y="30" width="60" height="15" fill="#fad201"/><rect y="45" width="60" height="15" fill="#20603d"/><circle cx="44" cy="14" r="6" fill="#fad201"/>',
    GHA: '<rect width="60" height="20" fill="#ce1126"/><rect y="20" width="60" height="20" fill="#fcd116"/><rect y="40" width="60" height="20" fill="#006b3f"/><polygon points="30,22 33,31 38,31 34,35 35,40 30,37 25,40 26,35 22,31 27,31" fill="#000000"/>',
    BWA: '<rect width="60" height="60" fill="#75aadb"/><rect y="20" width="60" height="20" fill="#ffffff"/><rect y="23" width="60" height="14" fill="#000000"/>',
    CAY: '<rect width="60" height="60" fill="#00247d"/><rect width="28" height="24" fill="#012169"/><path d="M0 0L28 24M28 0L0 24" stroke="#fff" stroke-width="3.5"/><path d="M14 0V24M0 12H28" stroke="#cf142b" stroke-width="3"/><circle cx="44" cy="36" r="7.5" fill="#facc15" stroke="#15803d" stroke-width="2"/>',
    ARG: '<rect width="60" height="20" fill="#74acdf"/><rect y="20" width="60" height="20" fill="#ffffff"/><rect y="40" width="60" height="20" fill="#74acdf"/><circle cx="30" cy="30" r="6.5" fill="#f6b40e"/>',
    BRA: '<rect width="60" height="60" fill="#009c3b"/><polygon points="30,8 54,30 30,52 6,30" fill="#ffdf00"/><circle cx="30" cy="30" r="10" fill="#002776"/>',
    VAN: '<rect width="60" height="30" fill="#d21034"/><rect y="30" width="60" height="30" fill="#009543"/><polygon points="0,0 26,30 0,60" fill="#000000"/><path d="M0 0L26 30H60M0 60L26 30" fill="none" stroke="#fdce12" stroke-width="5"/>',
    FIJ: '<rect width="60" height="60" fill="#68bfe5"/><rect width="28" height="24" fill="#012169"/><path d="M0 0L28 24M28 0L0 24" stroke="#fff" stroke-width="3.5"/><path d="M14 0V24M0 12H28" stroke="#cf142b" stroke-width="3"/><rect x="38" y="28" width="12" height="16" rx="3" fill="#ffffff" stroke="#cf142b" stroke-width="2"/>'
  };

  const CACHE = {};
  let uploadedAbrFlag = null;

  function setUploadedAbrFlag(dataUrl) {
    uploadedAbrFlag = dataUrl || null;
  }

  function getFlagUrl(code) {
    const c = String(code || "ABR").toUpperCase();
    if (c === "ABR" && uploadedAbrFlag) return uploadedAbrFlag;
    if (!CACHE[c]) {
      const body = RAW_FLAGS[c] || '<rect width="60" height="60" fill="#1e3a8a"/><text x="30" y="35" font-size="14" font-weight="bold" text-anchor="middle" fill="#fff">' + c.slice(0, 3) + '</text>';
      CACHE[c] = makeSvgDataUrl(body);
    }
    return CACHE[c];
  }

  function getTeamColors(code) {
    const c = String(code || "ABR").toUpperCase();
    return TEAM_COLORS[c] || TEAM_COLORS.ABR;
  }

  function flagImgHTML(code, size, extraClass) {
    const sz = size || 22;
    const cls = extraClass ? (" " + extraClass) : "";
    return '<img class="flag-circle' + cls + '" src="' + getFlagUrl(code) + '" alt="' + code + '" width="' + sz + '" height="' + sz + '" style="width:' + sz + 'px;height:' + sz + 'px;" />';
  }

  window.AbristanHQ.Flags = {
    TEAM_COLORS,
    setUploadedAbrFlag,
    getFlagUrl,
    getTeamColors,
    flagImgHTML
  };
})();
