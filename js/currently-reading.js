/* =====================================================================
   Notestory — "Currently Reading" Status & Shared Strip
   Lets users share what they are reading on Discover, Read view,
   and live on their avatar in Phố Sách (BroadcastChannel).
   ===================================================================== */

import { createBookCover } from './discover-hubs.js';
import { getActiveChapter, getActiveStory, showToast, store } from './state.js';
import { selectStory } from './story-dialogs.js';
import { $, displayAuthor, el } from './utils.js';

const READING_KEY = 'notestory_currently_reading_v1';

function loadReadingStatus() {
  try {
    const raw = localStorage.getItem(READING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.title) return null;
    return {
      storyId: String(parsed.storyId || ''),
      chapterId: String(parsed.chapterId || ''),
      title: String(parsed.title).slice(0, 120),
      author: String(parsed.author || '').slice(0, 80),
      genre: String(parsed.genre || 'Truyện ngắn').slice(0, 60),
      chapterIndex: Math.max(1, Number(parsed.chapterIndex) || 1),
      totalChapters: Math.max(1, Number(parsed.totalChapters) || 1),
      note: String(parsed.note || '').slice(0, 120),
      public: parsed.public !== false,
      updatedAt: String(parsed.updatedAt || new Date().toISOString()),
    };
  } catch {
    return null;
  }
}

function saveReadingStatus(status) {
  try {
    if (!status) localStorage.removeItem(READING_KEY);
    else localStorage.setItem(READING_KEY, JSON.stringify(status));
  } catch {
    // Ignore storage errors
  }
}

let readingStatus = loadReadingStatus();
let onStatusChange = null;

export function setReadingChangeListener(cb) {
  onStatusChange = typeof cb === 'function' ? cb : null;
}

function notifyChange() {
  saveReadingStatus(readingStatus);
  renderCurrentlyReadingCard();
  renderReaderReadingBadge();
  if (typeof onStatusChange === 'function') {
    onStatusChange(readingStatus);
  }
}

export function getCurrentlyReading() {
  return readingStatus;
}

export function getPublicReadingLabel() {
  if (!readingStatus || !readingStatus.public || !readingStatus.title) return '';
  const t = readingStatus.title.length > 22 ? `${readingStatus.title.slice(0, 21)}…` : readingStatus.title;
  return `📖 ${t}`;
}

export function setCurrentlyReading(story, chapter, customNote = null) {
  if (!story) return;
  const chapters = Array.isArray(story.chapters) ? story.chapters : [];
  const idx = chapter ? Math.max(0, chapters.findIndex((c) => c.id === chapter.id)) : 0;
  const keepNote = customNote !== null
    ? String(customNote).trim().slice(0, 120)
    : readingStatus && readingStatus.storyId === story.id
    ? readingStatus.note
    : '';
  const keepPublic = readingStatus ? readingStatus.public !== false : true;

  readingStatus = {
    storyId: story.id,
    chapterId: chapter ? chapter.id : chapters[0] ? chapters[0].id : '',
    title: story.title || 'Chưa đặt tên',
    author: displayAuthor(story),
    genre: story.genre || 'Truyện ngắn',
    chapterIndex: idx + 1,
    totalChapters: Math.max(1, chapters.length),
    note: keepNote,
    public: keepPublic,
    updatedAt: new Date().toISOString(),
  };
  notifyChange();
}

export function toggleCurrentlyReadingPublic() {
  if (!readingStatus) return;
  readingStatus.public = !readingStatus.public;
  readingStatus.updatedAt = new Date().toISOString();
  notifyChange();
  showToast(
    readingStatus.public
      ? 'Đã bật chia sẻ sách đang đọc trên Khám phá & Đường Sách!'
      : 'Đã chuyển trạng thái đang đọc sang riêng tư.'
  );
}

export function clearCurrentlyReading() {
  readingStatus = null;
  notifyChange();
  showToast('Đã gỡ trạng thái đang đọc.');
}

export function renderReaderReadingBadge() {
  const btn = $('#btnReaderNowReading');
  const lbl = $('#readerNowReadingLabel');
  if (!btn || !lbl) return;
  const story = getActiveStory();
  if (!story) {
    btn.hidden = true;
    return;
  }
  btn.hidden = false;
  const isThis = Boolean(readingStatus && readingStatus.storyId === story.id);
  btn.classList.toggle('is-active', isThis);
  btn.setAttribute('aria-pressed', String(isThis));
  lbl.textContent = isThis ? 'Đang đọc' : 'Đánh dấu đang đọc';
  btn.title = isThis
    ? 'Cuốn này đang hiện trong mục Đang đọc của bạn'
    : 'Cho mọi người biết bạn đang đọc cuốn này';
}

export function renderCurrentlyReadingCard() {
  const host = $('#currentlyReadingSection');
  if (!host) return;

  if (!readingStatus) {
    host.hidden = true;
    return;
  }

  host.hidden = false;
  const storyObj = (store.state.stories || []).find((s) => s.id === readingStatus.storyId) || {
    id: readingStatus.storyId,
    title: readingStatus.title,
    author: readingStatus.author,
    genre: readingStatus.genre,
    color: '#2f5d62',
    cover: {},
  };

  const pct = Math.min(100, Math.round((readingStatus.chapterIndex / readingStatus.totalChapters) * 100));

  const noteInput = el('input', {
    type: 'text',
    className: 'cr-note-input',
    maxlength: '120',
    value: readingStatus.note || '',
    placeholder: 'Thêm cảm nhận ngắn khi đang đọc (vd: hay quá, hợp trời mưa...)',
    'aria-label': 'Ghi chú sách đang đọc',
  });

  const noteForm = el(
    'form',
    {
      className: 'cr-note-form',
      onSubmit: (e) => {
        e.preventDefault();
        if (!readingStatus) return;
        readingStatus.note = noteInput.value.trim().slice(0, 120);
        readingStatus.updatedAt = new Date().toISOString();
        notifyChange();
        showToast('Đã cập nhật ghi chú đang đọc!');
      },
    },
    [
      noteInput,
      el('button', { type: 'submit', className: 'btn btn-secondary btn-sm', text: 'Lưu ghi chú' }),
    ]
  );

  const card = el('div', { className: 'cr-card' }, [
    el('div', { className: 'cr-cover-wrap' }, [
      createBookCover(storyObj, 'book-cover-card'),
    ]),
    el('div', { className: 'cr-body' }, [
      el('div', { className: 'cr-head' }, [
        el('span', {
          className: `cr-badge${readingStatus.public ? ' is-public' : ''}`,
          text: readingStatus.public ? '● Đang chia sẻ' : '○ Riêng tư',
        }),
        el('span', {
          className: 'cr-progress-text',
          text: `Chương ${readingStatus.chapterIndex} / ${readingStatus.totalChapters}`,
        }),
      ]),
      el('h3', { className: 'cr-title', text: readingStatus.title }),
      el('p', { className: 'cr-meta', text: `${readingStatus.genre} · ${readingStatus.author}` }),
      el('div', { className: 'cr-progress-bar', 'aria-hidden': 'true' }, [
        el('div', { className: 'cr-progress-fill', style: `width:${pct}%` }),
      ]),
      readingStatus.note ? el('p', { className: 'cr-quote', text: `“${readingStatus.note}”` }) : null,
      noteForm,
      el('div', { className: 'cr-actions' }, [
        el('button', {
          type: 'button',
          className: 'btn btn-primary btn-sm',
          text: 'Đọc tiếp',
          onClick: () => {
            const exists = (store.state.stories || []).some((s) => s.id === readingStatus.storyId);
            if (exists) {
              selectStory(readingStatus.storyId);
              $('#btnModeRead')?.click();
            } else {
              showToast('Tác phẩm này không còn trong tủ truyện hiện tại.');
            }
          },
        }),
        el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          text: readingStatus.public ? 'Chuyển riêng tư' : 'Chia sẻ công khai',
          onClick: toggleCurrentlyReadingPublic,
        }),
        el('button', {
          type: 'button',
          className: 'btn btn-ghost btn-sm',
          text: 'Gỡ',
          onClick: clearCurrentlyReading,
        }),
      ]),
    ]),
  ]);

  $('#currentlyReadingBody')?.replaceChildren(card);
}

export function bindCurrentlyReadingEvents() {
  $('#btnReaderNowReading')?.addEventListener('click', () => {
    const story = getActiveStory();
    const ch = getActiveChapter();
    if (!story) return;
    if (readingStatus && readingStatus.storyId === story.id) {
      toggleCurrentlyReadingPublic();
    } else {
      setCurrentlyReading(story, ch);
      showToast(`Đã chia sẻ: đang đọc "${story.title}"!`);
    }
  });
}
