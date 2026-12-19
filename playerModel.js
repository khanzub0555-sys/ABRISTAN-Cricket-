// File: js/data/playerModel.js
// ABRISTAN National Squad Model, Jersey Name/Number & Full-Body AI Photo Prompt Builder

window.AbristanHQ = window.AbristanHQ || {};

window.AbristanHQ.createAbristanPlayer = function ({
  id,
  fullName,
  jerseyName,
  jerseyNumber,
  role,
  region,
  battingStyle = "Right-Hand Bat",
  bowlingStyle = "Right-Arm Medium"
}) {
  return {
    id,
    fullName: fullName.trim(),
    jerseyName: (jerseyName || fullName.split(" ").pop()).toUpperCase().trim(),
    jerseyNumber: Number(jerseyNumber) || 1,
    role,
    region,
    battingStyle,
    bowlingStyle,
    photoAssetKey: "player_photo_" + id
  };
};

window.AbristanHQ.DEFAULT_ABRISTAN_SQUAD = [
  window.AbristanHQ.createAbristanPlayer({ id: "ABR01", fullName: "Shaan Khan", jerseyName: "SHAAN", jerseyNumber: 7, role: "Captain / Batter", region: "Samayun", battingStyle: "Right-Hand Bat", bowlingStyle: "Right-Arm Offbreak" }),
  window.AbristanHQ.createAbristanPlayer({ id: "ABR02", fullName: "Zayd Al-Fatah", jerseyName: "ZAYD", jerseyNumber: 10, role: "Opening Batter", region: "Al Nooriz", battingStyle: "Left-Hand Bat", bowlingStyle: "Right-Arm Medium" }),
  window.AbristanHQ.createAbristanPlayer({ id: "ABR03", fullName: "Amaan Samayuni", jerseyName: "AMAAN", jerseyNumber: 18, role: "Top-Order Batter", region: "Samayun", battingStyle: "Right-Hand Bat", bowlingStyle: "Right-Arm Legbreak" }),
  window.AbristanHQ.createAbristanPlayer({ id: "ABR04", fullName: "Tariq Kohistani", jerseyName: "TARIQ", jerseyNumber: 45, role: "All-Rounder", region: "Kohistan", battingStyle: "Right-Hand Bat", bowlingStyle: "Right-Arm Fast" }),
  window.AbristanHQ.createAbristanPlayer({ id: "ABR05", fullName: "Bilal Noori", jerseyName: "BILAL", jerseyNumber: 17, role: "Wicketkeeper", region: "Al Nooriz", battingStyle: "Right-Hand Bat", bowlingStyle: "Wicketkeeper" }),
  window.AbristanHQ.createAbristanPlayer({ id: "ABR06", fullName: "Farhan Paristani", jerseyName: "FARHAN", jerseyNumber: 23, role: "Middle-Order Batter", region: "Paristan", battingStyle: "Left-Hand Bat", bowlingStyle: "Slow Left-Arm Orthodox" }),
  window.AbristanHQ.createAbristanPlayer({ id: "ABR07", fullName: "Rizwan Zanoori", jerseyName: "RIZWAN", jerseyNumber: 33, role: "All-Rounder", region: "Zanooriz", battingStyle: "Right-Hand Bat", bowlingStyle: "Right-Arm Fast-Medium" }),
  window.AbristanHQ.createAbristanPlayer({ id: "ABR08", fullName: "Hamza Qaf", jerseyName: "HAMZA", jerseyNumber: 99, role: "Fast Bowler", region: "Kohistan", battingStyle: "Right-Hand Bat", bowlingStyle: "Right-Arm Express Fast" }),
  window.AbristanHQ.createAbristanPlayer({ id: "ABR09", fullName: "Suleman Saba", jerseyName: "SULEMAN", jerseyNumber: 11, role: "Swing Bowler", region: "Paristan", battingStyle: "Left-Hand Bat", bowlingStyle: "Left-Arm Fast-Medium" }),
  window.AbristanHQ.createAbristanPlayer({ id: "ABR10", fullName: "Danish Zariz", jerseyName: "DANISH", jerseyNumber: 9, role: "Leg Spinner", region: "Zanooriz", battingStyle: "Right-Hand Bat", bowlingStyle: "Right-Arm Legbreak" }),
  window.AbristanHQ.createAbristanPlayer({ id: "ABR11", fullName: "Imran Mohammaddani", jerseyName: "IMRAN", jerseyNumber: 8, role: "Off Spinner", region: "Paristan", battingStyle: "Left-Hand Bat", bowlingStyle: "Right-Arm Offbreak" }),
  window.AbristanHQ.createAbristanPlayer({ id: "ABR12", fullName: "Saif Abriyah", jerseyName: "SAIF", jerseyNumber: 14, role: "Fast Bowler", region: "Samayun", battingStyle: "Right-Hand Bat", bowlingStyle: "Right-Arm Fast" }),
  window.AbristanHQ.createAbristanPlayer({ id: "ABR13", fullName: "Nabeel Zahra", jerseyName: "NABEEL", jerseyNumber: 21, role: "Batter", region: "Al Nooriz", battingStyle: "Right-Hand Bat", bowlingStyle: "Right-Arm Medium" }),
  window.AbristanHQ.createAbristanPlayer({ id: "ABR14", fullName: "Kamran Nidah", jerseyName: "KAMRAN", jerseyNumber: 55, role: "Seam All-Rounder", region: "Kohistan", battingStyle: "Left-Hand Bat", bowlingStyle: "Left-Arm Fast" }),
  window.AbristanHQ.createAbristanPlayer({ id: "ABR15", fullName: "Arslan Bahr", jerseyName: "ARSLAN", jerseyNumber: 12, role: "Wicketkeeper / Batter", region: "Zanooriz", battingStyle: "Right-Hand Bat", bowlingStyle: "Wicketkeeper" })
];

window.AbristanHQ.buildPlayerAIPrompt = function (player, format) {
  const kitDesc = {
    TEST: "classic crisp white Test cricket jersey and trousers with royal blue & gold trim and 'ABRISTAN' crest on the chest",
    ODI: "royal blue and gold international ODI cricket jersey with 'ABRISTAN' printed boldly across the chest and matching blue trousers",
    T20I: "modern dark navy, royal blue, and glowing gold T20I cricket jersey with 'ABRISTAN' printed across the chest"
  }[format] || "royal blue and gold ABRISTAN cricket jersey";

  const roleLower = (player.role || "").toLowerCase();
  const prop = roleLower.includes("bowler") || roleLower.includes("spinner")
    ? "holding a shiny cricket ball in one hand"
    : roleLower.includes("keeper")
      ? "wearing wicketkeeping gloves and holding a cricket helmet under one arm"
      : "holding a premium willow cricket bat";

  return `Full-body studio sports portrait of male international cricketer ${player.fullName} representing ABRISTAN, standing confidently from head to toe with zero cropping, ${prop}, wearing ${kitDesc}, jersey number ${player.jerseyNumber} and jersey name '${player.jerseyName}' visible, cricket spikes, dark stadium spotlight background, sharp 8K sports photography, vertical 3:4 portrait.`;
};
