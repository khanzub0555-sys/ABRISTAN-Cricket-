// File: asset_db.js (v1.01.23 — Lightweight 7-Slot Media Engine: 1 Flag, 1 Bat, 1 Ball, 1 Helmet, 3 Jerseys)
window.AbristanHQ = window.AbristanHQ || {};

(function () {
  const DB_NAME = "AbristanCricketAssetsDB";
  const STORE_NAME = "media_assets";
  const memFallback = {};

  function openDB() {
    return new Promise((resolve) => {
      if (typeof indexedDB === "undefined") return resolve(null);
      try {
        const req = indexedDB.open(DB_NAME, 1);
        let settled = false;
        const done = (val) => { if (!settled) { settled = true; resolve(val); } };
        setTimeout(() => done(null), 1200);
        req.onupgradeneeded = (e) => {
          try {
            if (!e.target.result.objectStoreNames.contains(STORE_NAME)) {
              e.target.result.createObjectStore(STORE_NAME);
            }
          } catch {}
        };
        req.onsuccess = () => done(req.result);
        req.onerror = () => done(null);
        req.onblocked = () => done(null);
      } catch {
        resolve(null);
      }
    });
  }

  const AssetDB = {
    globalKey(slot) { return "global_" + slot; },
    jerseyKey(format) { return "jersey_" + String(format || "ODI").toUpperCase(); },

    async save(key, dataUrl) {
      memFallback[key] = dataUrl;
      const db = await openDB();
      if (!db) return true;
      return new Promise((res) => {
        try {
          const tx = db.transaction(STORE_NAME, "readwrite");
          tx.objectStore(STORE_NAME).put(dataUrl, key);
          tx.oncomplete = () => res(true);
          tx.onerror = () => res(true);
        } catch { res(true); }
      });
    },

    async get(key) {
      if (memFallback[key]) return memFallback[key];
      const db = await openDB();
      if (!db) return null;
      return new Promise((res) => {
        try {
          const tx = db.transaction(STORE_NAME, "readonly");
          const r = tx.objectStore(STORE_NAME).get(key);
          r.onsuccess = () => {
            const val = r.result || null;
            if (val) memFallback[key] = val;
            res(val);
          };
          r.onerror = () => res(null);
        } catch { res(null); }
      });
    },

    async remove(key) {
      delete memFallback[key];
      const db = await openDB();
      if (!db) return true;
      return new Promise((res) => {
        try {
          const tx = db.transaction(STORE_NAME, "readwrite");
          tx.objectStore(STORE_NAME).delete(key);
          tx.oncomplete = () => res(true);
          tx.onerror = () => res(true);
        } catch { res(true); }
      });
    },

    async getAll() {
      const db = await openDB();
      if (!db) return { ...memFallback };
      return new Promise((res) => {
        try {
          const tx = db.transaction(STORE_NAME, "readonly");
          const out = { ...memFallback };
          const cur = tx.objectStore(STORE_NAME).openCursor();
          cur.onsuccess = (e) => {
            const c = e.target.result;
            if (c) { out[c.key] = c.value; c.continue(); } else res(out);
          };
          cur.onerror = () => res(out);
        } catch { res({ ...memFallback }); }
      });
    },

    async getAllLightAssets() {
      const all = await this.getAll();
      const allowed = new Set(["global_flag", "global_bat", "global_ball", "global_helmet", "jersey_TEST", "jersey_ODI", "jersey_T20I"]);
      const out = {};
      Object.entries(all).forEach(([k, v]) => {
        if (allowed.has(k) && typeof v === "string") out[k] = v;
      });
      return out;
    },

    async purgeLegacyHeavyAssets() {
      const all = await this.getAll();
      const keep = new Set(["global_flag", "global_bat", "global_ball", "global_helmet", "jersey_TEST", "jersey_ODI", "jersey_T20I", "app_state_master", "app_state_safety_bak", "universe_MEN", "universe_WOMEN", "cloud_sync_cfg", "live_match_resume"]);
      let removed = 0;
      for (const k of Object.keys(all)) {
        if (!keep.has(k)) {
          await this.remove(k);
          removed++;
        }
      }
      return removed;
    },

    async saveAppState(stateObj) {
      try {
        return await this.save("app_state_master", typeof stateObj === "string" ? stateObj : JSON.stringify(stateObj));
      } catch {
        return false;
      }
    },

    async saveLiveMatch(sessionObj) {
      try {
        if (!sessionObj) return await this.remove("live_match_resume");
        return await this.save("live_match_resume", typeof sessionObj === "string" ? sessionObj : JSON.stringify(sessionObj));
      } catch {
        return false;
      }
    },

    async getLiveMatch() {
      try {
        const raw = await this.get("live_match_resume");
        if (!raw) return null;
        return typeof raw === "string" ? JSON.parse(raw) : raw;
      } catch {
        return null;
      }
    },

    async getAppState() {
      try {
        const raw = await this.get("app_state_master");
        if (!raw) return null;
        return typeof raw === "string" ? JSON.parse(raw) : raw;
      } catch {
        return null;
      }
    },

    async saveSafetyBackup(stateObj) {
      try {
        return await this.save("app_state_safety_bak", typeof stateObj === "string" ? stateObj : JSON.stringify(stateObj));
      } catch {
        return false;
      }
    },

    async getSafetyBackup() {
      try {
        const raw = await this.get("app_state_safety_bak");
        if (!raw) return null;
        return typeof raw === "string" ? JSON.parse(raw) : raw;
      } catch {
        return null;
      }
    },

    async saveUniverse(genderKey, snapObj) {
      try {
        return await this.save("universe_" + genderKey, JSON.stringify(snapObj));
      } catch {
        return false;
      }
    },

    async getUniverse(genderKey) {
      try {
        const raw = await this.get("universe_" + genderKey);
        if (!raw) return null;
        return typeof raw === "string" ? JSON.parse(raw) : raw;
      } catch {
        return null;
      }
    },

    async saveCloudConfig(cfg) {
      try {
        return await this.save("cloud_sync_cfg", JSON.stringify(cfg));
      } catch {
        return false;
      }
    },

    async getCloudConfig() {
      try {
        const raw = await this.get("cloud_sync_cfg");
        if (!raw) return null;
        return typeof raw === "string" ? JSON.parse(raw) : raw;
      } catch {
        return null;
      }
    },

    // Auto-compress uploads (max 512px) so all 7 assets stay tiny & fast
    readFileCompressed(file, maxDim, quality) {
      const maxD = maxDim || 512;
      const q = quality || 0.80;
      return new Promise((res, rej) => {
        const reader = new FileReader();
        reader.onerror = () => rej(reader.error);
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            try {
              const scale = Math.min(1, maxD / Math.max(img.width, img.height));
              const w = Math.max(1, Math.round(img.width * scale));
              const h = Math.max(1, Math.round(img.height * scale));
              const c = document.createElement("canvas");
              c.width = w; c.height = h;
              const ctx = c.getContext("2d");
              ctx.drawImage(img, 0, 0, w, h);
              const isPngLike = (file.type === "image/png" || file.type === "image/webp");
              res(c.toDataURL(isPngLike ? "image/png" : "image/jpeg", q));
            } catch {
              res(reader.result);
            }
          };
          img.onerror = () => res(reader.result);
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    },

    readFile(file) {
      return this.readFileCompressed(file, 512, 0.82);
    }
  };

  window.AbristanHQ.AssetDB = AssetDB;
})();
