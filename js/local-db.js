/* =====================================================================
   Notestory — Local-First IndexedDB Storage Engine (Offline App)
   Stores libraries and separated cover media locally in the browser
   with much higher quota than localStorage (~hundreds of MB).
   ===================================================================== */

import { FORMAT_NAME, SCHEMA_VERSION, computeSha256Hex } from './notestory-format.js';

const DB_NAME = 'notestory_local_db_v2';
const DB_VERSION = 1;
const STORE_LIBRARIES = 'libraries';
const STORE_MEDIA = 'media';

const IMAGE_DATA_RE = /^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([a-zA-Z0-9+/=]+)$/i;

let dbPromise = null;

export function hasIndexedDb() {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function openLocalDb() {
  if (!hasIndexedDb()) return Promise.reject(new Error('IndexedDB unavailable'));
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_LIBRARIES)) {
          db.createObjectStore(STORE_LIBRARIES, { keyPath: 'accountKey' });
        }
        if (!db.objectStoreNames.contains(STORE_MEDIA)) {
          db.createObjectStore(STORE_MEDIA, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error || new Error('IndexedDB open failed'));
      };
    } catch (err) {
      dbPromise = null;
      reject(err);
    }
  });

  return dbPromise;
}

function reqPromise(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function accountDbKey(accountId) {
  return accountId ? `acct:${accountId}` : 'guest';
}

export async function saveLibraryToLocalDb(state, accountId = '') {
  // Perform ALL async hashing & serialization BEFORE opening the IDB transaction
  // so Chromium/Safari never auto-commits the transaction early (TransactionInactiveError).
  const cleanStories = [];
  const mediaToWrite = [];
  let mediaCount = 0;

  for (const story of Array.isArray(state.stories) ? state.stories : []) {
    const copy = structuredClone(story);
    if (copy.cover && typeof copy.cover === 'object') {
      const rawImg = typeof copy.cover.imageData === 'string' ? copy.cover.imageData : '';
      const match = rawImg.match(IMAGE_DATA_RE);
      if (match) {
        const mime = match[1].toLowerCase();
        const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : mime === 'image/gif' ? 'gif' : 'jpg';
        const hash = (await computeSha256Hex(match[2])) || `local_${Date.now().toString(36)}`;
        const assetId = `cover_${hash.slice(0, 16)}.${ext}`;
        mediaToWrite.push({
          id: assetId,
          mime,
          dataUrl: rawImg,
          updatedAt: new Date().toISOString(),
        });
        copy.cover.imageAssetId = assetId;
        copy.cover.imageData = '';
        mediaCount += 1;
      } else if (copy.cover.imageAssetId) {
        copy.cover.imageData = '';
        mediaCount += 1;
      }
    }
    cleanStories.push(copy);
  }

  const savedAt = new Date().toISOString();
  const ui = state.ui || {};
  const dailyStats = state.dailyStats || null;
  const canonical = JSON.stringify({
    format: FORMAT_NAME,
    schemaVersion: SCHEMA_VERSION,
    ui,
    dailyStats,
    stories: cleanStories,
  });
  const hex = await computeSha256Hex(canonical);
  const checksum = hex ? `sha256:${hex}` : null;

  const db = await openLocalDb();
  const tx = db.transaction([STORE_LIBRARIES, STORE_MEDIA], 'readwrite');
  const libStore = tx.objectStore(STORE_LIBRARIES);
  const mediaStore = tx.objectStore(STORE_MEDIA);

  for (const item of mediaToWrite) {
    mediaStore.put(item);
  }

  libStore.put({
    accountKey: accountDbKey(accountId),
    format: FORMAT_NAME,
    schemaVersion: SCHEMA_VERSION,
    savedAt,
    checksum,
    activeStoryId: state.activeStoryId || null,
    activeChapterId: state.activeChapterId || null,
    mediaCount,
    ui,
    dailyStats,
    stories: cleanStories,
  });

  await new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IDB transaction failed'));
    tx.onabort = () => reject(tx.error || new Error('IDB transaction aborted'));
  });

  return {
    ok: true,
    savedAt,
    checksum,
    mediaCount,
    storyCount: cleanStories.length,
  };
}

export async function loadLibraryFromLocalDb(accountId = '') {
  const db = await openLocalDb();
  const tx = db.transaction([STORE_LIBRARIES, STORE_MEDIA], 'readonly');
  const libStore = tx.objectStore(STORE_LIBRARIES);
  const mediaStore = tx.objectStore(STORE_MEDIA);

  const record = await reqPromise(libStore.get(accountDbKey(accountId)));
  if (!record || !Array.isArray(record.stories)) return null;

  const hydratedStories = [];
  for (const s of record.stories) {
    const copy = structuredClone(s);
    if (copy.cover && copy.cover.imageAssetId && !copy.cover.imageData) {
      const mediaRec = await reqPromise(mediaStore.get(copy.cover.imageAssetId));
      if (mediaRec && typeof mediaRec.dataUrl === 'string' && IMAGE_DATA_RE.test(mediaRec.dataUrl)) {
        copy.cover.imageData = mediaRec.dataUrl;
      }
    }
    hydratedStories.push(copy);
  }

  return {
    format: FORMAT_NAME,
    schemaVersion: record.schemaVersion || SCHEMA_VERSION,
    savedAt: record.savedAt || null,
    checksum: record.checksum || null,
    mediaCount: Number(record.mediaCount) || 0,
    activeStoryId: record.activeStoryId || null,
    activeChapterId: record.activeChapterId || null,
    ui: record.ui || {},
    dailyStats: record.dailyStats || null,
    stories: hydratedStories,
  };
}

export async function clearLocalDbAccount(accountId = '') {
  const db = await openLocalDb();
  const tx = db.transaction([STORE_LIBRARIES], 'readwrite');
  await reqPromise(tx.objectStore(STORE_LIBRARIES).delete(accountDbKey(accountId)));
}
