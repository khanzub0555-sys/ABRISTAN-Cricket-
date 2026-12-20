// File: cloud_sync.js (v12 — Free GitHub Private Gist Cloud Sync for Game State & Assets)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  const CFG_KEY = "abristan_gh_cloud_cfg_v1";

  function loadLocalConfig() {
    try {
      const raw = localStorage.getItem(CFG_KEY);
      if (!raw) return { token: "", gistId: "", includeAssets: true, autoSync: false, lastSyncedAt: "" };
      return { token: "", gistId: "", includeAssets: true, autoSync: false, lastSyncedAt: "", ...JSON.parse(raw) };
    } catch {
      return { token: "", gistId: "", includeAssets: true, autoSync: false, lastSyncedAt: "" };
    }
  }

  async function saveConfig(cfg, DB) {
    const clean = {
      token: String(cfg.token || "").trim(),
      gistId: String(cfg.gistId || "").trim(),
      includeAssets: cfg.includeAssets !== false,
      autoSync: !!cfg.autoSync,
      lastSyncedAt: cfg.lastSyncedAt || ""
    };
    try { localStorage.setItem(CFG_KEY, JSON.stringify(clean)); } catch {}
    if (DB && typeof DB.saveCloudConfig === "function") {
      try { await DB.saveCloudConfig(clean); } catch {}
    }
    return clean;
  }

  async function hydrateConfig(DB) {
    const local = loadLocalConfig();
    if (local.token) return local;
    if (DB && typeof DB.getCloudConfig === "function") {
      const idbCfg = await DB.getCloudConfig();
      if (idbCfg && idbCfg.token) {
        try { localStorage.setItem(CFG_KEY, JSON.stringify(idbCfg)); } catch {}
        return idbCfg;
      }
    }
    return local;
  }

  async function pushToGitHub({ state, DB, cfg }) {
    const token = String((cfg && cfg.token) || "").trim();
    if (!token) return { ok: false, error: "GitHub Personal Access Token daalein!" };

    let gistId = String((cfg && cfg.gistId) || "").trim();
    const includeAssets = cfg ? cfg.includeAssets !== false : true;

    const files = {
      "abristan_state.json": {
        content: JSON.stringify({ version: 12, savedAt: Date.now(), state })
      }
    };

    if (includeAssets && DB && typeof DB.getAll === "function") {
      try {
        const allMedia = await DB.getAll();
        const mediaOnly = {};
        let totalChars = 0;
        Object.entries(allMedia).forEach(([k, v]) => {
          if (k === "app_state_master" || k === "cloud_sync_cfg") return;
          if (typeof v === "string" && totalChars + v.length < 7500000) {
            mediaOnly[k] = v;
            totalChars += v.length;
          }
        });
        if (Object.keys(mediaOnly).length > 0) {
          files["abristan_assets.json"] = { content: JSON.stringify(mediaOnly) };
        }
      } catch {}
    }

    const endpoint = gistId
      ? ("https://api.github.com/gists/" + encodeURIComponent(gistId))
      : "https://api.github.com/gists";
    const method = gistId ? "PATCH" : "POST";

    try {
      const resp = await fetch(endpoint, {
        method,
        headers: {
          "Accept": "application/vnd.github+json",
          "Authorization": "Bearer " + token,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          description: "ABRISTAN Cricket HQ — Private Cloud Save (Auto-Managed)",
          public: false,
          files
        })
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        if (resp.status === 404 && gistId) {
          // Saved Gist ID not found; create a fresh secret gist automatically
          return pushToGitHub({ state, DB, cfg: { ...cfg, gistId: "" } });
        }
        return { ok: false, error: (data && data.message) ? ("GitHub Error: " + data.message) : ("HTTP " + resp.status) };
      }

      const nowStr = new Date().toLocaleString();
      const updatedCfg = await saveConfig({
        ...cfg,
        gistId: data.id || gistId,
        lastSyncedAt: nowStr
      }, DB);

      return { ok: true, gistId: updatedCfg.gistId, savedAt: nowStr, htmlUrl: data.html_url || "" };
    } catch (err) {
      return { ok: false, error: "Network / Internet error: " + (err && err.message ? err.message : "Offline") };
    }
  }

  async function readGistFileContent(fileObj, token) {
    if (!fileObj) return null;
    if (!fileObj.truncated && typeof fileObj.content === "string") return fileObj.content;
    if (fileObj.raw_url) {
      const r = await fetch(fileObj.raw_url, {
        headers: token ? { "Authorization": "Bearer " + token } : {}
      });
      if (r.ok) return await r.text();
    }
    return fileObj.content || null;
  }

  async function pullFromGitHub({ DB, cfg }) {
    const token = String((cfg && cfg.token) || "").trim();
    const gistId = String((cfg && cfg.gistId) || "").trim();
    if (!token) return { ok: false, error: "GitHub Token daalein!" };
    if (!gistId) return { ok: false, error: "Pehle Cloud Save karein ya apna Gist ID paste karein!" };

    try {
      const resp = await fetch("https://api.github.com/gists/" + encodeURIComponent(gistId), {
        headers: {
          "Accept": "application/vnd.github+json",
          "Authorization": "Bearer " + token
        }
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        return { ok: false, error: (data && data.message) ? ("GitHub Error: " + data.message) : ("HTTP " + resp.status) };
      }

      const stateFile = data.files && data.files["abristan_state.json"];
      if (!stateFile) return { ok: false, error: "Is Gist me abristan_state.json nahi mila!" };

      const stateRaw = await readGistFileContent(stateFile, token);
      const parsedState = JSON.parse(stateRaw);
      const restoredState = parsedState && parsedState.state ? parsedState.state : parsedState;

      let assetsCount = 0;
      const assetsFile = data.files && data.files["abristan_assets.json"];
      if (assetsFile && DB && typeof DB.save === "function") {
        try {
          const assetsRaw = await readGistFileContent(assetsFile, token);
          const assetsObj = JSON.parse(assetsRaw);
          for (const [k, v] of Object.entries(assetsObj)) {
            await DB.save(k, v);
            assetsCount++;
          }
        } catch {}
      }

      const nowStr = new Date().toLocaleString();
      await saveConfig({ ...cfg, gistId, lastSyncedAt: nowStr }, DB);
      return { ok: true, state: restoredState, assetsCount, savedAt: nowStr };
    } catch (err) {
      return { ok: false, error: "Cloud load failed: " + (err && err.message ? err.message : "Network error") };
    }
  }

  window.AbristanHQ.CloudSync = {
    loadLocalConfig,
    saveConfig,
    hydrateConfig,
    pushToGitHub,
    pullFromGitHub
  };
})();
