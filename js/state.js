import { ACTIVE_ACCOUNT_KEY, SAVE_DEBOUNCE_MS, STORAGE_KEY } from './constants.js';
import { clearLocalDbAccount, hasIndexedDb, loadLibraryFromLocalDb, saveLibraryToLocalDb } from './local-db.js';
import { loadAccountsRegistry, loadLibrary, normalizeLibrary } from './storage.js';
import { $, countWords, formatTime, todayKey } from './utils.js';

// ---------- Application State & Persistence ----------

export const store = {
  activeEmblemCat: 'classic',
  accounts: loadAccountsRegistry(),
  currentAccountId: '',
  pendingLoginAccountId: '',
  state: null,
  saveTimer: null,
  toastTimer: null,
  findLastIndex: -1,
  editingStoryId: null,
  editingNoteContext: { type: 'characters', id: null },
  confirmCallback: null,
  pendingJsonImportMode: 'merge',
  lastEditorWordCount: 0,
  libraryGenreFilter: 'ALL',
  discoverGenreFilter: 'ALL',
  scienceFieldFilter: 'ALL',
  religionFilter: 'ALL',
  selectedCommentMood: 'empathy',
  activeReplyCommentId: null,
  readerTranslationOverride: null, // { targetLang, text } when previewing translation in Reader Mode
  lastTranslatedOutput: '',
  activeTranslateAbort: null,
  draftCover: null,
};

store.currentAccountId = (() => {
  try {
    const savedId = localStorage.getItem(ACTIVE_ACCOUNT_KEY) || '';
    const found = store.accounts.find((a) => a.id === savedId);
    // Do not auto-login into a password-protected account after reload
    if (found && !found.passwordHash) return found.id;
    return '';
  } catch {
    return '';
  }
})();

export function activeStorageKey() {
  return store.currentAccountId ? `${STORAGE_KEY}__acct_${store.currentAccountId}` : STORAGE_KEY;
}

export function getActiveAccount() {
  if (!store.currentAccountId) return null;
  return store.accounts.find((a) => a.id === store.currentAccountId) || null;
}

store.state = loadLibrary(activeStorageKey(), !store.currentAccountId);

// Audiobook / Web Speech synthesis state
export const audioState = {
  open: false,
  playing: false,
  paused: false,
  segments: [],
  index: 0,
  rate: 1,
  voiceURI: '',
  voices: [],
  token: 0, // incremented on cancel/stop to ignore stale onend callbacks
};

// Interactive 3D cover preview state
export const cover3dState = {
  rx: -6,
  ry: -28,
  mode: '3d', // '3d' | 'flat'
  spinning: false,
  dragging: false,
  startX: 0,
  startY: 0,
};

// ---------- State Accessors ----------

export function getActiveStory() {
  return store.state.stories.find((s) => s.id === store.state.activeStoryId) || null;
}

export function getActiveChapter() {
  const story = getActiveStory();
  if (!story) return null;
  return story.chapters.find((c) => c.id === store.state.activeChapterId) || story.chapters[0] || null;
}

export function storyTotalWords(story) {
  if (!story) return 0;
  return story.chapters.reduce((sum, ch) => sum + countWords(ch.content), 0);
}

export function syncDailyDate() {
  const key = todayKey();
  if (store.state.dailyStats.date !== key) {
    store.state.dailyStats = { date: key, wordsWritten: 0 };
  }
}

// ---------- Persistence ----------

export const serverSync = {
  available: hasIndexedDb(),
  syncing: false,
  lastSavedAt: null,
  lastChecksum: null,
  mediaCount: 0,
  dataDir: 'IndexedDB',
  schemaVersion: 2,
};

let serverSyncTimer = null;

function updateServerStatusUi() {
  const elStatus = $('#serverStorageStatus');
  if (!elStatus) return;
  if (!serverSync.available) {
    elStatus.textContent = 'Đang chạy dạng Local App (localStorage).';
    elStatus.dataset.state = 'local';
    return;
  }
  const timeTxt = serverSync.lastSavedAt ? ` · ${formatTime(serverSync.lastSavedAt)}` : '';
  const mediaTxt = serverSync.mediaCount > 0 ? ` · ${serverSync.mediaCount} ảnh tách riêng` : '';
  elStatus.textContent = `Local App offline (${serverSync.dataDir} · v${serverSync.schemaVersion}${mediaTxt}${timeTxt})`;
  elStatus.dataset.state = 'online';
}

export async function pushLibraryToServerNow(silent = true) {
  if (!hasIndexedDb() || serverSync.syncing) return false;
  serverSync.syncing = true;
  try {
    const res = await saveLibraryToLocalDb(store.state, store.currentAccountId);
    if (res && res.ok) {
      serverSync.available = true;
      serverSync.lastSavedAt = res.savedAt || new Date().toISOString();
      serverSync.lastChecksum = res.checksum || null;
      serverSync.mediaCount = Number(res.mediaCount) || 0;
      updateServerStatusUi();
      if (!silent) showToast('Đã lưu an toàn vào IndexedDB (Local App v2)!');
      return true;
    }
    return false;
  } catch (err) {
    console.warn('Local IndexedDB save warning:', err);
    return false;
  } finally {
    serverSync.syncing = false;
  }
}

export async function wipeCurrentAccountLocalDb() {
  if (!hasIndexedDb()) return;
  try {
    await clearLocalDbAccount(store.currentAccountId);
  } catch {
    // Ignore
  }
}

function scheduleServerSync() {
  if (!serverSync.available) return;
  if (serverSyncTimer) clearTimeout(serverSyncTimer);
  serverSyncTimer = setTimeout(() => {
    serverSyncTimer = null;
    pushLibraryToServerNow(true);
  }, 500);
}

export async function initServerStorageSync(onHydrated = null) {
  serverSync.available = hasIndexedDb();
  updateServerStatusUi();
  if (!serverSync.available) return false;

  try {
    const localRec = await loadLibraryFromLocalDb(store.currentAccountId);
    if (localRec && Array.isArray(localRec.stories) && localRec.stories.length > 0) {
      store.state = normalizeLibrary(localRec);
      serverSync.lastSavedAt = localRec.savedAt || new Date().toISOString();
      serverSync.lastChecksum = localRec.checksum || null;
      serverSync.mediaCount = Number(localRec.mediaCount) || 0;
      updateServerStatusUi();
      if (typeof onHydrated === 'function') onHydrated();
      return true;
    }
    // Migrate existing localStorage library straight into IndexedDB (v2 with separated media)
    await pushLibraryToServerNow(true);
    return true;
  } catch (err) {
    console.warn('Local IndexedDB load warning:', err);
    serverSync.available = false;
    updateServerStatusUi();
    return false;
  }
}

export function setSaveStatus(kind, text) {
  const ind = $('#saveIndicator');
  ind.classList.remove('is-saving', 'is-error');
  if (kind === 'saving') ind.classList.add('is-saving');
  if (kind === 'error') ind.classList.add('is-error');
  ind.textContent = text;
}

export function persistNow(silent = false) {
  if (store.saveTimer) {
    clearTimeout(store.saveTimer);
    store.saveTimer = null;
  }
  try {
    localStorage.setItem(activeStorageKey(), JSON.stringify(store.state));
    const suffix = serverSync.available ? ' (Local)' : '';
    if (!silent) {
      setSaveStatus('saved', `Đã lưu lúc ${formatTime(new Date())}${suffix}`);
    } else {
      setSaveStatus('saved', `Đã lưu${suffix}`);
    }
    scheduleServerSync();
    return true;
  } catch (err) {
    // If localStorage hits its ~5MB quota (e.g. many custom cover images), IndexedDB still persists safely!
    if (serverSync.available) {
      scheduleServerSync();
      setSaveStatus('saved', 'Đã lưu (IndexedDB)');
      return true;
    }
    setSaveStatus('error', 'Không thể lưu (bộ nhớ đầy?)');
    showToast('Không thể lưu vào trình duyệt. Hãy xuất gói sao lưu .notestory ngay!', 4500);
    console.error('Storage save error:', err);
    return false;
  }
}

export function scheduleSave() {
  setSaveStatus('saving', 'Đang lưu...');
  if (store.saveTimer) clearTimeout(store.saveTimer);
  store.saveTimer = setTimeout(() => persistNow(false), SAVE_DEBOUNCE_MS);
}

export function showToast(message, duration = 2600) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.hidden = false;
  if (store.toastTimer) clearTimeout(store.toastTimer);
  store.toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, duration);
}
