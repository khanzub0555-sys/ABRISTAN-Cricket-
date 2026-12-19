// File: asset_db.js (v5 — Fault-Tolerant Offline Media Engine)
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

  window.AbristanHQ.AssetDB = {
    globalKey(slot) { return "global_" + slot; },
    formatKey(format, slot) { return "kit_" + String(format || "ODI").toUpperCase() + "_" + slot; },
    playerKey(id) { return "player_photo_" + id; },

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

    readFile(file) {
      return new Promise((res, rej) => {
        const reader = new FileReader();
        reader.onload = () => res(reader.result);
        reader.onerror = () => rej(reader.error);
        reader.readAsDataURL(file);
      });
    }
  };
})();
