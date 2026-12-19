// File: js/storage/assetDB.js
// IndexedDB Offline Media Engine for Format-Wise Kits & Full-Body Player AI Photos

window.AbristanHQ = window.AbristanHQ || {};

window.AbristanHQ.FORMATS = ["TEST", "ODI", "T20I"];

window.AbristanHQ.ASSET_SLOTS = [
  { key: "flag",      label: "National Flag" },
  { key: "symbol",    label: "National Symbol" },
  { key: "boardLogo", label: "Board Logo (ACB)" },
  { key: "jersey",    label: "Match Jersey" },
  { key: "helmet",    label: "Helmet" },
  { key: "bat",       label: "Cricket Bat" },
  { key: "ball",      label: "Match Ball" }
];

(function () {
  const DB_NAME = "AbristanCricketAssetsDB";
  const DB_VERSION = 1;
  const STORE_NAME = "media_assets";

  function openAssetDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  window.AbristanHQ.AssetDB = {
    getKitAssetKey(format, slotKey) {
      return `kit_${format.toUpperCase()}_${slotKey}`;
    },
    getPlayerPhotoKey(playerId) {
      return `player_photo_${playerId}`;
    },
    async save(key, dataUrl) {
      const db = await openAssetDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).put(dataUrl, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    },
    async get(key) {
      const db = await openAssetDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    },
    async remove(key) {
      const db = await openAssetDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    },
    async getAll() {
      const db = await openAssetDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const out = {};
        const cur = tx.objectStore(STORE_NAME).openCursor();
        cur.onsuccess = (e) => {
          const c = e.target.result;
          if (c) { out[c.key] = c.value; c.continue(); } else resolve(out);
        };
        cur.onerror = () => reject(cur.error);
      });
    },
    readFileAsDataURL(file) {
      return new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = () => reject(r.error);
        r.readAsDataURL(file);
      });
    }
  };
})();
