/* =====================================================================
   Notestory — Story Package Format v2 (.notestory) & Disk API Client
   Separates cover media from story text, computes SHA-256 checksums,
   and syncs seamlessly with server.js (/api/library, /api/media).
   ===================================================================== */

import { countWords } from './utils.js';

export const FORMAT_NAME = 'notestory';
export const SCHEMA_VERSION = 2;

const IMAGE_DATA_RE = /^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([a-zA-Z0-9+/=]+)$/i;
const MEDIA_URL_RE = /^\/api\/media\/([a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp|gif))$/i;

export async function computeSha256Hex(text) {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    return null;
  }
  try {
    const bytes = new TextEncoder().encode(String(text));
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return null;
  }
}

function estimateBase64Bytes(b64) {
  const clean = b64.replace(/=+$/, '');
  return Math.floor((clean.length * 3) / 4);
}

async function fetchMediaAsDataUrl(url) {
  const res = await fetch(url);
  if (!res.ok) return null;
  const blob = await res.blob();
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ dataUrl: String(reader.result), mime: blob.type || 'image/jpeg', bytes: blob.size });
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
}

/**
 * Separates inline cover images into a deduplicated media dictionary
 * so story JSON stays tiny, readable, and fast to inspect.
 */
export async function extractMediaFromStories(stories) {
  const media = {};
  const cleanStories = [];
  let chapterCount = 0;
  let totalWords = 0;

  for (const s of Array.isArray(stories) ? stories : []) {
    const copy = structuredClone(s);
    if (Array.isArray(copy.chapters)) {
      chapterCount += copy.chapters.length;
      for (const ch of copy.chapters) totalWords += countWords(ch.content);
    }

    if (copy.cover && typeof copy.cover === 'object') {
      const img = typeof copy.cover.imageData === 'string' ? copy.cover.imageData : '';
      const dataMatch = img.match(IMAGE_DATA_RE);
      const urlMatch = img.match(MEDIA_URL_RE);

      if (dataMatch) {
        const mime = dataMatch[1].toLowerCase();
        const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : mime === 'image/gif' ? 'gif' : 'jpg';
        const hash = (await computeSha256Hex(dataMatch[2])) || `local_${Date.now().toString(36)}`;
        const assetId = `cover_${hash.slice(0, 16)}.${ext}`;
        if (!media[assetId]) {
          media[assetId] = {
            id: assetId,
            mime,
            bytes: estimateBase64Bytes(dataMatch[2]),
            dataUrl: img,
          };
        }
        copy.cover.imageAssetId = assetId;
        copy.cover.imageData = '';
      } else if (urlMatch) {
        const assetId = urlMatch[1];
        if (!media[assetId]) {
          const fetched = await fetchMediaAsDataUrl(img);
          if (fetched) {
            media[assetId] = {
              id: assetId,
              mime: fetched.mime,
              bytes: fetched.bytes,
              dataUrl: fetched.dataUrl,
            };
          }
        }
        copy.cover.imageAssetId = assetId;
        copy.cover.imageData = '';
      }
    }

    cleanStories.push(copy);
  }

  return { stories: cleanStories, media, chapterCount, totalWords };
}

/**
 * Restores media assets back into stories when importing a .notestory v2 file.
 */
export function hydrateMediaIntoStories(stories, mediaMap) {
  const media = mediaMap && typeof mediaMap === 'object' ? mediaMap : {};
  return (Array.isArray(stories) ? stories : []).map((s) => {
    const copy = structuredClone(s);
    if (copy.cover && copy.cover.imageAssetId && !copy.cover.imageData) {
      const entry = media[copy.cover.imageAssetId];
      if (entry && typeof entry.dataUrl === 'string' && IMAGE_DATA_RE.test(entry.dataUrl)) {
        copy.cover.imageData = entry.dataUrl;
      }
    }
    return copy;
  });
}

export async function buildNotestoryPackage(state) {
  const { stories, media, chapterCount, totalWords } = await extractMediaFromStories(state.stories);
  const ui = state.ui || {};
  const dailyStats = state.dailyStats || null;

  const canonical = JSON.stringify({
    format: FORMAT_NAME,
    schemaVersion: SCHEMA_VERSION,
    ui,
    dailyStats,
    stories,
  });
  const hex = await computeSha256Hex(canonical);
  const checksum = hex ? `sha256:${hex}` : null;

  return {
    format: FORMAT_NAME,
    schemaVersion: SCHEMA_VERSION,
    app: 'Notestory',
    exportedAt: new Date().toISOString(),
    checksum,
    meta: {
      activeStoryId: state.activeStoryId || null,
      activeChapterId: state.activeChapterId || null,
      storyCount: stories.length,
      chapterCount,
      totalWords,
      mediaCount: Object.keys(media).length,
    },
    ui,
    dailyStats,
    media,
    stories,
  };
}

export async function verifyNotestoryPackage(parsed) {
  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, status: 'invalid', stories: [] };
  }

  // Legacy v1 backup JSON compatibility
  if (parsed.format !== FORMAT_NAME || !parsed.schemaVersion) {
    const legacyStories = Array.isArray(parsed.stories)
      ? parsed.stories
      : parsed.title && Array.isArray(parsed.chapters)
      ? [parsed]
      : null;
    if (!legacyStories || !legacyStories.length) {
      return { valid: false, status: 'invalid', stories: [] };
    }
    return { valid: true, status: 'legacy', stories: legacyStories };
  }

  if (!Array.isArray(parsed.stories) || !parsed.stories.length) {
    return { valid: false, status: 'invalid', stories: [] };
  }

  let status = 'verified';
  if (typeof parsed.checksum === 'string' && parsed.checksum.startsWith('sha256:')) {
    const canonical = JSON.stringify({
      format: FORMAT_NAME,
      schemaVersion: Number(parsed.schemaVersion) || SCHEMA_VERSION,
      ui: parsed.ui || {},
      dailyStats: parsed.dailyStats || null,
      stories: parsed.stories,
    });
    const actual = await computeSha256Hex(canonical);
    if (actual && `sha256:${actual}` !== parsed.checksum) {
      status = 'mismatch';
    }
  }

  const hydrated = hydrateMediaIntoStories(parsed.stories, parsed.media);
  return {
    valid: true,
    status,
    stories: hydrated,
    schemaVersion: parsed.schemaVersion,
    mediaCount: parsed.media ? Object.keys(parsed.media).length : 0,
  };
}

// ---------- Node.js Disk Storage API Client ----------

export async function probeServerStorage() {
  try {
    const res = await fetch('/api/health', { cache: 'no-store' });
    if (!res.ok) return { available: false };
    const data = await res.json();
    return {
      available: Boolean(data && data.ok && data.storage === 'disk'),
      schemaVersion: data.schemaVersion || SCHEMA_VERSION,
      dataDir: data.dataDir || 'data',
    };
  } catch {
    return { available: false };
  }
}

export async function fetchLibraryFromServer(accountId = '') {
  const query = accountId ? `?account=${encodeURIComponent(accountId)}` : '';
  const res = await fetch(`/api/library${query}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function syncLibraryToServer(state, accountId = '') {
  const query = accountId ? `?account=${encodeURIComponent(accountId)}` : '';
  const res = await fetch(`/api/library${query}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      format: FORMAT_NAME,
      schemaVersion: SCHEMA_VERSION,
      activeStoryId: state.activeStoryId,
      activeChapterId: state.activeChapterId,
      ui: state.ui,
      dailyStats: state.dailyStats,
      stories: state.stories,
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
