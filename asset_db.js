// File: asset_db.js (v12 — Fault-Tolerant Offline Media Engine with Per-Format Front/Back Photos)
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
        setTimeout(() => done(null), 1500);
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
    formatKey(format, slot) { return "kit_" + String(format || "ODI").toUpperCase() + "_" + slot; },
    playerKey(id) { return "player_photo_" + id; },
    playerPhotoKey(id, format, side) {
      const f = String(format || "ODI").toUpperCase();
      const s = side === "back" ? "back" : "front";
      return "player_photo_" + id + "_" + f + "_" + s;
    },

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

    async savePlayerPhoto(id, format, side, dataUrl) {
      return this.save(this.playerPhotoKey(id, format, side), dataUrl);
    },

    async getPlayerPhoto(id, format, side) {
      const exact = await this.get(this.playerPhotoKey(id, format, side));
      if (exact) return exact;
      // Legacy fallback: show old single photo as ODI front if no new format front exists
      if (side === "front" && String(format || "").toUpperCase() === "ODI") {
        return this.get(this.playerKey(id));
      }
      return null;
    },

    async removePlayerPhoto(id, format, side) {
      await this.remove(this.playerPhotoKey(id, format, side));
      if (side === "front" && String(format || "").toUpperCase() === "ODI") {
        await this.remove(this.playerKey(id));
      }
      return true;
    },

    async removeAllPlayerPhotos(id) {
      const fmts = ["TEST", "ODI", "T20I"];
      const sides = ["front", "back"];
      for (const f of fmts) {
        for (const s of sides) {
          await this.remove(this.playerPhotoKey(id, f, s));
        }
      }
      await this.remove(this.playerKey(id));
      return true;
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

    async saveAppState(stateObj) {
      try {
        return await this.save("app_state_master", JSON.stringify(stateObj));
      } catch {
        return false;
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

    readFile(file) {
      return new Promise((res, rej) => {
        const reader = new FileReader();
        reader.onload = () => res(reader.result);
        reader.onerror = () => rej(reader.error);
        reader.readAsDataURL(file);
      });
    }
  };

  window.AbristanHQ.AssetDB = AssetDB;
})();
