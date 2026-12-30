import crypto from 'node:crypto';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname);
const DATA_DIR = path.join(ROOT_DIR, 'data');
const MEDIA_DIR = path.join(DATA_DIR, 'media');

const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number.parseInt(process.env.PORT || '8080', 10) || 8080;

const FORMAT_NAME = 'notestory';
const SCHEMA_VERSION = 2;
const MAX_BODY_BYTES = 20 * 1024 * 1024; // 20 MB

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.notestory': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

const IMAGE_EXT_BY_MIME = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const IMAGE_MIME_BY_EXT = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

const BLOCKED_ROOT_FILES = new Set(['server.js', 'package.json', 'package-lock.json']);
const BLOCKED_ROOT_DIRS = new Set(['data', 'node_modules']);

function sendText(res, statusCode, message) {
  res.writeHead(statusCode, {
    'Content-Type': 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(message);
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = Buffer.from(JSON.stringify(payload, null, 2), 'utf8');
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end(body);
}

function sanitizeId(raw, fallback = '') {
  const clean = String(raw || '').trim();
  if (!clean) return fallback;
  return /^[a-zA-Z0-9_-]{1,80}$/.test(clean) ? clean : fallback;
}

function getSpaceDirs(accountId) {
  const cleanAcct = sanitizeId(accountId, '');
  const baseDir = cleanAcct ? path.join(DATA_DIR, 'accounts', cleanAcct) : DATA_DIR;
  return {
    baseDir,
    storiesDir: path.join(baseDir, 'stories'),
    indexFile: path.join(baseDir, 'library.json'),
  };
}

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function writeAtomic(filePath, content) {
  const tmpPath = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  await fs.writeFile(tmpPath, content);
  await fs.rename(tmpPath, filePath);
}

function sha256Hex(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function computeLibraryChecksum(ui, dailyStats, stories) {
  const canonical = JSON.stringify({
    format: FORMAT_NAME,
    schemaVersion: SCHEMA_VERSION,
    ui,
    dailyStats,
    stories,
  });
  return `sha256:${sha256Hex(canonical)}`;
}

async function readJsonBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_BODY_BYTES) {
      const err = new Error('Payload too large');
      err.statusCode = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return JSON.parse(raw);
}

async function persistCoverMedia(cover) {
  if (!cover || typeof cover !== 'object') return cover;
  const next = { ...cover };
  const rawData = typeof next.imageData === 'string' ? next.imageData : '';

  if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(rawData)) {
    const match = rawData.match(/^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([a-zA-Z0-9+/=]+)$/i);
    if (match) {
      const mime = match[1].toLowerCase();
      const ext = IMAGE_EXT_BY_MIME[mime] || 'jpg';
      const buf = Buffer.from(match[2], 'base64');
      if (buf.length > 0 && buf.length <= 2 * 1024 * 1024) {
        await ensureDir(MEDIA_DIR);
        const hash = sha256Hex(buf).slice(0, 16);
        const filename = `cover_${hash}.${ext}`;
        const target = path.join(MEDIA_DIR, filename);
        try {
          await fs.access(target);
        } catch {
          await writeAtomic(target, buf);
        }
        next.imageAssetId = filename;
        next.imageData = `/api/media/${filename}`;
      }
    }
  } else if (/^\/api\/media\/([a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|gif))$/i.test(rawData)) {
    next.imageAssetId = path.basename(rawData);
  } else if (!rawData) {
    next.imageAssetId = '';
  }

  return next;
}

async function readAssembledLibrary(accountId) {
  const { storiesDir, indexFile } = getSpaceDirs(accountId);
  let indexData;
  try {
    const raw = await fs.readFile(indexFile, 'utf8');
    indexData = JSON.parse(raw);
  } catch (err) {
    if (err && err.code === 'ENOENT') return null;
    throw err;
  }

  const storyIds = Array.isArray(indexData.storyIds) ? indexData.storyIds : [];
  const stories = [];
  for (const rawId of storyIds) {
    const id = sanitizeId(rawId, '');
    if (!id) continue;
    try {
      const sRaw = await fs.readFile(path.join(storiesDir, `${id}.notestory.json`), 'utf8');
      const sObj = JSON.parse(sRaw);
      if (sObj && typeof sObj === 'object') {
        if (sObj.cover && sObj.cover.imageAssetId && !sObj.cover.imageData) {
          sObj.cover.imageData = `/api/media/${path.basename(sObj.cover.imageAssetId)}`;
        }
        stories.push(sObj);
      }
    } catch {
      // Skip missing/unreadable single story file safely
    }
  }

  return {
    format: FORMAT_NAME,
    schemaVersion: SCHEMA_VERSION,
    version: 1,
    savedAt: indexData.savedAt || null,
    checksum: indexData.checksum || null,
    activeStoryId: indexData.activeStoryId || (stories[0] ? stories[0].id : null),
    activeChapterId: indexData.activeChapterId || null,
    ui: indexData.ui || {},
    dailyStats: indexData.dailyStats || null,
    stories,
  };
}

async function writeLibraryToDisk(accountId, payload) {
  const { baseDir, storiesDir, indexFile } = getSpaceDirs(accountId);
  await ensureDir(baseDir);
  await ensureDir(storiesDir);
  await ensureDir(MEDIA_DIR);

  const incomingStories = Array.isArray(payload.stories) ? payload.stories : [];
  const savedStoryIds = [];
  const cleanStoriesForChecksum = [];
  let mediaCount = 0;
  let chapterCount = 0;

  for (const story of incomingStories) {
    if (!story || typeof story !== 'object') continue;
    const id = sanitizeId(story.id, `story_${crypto.randomBytes(6).toString('hex')}`);
    const cover = await persistCoverMedia(story.cover);
    if (cover && cover.imageAssetId) mediaCount += 1;

    // Store lightweight story JSON WITHOUT inline base64 data URLs
    const diskCover = cover && typeof cover === 'object' ? { ...cover } : cover;
    if (diskCover && diskCover.imageAssetId) {
      diskCover.imageData = `/api/media/${diskCover.imageAssetId}`;
    }

    const diskStory = {
      ...story,
      id,
      format: FORMAT_NAME,
      schemaVersion: SCHEMA_VERSION,
      cover: diskCover,
    };

    if (Array.isArray(diskStory.chapters)) chapterCount += diskStory.chapters.length;
    await writeAtomic(path.join(storiesDir, `${id}.notestory.json`), JSON.stringify(diskStory, null, 2));
    savedStoryIds.push(id);
    cleanStoriesForChecksum.push(diskStory);
  }

  // Remove orphaned story files deleted by the user
  try {
    const existingFiles = await fs.readdir(storiesDir);
    const keepSet = new Set(savedStoryIds.map((id) => `${id}.notestory.json`));
    for (const file of existingFiles) {
      if (file.endsWith('.notestory.json') && !keepSet.has(file)) {
        await fs.unlink(path.join(storiesDir, file)).catch(() => {});
      }
    }
  } catch {
    // Ignore cleanup errors
  }

  const savedAt = new Date().toISOString();
  const ui = payload.ui && typeof payload.ui === 'object' ? payload.ui : {};
  const dailyStats = payload.dailyStats && typeof payload.dailyStats === 'object' ? payload.dailyStats : null;
  const checksum = computeLibraryChecksum(ui, dailyStats, cleanStoriesForChecksum);

  const indexData = {
    format: FORMAT_NAME,
    schemaVersion: SCHEMA_VERSION,
    app: 'Notestory',
    savedAt,
    checksum,
    activeStoryId: sanitizeId(payload.activeStoryId, savedStoryIds[0] || '') || null,
    activeChapterId: sanitizeId(payload.activeChapterId, '') || null,
    storyCount: savedStoryIds.length,
    chapterCount,
    mediaCount,
    ui,
    dailyStats,
    storyIds: savedStoryIds,
  };

  await writeAtomic(indexFile, JSON.stringify(indexData, null, 2));
  return {
    ok: true,
    format: FORMAT_NAME,
    schemaVersion: SCHEMA_VERSION,
    savedAt,
    checksum,
    storyCount: savedStoryIds.length,
    chapterCount,
    mediaCount,
    stories: cleanStoriesForChecksum,
  };
}

async function buildPortableExport(accountId) {
  const lib = await readAssembledLibrary(accountId);
  if (!lib) return null;

  const media = {};
  const exportedStories = [];
  let chapterCount = 0;

  for (const s of lib.stories) {
    const copy = structuredClone(s);
    if (Array.isArray(copy.chapters)) chapterCount += copy.chapters.length;
    if (copy.cover && copy.cover.imageAssetId) {
      const filename = path.basename(copy.cover.imageAssetId);
      if (/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|gif)$/i.test(filename) && !media[filename]) {
        try {
          const buf = await fs.readFile(path.join(MEDIA_DIR, filename));
          const ext = path.extname(filename).toLowerCase();
          const mime = IMAGE_MIME_BY_EXT[ext] || 'image/jpeg';
          media[filename] = {
            id: filename,
            mime,
            bytes: buf.length,
            dataUrl: `data:${mime};base64,${buf.toString('base64')}`,
          };
        } catch {
          // Ignore missing media asset
        }
      }
      copy.cover.imageData = '';
    }
    exportedStories.push(copy);
  }

  const checksum = computeLibraryChecksum(lib.ui, lib.dailyStats, exportedStories);
  return {
    format: FORMAT_NAME,
    schemaVersion: SCHEMA_VERSION,
    app: 'Notestory',
    exportedAt: new Date().toISOString(),
    checksum,
    meta: {
      activeStoryId: lib.activeStoryId,
      activeChapterId: lib.activeChapterId,
      storyCount: exportedStories.length,
      chapterCount,
      mediaCount: Object.keys(media).length,
    },
    ui: lib.ui,
    dailyStats: lib.dailyStats,
    media,
    stories: exportedStories,
  };
}

async function handleApiRequest(req, res, urlObj) {
  const method = req.method || 'GET';
  const pathname = urlObj.pathname;
  const accountId = urlObj.searchParams.get('account') || '';

  if (pathname === '/api/health' && method === 'GET') {
    sendJson(res, 200, {
      ok: true,
      format: FORMAT_NAME,
      schemaVersion: SCHEMA_VERSION,
      storage: 'disk',
      dataDir: 'data',
    });
    return;
  }

  if (pathname === '/api/library' && method === 'GET') {
    const lib = await readAssembledLibrary(accountId);
    if (!lib) {
      sendJson(res, 200, { ok: true, exists: false, format: FORMAT_NAME, schemaVersion: SCHEMA_VERSION });
      return;
    }
    sendJson(res, 200, { ok: true, exists: true, library: lib });
    return;
  }

  if (pathname === '/api/library' && method === 'PUT') {
    const body = await readJsonBody(req);
    if (!body || typeof body !== 'object' || !Array.isArray(body.stories)) {
      sendJson(res, 400, { ok: false, error: 'Invalid library payload' });
      return;
    }
    const result = await writeLibraryToDisk(accountId, body);
    sendJson(res, 200, result);
    return;
  }

  if (pathname === '/api/export' && method === 'GET') {
    const pkg = await buildPortableExport(accountId);
    if (!pkg) {
      sendJson(res, 404, { ok: false, error: 'No saved library on disk yet' });
      return;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    sendJson(res, 200, pkg, {
      'Content-Disposition': `attachment; filename="notestory-backup-${stamp}.notestory"`,
    });
    return;
  }

  if (pathname.startsWith('/api/media/') && (method === 'GET' || method === 'HEAD')) {
    const filename = pathname.slice('/api/media/'.length);
    if (!/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|gif)$/i.test(filename)) {
      sendText(res, 403, 'Invalid media filename');
      return;
    }
    const filePath = path.join(MEDIA_DIR, filename);
    const resolved = path.resolve(filePath);
    if (!resolved.startsWith(MEDIA_DIR + path.sep)) {
      sendText(res, 403, 'Forbidden');
      return;
    }
    try {
      const data = await fs.readFile(resolved);
      const ext = path.extname(resolved).toLowerCase();
      res.writeHead(200, {
        'Content-Type': IMAGE_MIME_BY_EXT[ext] || 'application/octet-stream',
        'Content-Length': data.length,
        'Cache-Control': 'public, max-age=86400',
        'X-Content-Type-Options': 'nosniff',
      });
      if (method === 'HEAD') res.end();
      else res.end(data);
      return;
    } catch (err) {
      if (err && err.code === 'ENOENT') {
        sendText(res, 404, 'Media not found');
        return;
      }
      throw err;
    }
  }

  sendJson(res, 404, { ok: false, error: 'API route not found' });
}

function resolveRequestPath(rawUrl) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(rawUrl, `http://${HOST}:${PORT}`).pathname);
  } catch {
    return { error: 400 };
  }

  if (pathname.includes('\0')) {
    return { error: 400 };
  }

  if (pathname === '/' || pathname === '') {
    pathname = '/index.html';
  }

  const segments = pathname.split('/').filter(Boolean);
  if (segments.some((seg) => seg.startsWith('.') || seg === '..')) {
    return { error: 403 };
  }

  if (segments.length >= 1 && BLOCKED_ROOT_DIRS.has(segments[0])) {
    return { error: 403 };
  }

  if (segments.length === 1 && BLOCKED_ROOT_FILES.has(segments[0])) {
    return { error: 403 };
  }

  const resolved = path.resolve(ROOT_DIR, pathname.slice(1));
  if (resolved !== ROOT_DIR && !resolved.startsWith(ROOT_DIR + path.sep)) {
    return { error: 403 };
  }

  return { filePath: resolved };
}

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url || '/', `http://${HOST}:${PORT}`);
    if (urlObj.pathname.startsWith('/api/')) {
      await handleApiRequest(req, res, urlObj);
      return;
    }

    const method = req.method || 'GET';
    if (method !== 'GET' && method !== 'HEAD') {
      res.setHeader('Allow', 'GET, HEAD');
      sendText(res, 405, 'Method Not Allowed');
      return;
    }

    const { filePath, error } = resolveRequestPath(req.url || '/');
    if (error) {
      sendText(res, error, error === 400 ? 'Bad Request' : 'Forbidden');
      return;
    }

    let targetPath = filePath;
    const stats = await fs.stat(targetPath);
    if (stats.isDirectory()) {
      targetPath = path.join(targetPath, 'index.html');
    }

    const ext = path.extname(targetPath).toLowerCase();
    const contentType = MIME_TYPES[ext];
    if (!contentType) {
      sendText(res, 403, 'Forbidden file type');
      return;
    }

    const data = await fs.readFile(targetPath);
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': data.length,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    if (method === 'HEAD') res.end();
    else res.end(data);
  } catch (err) {
    if (err && err.statusCode) {
      sendJson(res, err.statusCode, { ok: false, error: err.message });
      return;
    }
    if (err && (err.code === 'ENOENT' || err.code === 'ENOTDIR')) {
      sendText(res, 404, 'Not Found');
      return;
    }
    console.error('Server error:', err);
    sendText(res, 500, 'Internal Server Error');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Notestory server (format v${SCHEMA_VERSION}) đang chạy tại http://${HOST}:${PORT}`);
  console.log(`Dữ liệu lưu cục bộ tại: ${DATA_DIR}`);
  console.log('Nhấn Ctrl+C để dừng server.');
});
