import { ACCOUNTS_KEY, CONTENT_TYPE_LABELS, COVER_POSITIONS, COVER_TITLE_FONTS, DEFAULT_GENRES, FONT_STACK_VARS, MOOD_LABELS, STATUS_LABELS, STORAGE_KEY, THEMES, isReligionType, isScienceType, mapLegacyHumanitiesGroup, mapLegacyScienceField, normalizeGenre } from './constants.js';
import { createSampleLibrary } from './sample-data.js';
import { parseTags, safeIso, todayKey, uid } from './utils.js';

// ---------- Storage & Anonymous Local Accounts ----------

export function loadAccountsRegistry() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((a) => a && typeof a.id === 'string') : [];
  } catch {
    return [];
  }
}

export function saveAccountsRegistry(list) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
}


export function generateAnonymousHandle() {
  const prefixes = ['Người Kể', 'Bóng Mực', 'Trang Giấy', 'Gió Chiều', 'Ánh Đèn', 'Sương Sớm', 'Hạt Mưa', 'Chữ Nhỏ'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const rand = new Uint16Array(1);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(rand);
  } else {
    rand[0] = Math.floor(Math.random() * 9999);
  }
  const num = String((rand[0] % 9000) + 1000);
  return `${prefix} #${num}`;
}

export function bytesToHex(buf) {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashPasswordSalted(password, saltHex) {
  if (!(typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function')) {
    throw new Error('Trình duyệt không hỗ trợ Web Crypto (SHA-256) trên kết nối này. Hãy bỏ trống mật khẩu hoặc mở qua http://localhost / https://.');
  }
  const enc = new TextEncoder();
  const data = enc.encode(`${saltHex}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(digest);
}

export function createRandomSaltHex() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

export function createEmptyLibrary(defaultTheme = 'light') {
  return {
    version: 1,
    activeStoryId: null,
    activeChapterId: null,
    ui: {
      theme: THEMES.includes(defaultTheme) ? defaultTheme : 'light',
      mode: 'write',
      sidebarTab: 'chapters',
      sidebarCollapsed: false,
      readerScope: 'chapter',
      readerFont: 'cambria',
      readerFontSize: 19,
      readerLeading: '1.9',
      readerAlign: 'justify',
      readerWidth: 'medium',
      editorFont: 'cambria',
      editorFontSize: 18,
      preferredGenres: [],
    },
    dailyStats: { date: todayKey(), wordsWritten: 0 },
    stories: [],
  };
}

export function loadLibrary(storageKey = STORAGE_KEY, seedSampleIfEmpty = true, defaultTheme = 'light') {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return seedSampleIfEmpty ? createSampleLibrary() : createEmptyLibrary(defaultTheme);
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.stories)) return seedSampleIfEmpty ? createSampleLibrary() : createEmptyLibrary(defaultTheme);
    return normalizeLibrary(parsed);
  } catch {
    return seedSampleIfEmpty ? createSampleLibrary() : createEmptyLibrary(defaultTheme);
  }
}

export function normalizeComment(c) {
  const now = new Date().toISOString();
  const mood = MOOD_LABELS[c.mood] ? c.mood : 'empathy';
  return {
    id: typeof c.id === 'string' && c.id ? c.id : uid('cmt'),
    chapterId: typeof c.chapterId === 'string' ? c.chapterId : '',
    author: String(c.author || 'Người đọc ẩn danh').slice(0, 60),
    mood,
    body: String(c.body || ''),
    likes: Math.max(0, Number(c.likes) || 0),
    likedByMe: Boolean(c.likedByMe),
    createdAt: safeIso(c.createdAt, now),
    replies: Array.isArray(c.replies)
      ? c.replies
          .filter((r) => r && typeof r === 'object')
          .map((r) => ({
            id: typeof r.id === 'string' && r.id ? r.id : uid('rpl'),
            author: String(r.author || 'Người đọc ẩn danh').slice(0, 60),
            isAuthor: Boolean(r.isAuthor),
            body: String(r.body || ''),
            createdAt: safeIso(r.createdAt, now),
          }))
      : [],
  };
}

export function normalizeCover(raw, fallbackColor) {
  const c = raw && typeof raw === 'object' ? raw : {};
  const validHex = (val, def) => (typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val) ? val : def);
  const parsedScale = Number(c.emblemSize);
  const emblemSize = Number.isFinite(parsedScale) ? Math.max(0.6, Math.min(2.0, parsedScale)) : 1.0;
  const emblemPos = COVER_POSITIONS.includes(c.emblemPos) ? c.emblemPos : 'center';
  const rawImg = typeof c.imageData === 'string' ? c.imageData : '';
  const isSafeDataUrl = rawImg.length <= 600000 && /^data:image\/(jpeg|jpg|png|webp|gif);base64,[a-zA-Z0-9+/=]+$/.test(rawImg);
  const isSafeMediaUrl = /^\/api\/media\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|gif)$/i.test(rawImg);
  const imageData = isSafeDataUrl || isSafeMediaUrl ? rawImg : '';
  const imageAssetId = typeof c.imageAssetId === 'string' && /^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|gif)$/i.test(c.imageAssetId)
    ? c.imageAssetId
    : '';
  return {
    primaryColor: validHex(c.primaryColor, validHex(fallbackColor, '#2f5d62')),
    accentColor: validHex(c.accentColor, '#f8eed4'),
    template: ['classic', 'minimal', 'arch', 'band', 'gradient'].includes(c.template) ? c.template : 'classic',
    spineStyle: ['solid', 'ribbed', 'contrast'].includes(c.spineStyle) ? c.spineStyle : 'solid',
    titleFont: COVER_TITLE_FONTS.includes(c.titleFont) ? c.titleFont : 'default',
    // Allow up to 24 UTF-16 code units so compound ZWJ emojis & svg:* emblem IDs never truncate
    emblem: typeof c.emblem === 'string' ? c.emblem.slice(0, 24) : '',
    emblemSize,
    emblemPos,
    spineText: String(c.spineText || '').slice(0, 60),
    spineAlign: ['top', 'center', 'bottom'].includes(c.spineAlign) ? c.spineAlign : 'center',
    backBlurb: String(c.backBlurb || '').slice(0, 500),
    backFooter: String(c.backFooter || '').slice(0, 90),
    imageData,
    imageAssetId,
    imageFit: c.imageFit === 'contain' ? 'contain' : 'cover',
    imageOverlay: c.imageOverlay !== false,
    hideTitleOnImage: Boolean(c.hideTitleOnImage),
  };
}

export function normalizeStory(s) {
  const now = new Date().toISOString();
  const rawGenre = String(s.genre || 'Truyện ngắn').trim();
  const genre = normalizeGenre(rawGenre || 'Truyện ngắn');
  const color = typeof s.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(s.color) ? s.color : '#2f5d62';
  const contentType = CONTENT_TYPE_LABELS[s.contentType] ? s.contentType : 'story';
  const scienceField = isScienceType(contentType)
    ? mapLegacyScienceField(s.scienceField)
    : '';
  const religion = isReligionType(contentType)
    ? mapLegacyHumanitiesGroup(s.religion)
    : '';
  return {
    id: typeof s.id === 'string' && s.id ? s.id : uid('story'),
    contentType,
    scienceField,
    religion,
    references: String(s.references || ''),
    title: String(s.title || 'Truyện chưa đặt tên'),
    author: String(s.author || ''),
    genre,
    tags: parseTags(s.tags),
    color,
    cover: normalizeCover(s.cover, color),
    dailyGoal: Math.max(100, Math.min(50000, Number(s.dailyGoal) || 1000)),
    synopsis: String(s.synopsis || ''),
    sourceCatalogId: typeof s.sourceCatalogId === 'string' ? s.sourceCatalogId : '',
    published: Boolean(s.published),
    anonymous: Boolean(s.anonymous),
    allowComments: s.allowComments !== false,
    likes: Math.max(0, Math.floor(Number(s.likes) || 0)),
    likedByMe: Boolean(s.likedByMe),
    createdAt: safeIso(s.createdAt, now),
    updatedAt: safeIso(s.updatedAt, now),
    chapters:
      Array.isArray(s.chapters) && s.chapters.filter((c) => c && typeof c === 'object').length > 0
        ? s.chapters
            .filter((c) => c && typeof c === 'object')
            .map((c, idx) => ({
              id: typeof c.id === 'string' && c.id ? c.id : uid('ch'),
              title: String(c.title ?? `Chương ${idx + 1}`),
              status: STATUS_LABELS[c.status] ? c.status : 'draft',
              content: String(c.content ?? ''),
              updatedAt: safeIso(c.updatedAt, now),
            }))
        : [
            {
              id: uid('ch'),
              title: 'Chương 1',
              status: 'draft',
              content: '',
              updatedAt: now,
            },
          ],
    characters: Array.isArray(s.characters) ? s.characters.filter((n) => n && typeof n === 'object').map(normalizeNote) : [],
    world: Array.isArray(s.world) ? s.world.filter((n) => n && typeof n === 'object').map(normalizeNote) : [],
    outline: Array.isArray(s.outline) ? s.outline.filter((n) => n && typeof n === 'object').map(normalizeNote) : [],
    comments: Array.isArray(s.comments) ? s.comments.filter((c) => c && typeof c === 'object').map(normalizeComment) : [],
  };
}

export function normalizeNote(n) {
  return {
    id: typeof n.id === 'string' && n.id ? n.id : uid('note'),
    name: String(n.name || 'Chưa đặt tên'),
    tag: String(n.tag || ''),
    extra: String(n.extra || ''),
    chapterId: typeof n.chapterId === 'string' ? n.chapterId : '',
    detail: String(n.detail || ''),
  };
}

export function normalizeLibrary(data) {
  const stories = data.stories.map(normalizeStory);
  const rawUi = data.ui && typeof data.ui === 'object' ? data.ui : {};
  const ui = {
    theme: THEMES.includes(rawUi.theme) ? rawUi.theme : 'light',
    mode: ['write', 'read', 'notes', 'discover', 'science', 'religion', 'street'].includes(rawUi.mode) ? rawUi.mode : 'write',
    sidebarTab: ['chapters', 'characters', 'world', 'outline'].includes(rawUi.sidebarTab) ? rawUi.sidebarTab : 'chapters',
    sidebarCollapsed: Boolean(rawUi.sidebarCollapsed),
    readerScope: rawUi.readerScope === 'story' ? 'story' : 'chapter',
    readerFont: FONT_STACK_VARS[rawUi.readerFont] ? rawUi.readerFont : 'cambria',
    readerFontSize: Math.max(14, Math.min(28, Number(rawUi.readerFontSize) || 19)),
    readerLeading: ['1.6', '1.9', '2.15'].includes(String(rawUi.readerLeading)) ? String(rawUi.readerLeading) : '1.9',
    readerAlign: rawUi.readerAlign === 'left' ? 'left' : 'justify',
    readerWidth: ['narrow', 'medium', 'wide'].includes(rawUi.readerWidth) ? rawUi.readerWidth : 'medium',
    editorFont: FONT_STACK_VARS[rawUi.editorFont] ? rawUi.editorFont : 'cambria',
    editorFontSize: Math.max(14, Math.min(28, Number(rawUi.editorFontSize) || 18)),
    preferredGenres: Array.isArray(rawUi.preferredGenres)
      ? [...new Set(rawUi.preferredGenres.filter((g) => typeof g === 'string').map(normalizeGenre).filter((g) => DEFAULT_GENRES.includes(g)))]
      : [],
    likedCatalogIds: Array.isArray(rawUi.likedCatalogIds)
      ? [...new Set(rawUi.likedCatalogIds.filter((id) => typeof id === 'string' && id))]
      : [],
  };

  const dailyStats =
    data.dailyStats && data.dailyStats.date === todayKey()
      ? { date: todayKey(), wordsWritten: Math.max(0, Number(data.dailyStats.wordsWritten) || 0) }
      : { date: todayKey(), wordsWritten: 0 };

  const activeStory = stories.find((s) => s.id === data.activeStoryId) || stories[0] || null;
  const activeChapter = activeStory
    ? activeStory.chapters.find((c) => c.id === data.activeChapterId) || activeStory.chapters[0] || null
    : null;

  return {
    version: 1,
    activeStoryId: activeStory ? activeStory.id : null,
    activeChapterId: activeChapter ? activeChapter.id : null,
    ui,
    dailyStats,
    stories,
  };
}
