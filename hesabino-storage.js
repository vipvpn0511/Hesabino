/* Hesabino local durability layer.
 * IndexedDB is an additional same-device recovery mirror. LocalStorage remains
 * the synchronous source of truth until a separately tested schema migration.
 */
(() => {
  'use strict';
  const DB_NAME = 'hesabino-durable';
  const DB_VERSION = 1;
  const STORE = 'snapshots';
  const LEGACY_KEY = 'hesabino-v1';
  const PRIMARY_ID = 'primary';
  const PREVIOUS_ID = 'previous';
  let dbPromise = null;
  let writeQueue = Promise.resolve();
  let lastError = null;
  let lastMirrorAt = null;
  let restoredFromMirror = false;

  function isValidSnapshot(value) {
    return !!value && typeof value === 'object' && !Array.isArray(value) &&
      Array.isArray(value.tx) && value.tx.every(row => row && typeof row === 'object');
  }

  function openDb() {
    if (!('indexedDB' in window)) return Promise.reject(new Error('IndexedDB is unavailable'));
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => db.close();
        resolve(db);
      };
      request.onerror = () => reject(request.error || new Error('IndexedDB open failed'));
      request.onblocked = () => reject(new Error('IndexedDB upgrade is blocked by another tab'));
    }).catch(error => {
      dbPromise = null;
      throw error;
    });
    return dbPromise;
  }

  function readRecord(db, id) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const request = tx.objectStore(STORE).get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error('Snapshot read failed'));
      tx.onabort = () => reject(tx.error || new Error('Snapshot read aborted'));
    });
  }

  async function readSnapshot() {
    const db = await openDb();
    for (const id of [PRIMARY_ID, PREVIOUS_ID]) {
      const record = await readRecord(db, id);
      if (!record || typeof record.payload !== 'string') continue;
      try {
        const payload = JSON.parse(record.payload);
        if (isValidSnapshot(payload)) return { record, payload };
      } catch (_) {}
    }
    return null;
  }

  function writeSnapshot(state) {
    if (!isValidSnapshot(state)) return Promise.resolve(false);
    const payload = JSON.stringify(state);
    const task = writeQueue.then(async () => {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        const store = tx.objectStore(STORE);
        const current = store.get(PRIMARY_ID);
        current.onsuccess = () => {
          const prior = current.result;
          if (prior && typeof prior.payload === 'string') {
            try {
              if (isValidSnapshot(JSON.parse(prior.payload))) {
                store.put({ id: PREVIOUS_ID, schemaVersion: 1, updatedAt: prior.updatedAt || null, payload: prior.payload });
              }
            } catch (_) {}
          }
          store.put({ id: PRIMARY_ID, schemaVersion: 1, updatedAt: new Date().toISOString(), payload });
        };
        current.onerror = () => {
          try { tx.abort(); } catch (_) {}
          reject(current.error || new Error('Snapshot rotation failed'));
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error('Snapshot write failed'));
        tx.onabort = () => reject(tx.error || new Error('Snapshot write aborted'));
      });
      lastMirrorAt = new Date().toISOString();
      lastError = null;
      return true;
    });
    writeQueue = task.catch(error => { lastError = String(error && error.message || error); });
    return task;
  }

  function readLegacy() {
    try {
      const raw = localStorage.getItem(LEGACY_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return isValidSnapshot(parsed) ? { raw, parsed } : null;
    } catch (_) {
      return null;
    }
  }

  function replaceLiveState(payload) {
    try {
      if (typeof S !== 'undefined' && S && typeof S === 'object') {
        Object.keys(S).forEach(key => delete S[key]);
        Object.assign(S, payload);
      }
      try { localStorage.setItem(LEGACY_KEY, JSON.stringify(payload)); }
      catch (error) { lastError = 'Recovered data could not be written to LocalStorage: ' + String(error && error.message || error); }
      restoredFromMirror = true;
      if (typeof render === 'function') render();
      return true;
    } catch (error) {
      lastError = String(error && error.message || error);
      return false;
    }
  }

  async function bootstrap() {
    const legacy = readLegacy();
    if (legacy) {
      await writeSnapshot(legacy.parsed);
      return { status: 'mirrored-legacy', restored: false };
    }
    const recovered = await readSnapshot();
    if (recovered) {
      replaceLiveState(recovered.payload);
      return { status: 'restored-from-indexeddb', restored: true };
    }
    if (typeof S !== 'undefined' && isValidSnapshot(S)) {
      await writeSnapshot(S);
      return { status: 'initialized-mirror', restored: false };
    }
    return { status: 'no-valid-local-snapshot', restored: false };
  }

  function attachSaveHook() {
    const original = window.save;
    if (typeof original !== 'function' || original.__hesabinoDurabilityWrapped) return;
    const wrapped = function (...args) {
      const result = original.apply(this, args);
      if (result !== false && typeof S !== 'undefined') writeSnapshot(S).catch(() => {});
      return result;
    };
    wrapped.__hesabinoDurabilityWrapped = true;
    window.save = wrapped;
  }

  const api = {
    isValidSnapshot,
    readSnapshot,
    writeSnapshot,
    flush: () => writeQueue,
    getStatus: () => ({
      database: DB_NAME,
      schemaVersion: DB_VERSION,
      mirrorAt: lastMirrorAt,
      restoredFromMirror,
      lastError
    }),
    bootstrap
  };
  window.HesabinoStorage = api;
  attachSaveHook();
  bootstrap().catch(error => {
    lastError = String(error && error.message || error);
    console.warn('Hesabino IndexedDB mirror unavailable; LocalStorage remains active.', error);
  });
})();
