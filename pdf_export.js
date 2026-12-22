// File: pdf_export.js (v1.01.16 — Zero-Dependency Offline PDF 1.4 Generator for Squad & Stadiums)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  // Sanitize to printable Latin-1 / ASCII and escape PDF string literals
  function pdfText(str) {
    const clean = String(str === null || str === undefined ? "" : str)
      .replace(/[\u2013\u2014]/g, "-")
      .replace(/\u00b7/g, "-")
      .replace(/[^\x20-\x7E]/g, " ")
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)");
    return clean;
  }

  function clipText(str, maxChars) {
    const s = String(str === null || str === undefined ? "" : str).trim();
    if (!s) return "-";
    return s.length > maxChars ? s.slice(0, maxChars - 2) + ".." : s;
  }

  // Convert hex "#RRGGBB" to PDF RGB floats "r g b"
  function rgb(hex) {
    const h = hex.replace("#", "");
    const r = (parseInt(h.slice(0, 2), 16) / 255).toFixed(3);
    const g = (parseInt(h.slice(2, 4), 16) / 255).toFixed(3);
    const b = (parseInt(h.slice(4, 6), 16) / 255).toFixed(3);
    return `${r} ${g} ${b}`;
  }

  // Build valid binary PDF 1.4 from array of page content streams (A4 Landscape: 842 x 595 pt)
  function compilePDF(pageStreams, pageW, pageH) {
    const objects = [];
    const addObj = (body) => {
      objects.push(body);
      return objects.length; // 1-based object number
    };

    const fontRegId = addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
    const fontBoldId = addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");

    // Placeholder for Pages tree (will assign after creating page objects)
    const pagesTreeId = addObj("");
    const pageIds = [];

    pageStreams.forEach((streamText) => {
      const contentId = addObj(
        `<< /Length ${streamText.length} >>\nstream\n${streamText}\nendstream`
      );
      const pageId = addObj(
        `<< /Type /Page /Parent ${pagesTreeId} 0 R /MediaBox [0 0 ${pageW} ${pageH}] ` +
        `/Resources << /Font << /F1 ${fontRegId} 0 R /F2 ${fontBoldId} 0 R >> >> ` +
        `/Contents ${contentId} 0 R >>`
      );
      pageIds.push(pageId);
    });

    objects[pagesTreeId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;
    const catalogId = addObj(`<< /Type /Catalog /Pages ${pagesTreeId} 0 R >>`);

    let pdf = "%PDF-1.4\n";
    const offsets = [0];
    objects.forEach((obj, idx) => {
      offsets.push(pdf.length);
      pdf += `${idx + 1} 0 obj\n${obj}\nendobj\n`;
    });

    const xrefStart = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n`;
    pdf += "0000000000 65535 f \n";
    for (let i = 1; i <= objects.length; i++) {
      pdf += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
    return pdf;
  }

  function downloadPDFString(pdfStr, filename) {
    const bytes = new Uint8Array(pdfStr.length);
    for (let i = 0; i < pdfStr.length; i++) bytes[i] = pdfStr.charCodeAt(i) & 0xff;
    const blob = new Blob([bytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1500);
  }

  // Drawing primitives helper for a page (top-down y coordinate system converted to PDF bottom-up)
  function createPageCanvas(W, H) {
    const cmds = [];
    const fy = (y) => (H - y).toFixed(2);
    return {
      rect(x, y, w, h, fillHex, strokeHex, lineWidth) {
        cmds.push("q");
        if (fillHex) cmds.push(`${rgb(fillHex)} rg`);
        if (strokeHex) cmds.push(`${rgb(strokeHex)} RG ${lineWidth || 0.6} w`);
        cmds.push(`${x.toFixed(2)} ${(H - y - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re`);
        cmds.push(fillHex && strokeHex ? "B" : fillHex ? "f" : "S");
        cmds.push("Q");
      },
      line(x1, y1, x2, y2, strokeHex, lineWidth) {
        cmds.push(`q ${rgb(strokeHex)} RG ${lineWidth || 0.6} w ${x1.toFixed(2)} ${fy(y1)} m ${x2.toFixed(2)} ${fy(y2)} l S Q`);
      },
      text(str, x, y, size, bold, colorHex) {
        cmds.push(
          `BT /${bold ? "F2" : "F1"} ${size} Tf ${rgb(colorHex || "#1E293B")} rg ` +
          `1 0 0 1 ${x.toFixed(2)} ${fy(y)} Tm (${pdfText(str)}) Tj ET`
        );
      },
      build() { return cmds.join("\n"); }
    };
  }

  window.AbristanHQ.PDFExporter = {
    exportSquadPDF({ countryName, countryCode, formatLabel, players }) {
      const W = 842, H = 595, M = 28;
      const list = Array.isArray(players) ? players : [];
      const dateStr = new Date().toISOString().slice(0, 10);

      // Compute Squad Overview Stats
      const countRole = (matchFn) => list.filter((p) => matchFn((p.role || "").toLowerCase())).length;
      const batsmen = countRole((r) => r.includes("bat") && !r.includes("all"));
      const keepers = countRole((r) => r.includes("keep") || r.includes("wk"));
      const batAR   = countRole((r) => r.includes("batting all"));
      const bowlAR  = countRole((r) => (r.includes("bowling all") || (r.includes("all") && !r.includes("batting all"))));
      const fastB   = countRole((r) => r.includes("fast") || r.includes("pace") || r.includes("swing"));
      const spinB   = countRole((r) => r.includes("spin"));
      const lhb     = list.filter((p) => p.battingHand === "LHB").length;
      const rhb     = list.length - lhb;

      const cols = [
        { label: "Sr.",           w: 28,  max: 3  },
        { label: "Player Name",   w: 118, max: 20 },
        { label: "Age",           w: 32,  max: 4  },
        { label: "Jersey",        w: 42,  max: 6  },
        { label: "Primary Role",  w: 106, max: 19 },
        { label: "Bat",           w: 34,  max: 4  },
        { label: "Bowling Style", w: 128, max: 23 },
        { label: "Bat Sk",        w: 40,  max: 5  },
        { label: "Bwl Sk",        w: 42,  max: 5  },
        { label: "City",          w: 78,  max: 14 },
        { label: "Region",        w: 74,  max: 13 },
        { label: "Formats",       w: 64,  max: 11 }
      ];

      const rowH = 22;
      const pages = [];
      let idx = 0;

      while (idx < list.length || pages.length === 0) {
        const isFirst = pages.length === 0;
        const p = createPageCanvas(W, H);
        let y = M;

        if (isFirst) {
          // Header Banner
          p.rect(M, y, W - 2 * M, 60, "#1B2A4A", null);
          p.rect(M, y + 57, W - 2 * M, 3, "#D4A017", null);
          p.text("OFFICIAL TEAM SHEET", M + 14, y + 18, 9, true, "#FACC15");
          p.text(`${countryName.toUpperCase()} CRICKET HQ`, M + 14, y + 40, 18, true, "#FFFFFF");
          p.text(`Squad Roster (${formatLabel}) - ${list.length} Players`, W - M - 230, y + 26, 11, true, "#FFFFFF");
          p.text(`Exported: ${dateStr}`, W - M - 230, y + 44, 9, false, "#CBD5E1");
          y += 72;

          // Squad Overview KPI Strip
          const kpis = [
            ["Total Squad", String(list.length)],
            ["Batsmen", String(batsmen)],
            ["Wicketkeepers", String(keepers)],
            ["Bat Allrounders", String(batAR)],
            ["Bowl Allrounders", String(bowlAR)],
            ["Fast Bowlers", String(fastB)],
            ["Spin Bowlers", String(spinB)],
            ["LHB / RHB", `${lhb} / ${rhb}`]
          ];
          const kW = (W - 2 * M) / kpis.length;
          kpis.forEach(([lbl, val], ki) => {
            const kx = M + ki * kW;
            p.rect(kx, y, kW - 4, 16, "#2C4068", "#CBD5E1", 0.5);
            p.rect(kx, y + 16, kW - 4, 22, "#FBF4DC", "#CBD5E1", 0.5);
            p.text(lbl, kx + 5, y + 11, 7.5, true, "#FFFFFF");
            p.text(val, kx + 8, y + 31, 11, true, "#1B2A4A");
          });
          y += 50;
        } else {
          p.rect(M, y, W - 2 * M, 28, "#1B2A4A", null);
          p.text(`${countryName.toUpperCase()} CRICKET HQ - SQUAD ROSTER (${formatLabel}) (Cont.)`, M + 12, y + 18, 11, true, "#FFFFFF");
          y += 38;
        }

        // Table Header Row
        let cx = M;
        cols.forEach((col) => {
          p.rect(cx, y, col.w, 22, "#1B2A4A", "#CBD5E1", 0.5);
          p.text(col.label, cx + 4, y + 14, 8.2, true, "#FFFFFF");
          cx += col.w;
        });
        y += 22;

        // Data Rows
        const maxRowsY = H - 44;
        if (list.length === 0) {
          p.rect(M, y, W - 2 * M, 28, "#F8FAFC", "#CBD5E1", 0.5);
          p.text("No players in this squad yet.", M + 12, y + 18, 9.5, false, "#64748B");
          idx = 1;
        } else {
          while (idx < list.length && y + rowH <= maxRowsY) {
            const pl = list[idx];
            const fill = idx % 2 === 1 ? "#F4F6FA" : "#FFFFFF";
            const fmts = pl.formats
              ? ["TEST", "ODI", "T20I"].filter((f) => pl.formats[f]).map((f) => f === "T20I" ? "T20" : f).join("/")
              : "ALL";
            const vals = [
              String(idx + 1),
              pl.fullName || "-",
              pl.age ? String(pl.age) : "-",
              pl.jerseyNumber ? `#${pl.jerseyNumber}` : "-",
              pl.role || "-",
              pl.battingHand || "RHB",
              pl.bowlingStyle || "None (Non-Bowler)",
              pl.batSkill ? String(pl.batSkill) : "-",
              pl.bowlSkill ? String(pl.bowlSkill) : "-",
              pl.city || "-",
              pl.region || "-",
              fmts || "-"
            ];
            cx = M;
            cols.forEach((col, ci) => {
              p.rect(cx, y, col.w, rowH, fill, "#CBD5E1", 0.45);
              p.text(clipText(vals[ci], col.max), cx + 4, y + 14, 8, ci === 1 || ci === 0, ci === 1 ? "#0F172A" : "#334155");
              cx += col.w;
            });
            y += rowH;
            idx++;
          }
        }

        pages.push(p);
      }

      // Add footers with total page count
      const totalPages = pages.length;
      const streams = pages.map((p, pi) => {
        p.line(M, H - 28, W - M, H - 28, "#CBD5E1", 0.6);
        p.text(`${countryName} Cricket Board - Official Player Squad Roster`, M, H - 15, 8, false, "#64748B");
        p.text(`Page ${pi + 1} of ${totalPages}`, W - M - 58, H - 15, 8, true, "#1B2A4A");
        return p.build();
      });

      const pdfStr = compilePDF(streams, W, H);
      const safeName = `${countryCode}_${formatLabel}_Squad_Roster.pdf`.replace(/[^A-Za-z0-9_.-]/g, "_");
      downloadPDFString(pdfStr, safeName);
      return safeName;
    },

    exportStadiumsPDF({ countryName, countryCode, stadiums }) {
      const W = 842, H = 595, M = 28;
      const list = Array.isArray(stadiums) ? stadiums : [];
      const dateStr = new Date().toISOString().slice(0, 10);

      const cols = [
        { label: "Sr.",          w: 28,  max: 3  },
        { label: "Region",       w: 82,  max: 14 },
        { label: "City",         w: 96,  max: 17 },
        { label: "Stadium Name", w: 230, max: 42 },
        { label: "Rank",         w: 54,  max: 9  },
        { label: "Capacity",     w: 88,  max: 16 },
        { label: "Pitch & Role", w: 148, max: 28 },
        { label: "B/P/S/Sw",     w: 60,  max: 11 }
      ];

      const rowH = 24;
      const pages = [];
      let idx = 0;

      while (idx < list.length || pages.length === 0) {
        const isFirst = pages.length === 0;
        const p = createPageCanvas(W, H);
        let y = M;

        if (isFirst) {
          p.rect(M, y, W - 2 * M, 54, "#1B2A4A", null);
          p.rect(M, y + 51, W - 2 * M, 3, "#D4A017", null);
          p.text("OFFICIAL VENUES DIRECTORY", M + 14, y + 17, 9, true, "#FACC15");
          p.text(`${countryName.toUpperCase()} CRICKET STADIUMS (${list.length} VENUES)`, M + 14, y + 38, 16, true, "#FFFFFF");
          p.text(`Exported: ${dateStr}`, W - M - 120, y + 36, 9, false, "#CBD5E1");
          y += 66;
        } else {
          p.rect(M, y, W - 2 * M, 28, "#1B2A4A", null);
          p.text(`${countryName.toUpperCase()} STADIUMS DIRECTORY (Cont.)`, M + 12, y + 18, 11, true, "#FFFFFF");
          y += 38;
        }

        let cx = M;
        cols.forEach((col) => {
          p.rect(cx, y, col.w, 22, "#1B2A4A", "#CBD5E1", 0.5);
          p.text(col.label, cx + 4, y + 14, 8.2, true, "#FFFFFF");
          cx += col.w;
        });
        y += 22;

        const maxRowsY = H - 44;
        while (idx < list.length && y + rowH <= maxRowsY) {
          const st = list[idx];
          const fill = idx % 2 === 1 ? "#F4F6FA" : "#FFFFFF";
          const rankTxt = st.rankLabel || (st.rank ? `#${st.rank}` : "-");
          const pRat = st.pitch ? `${st.pitch.batting}/${st.pitch.pace}/${st.pitch.spin}/${st.pitch.swing}` : "-";
          const vals = [
            String(idx + 1),
            st.region || "-",
            st.city || "-",
            st.name || "-",
            rankTxt,
            st.capacity || "-",
            st.pitchSummary || "-",
            pRat
          ];
          cx = M;
          cols.forEach((col, ci) => {
            p.rect(cx, y, col.w, rowH, fill, "#CBD5E1", 0.45);
            p.text(clipText(vals[ci], col.max), cx + 4, y + 15, 8, ci === 3 || ci === 0, ci === 3 ? "#0F172A" : "#334155");
            cx += col.w;
          });
          y += rowH;
          idx++;
        }
        pages.push(p);
      }

      const totalPages = pages.length;
      const streams = pages.map((p, pi) => {
        p.line(M, H - 28, W - M, H - 28, "#CBD5E1", 0.6);
        p.text(`${countryName} Cricket Board - Official Venues Directory`, M, H - 15, 8, false, "#64748B");
        p.text(`Page ${pi + 1} of ${totalPages}`, W - M - 58, H - 15, 8, true, "#1B2A4A");
        return p.build();
      });

      const pdfStr = compilePDF(streams, W, H);
      const safeName = `${countryCode}_Official_Stadiums_Directory.pdf`.replace(/[^A-Za-z0-9_.-]/g, "_");
      downloadPDFString(pdfStr, safeName);
      return safeName;
    }
  };
})();
