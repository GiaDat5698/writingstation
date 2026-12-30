import { CONTENT_TYPE_LABELS, DEFAULT_GENRES, RELIGIONS, SCIENCE_FIELDS, isReligionType, isScienceType } from './constants.js';
import { createBookCover } from './discover-hubs.js';
import { addChapter, renderEditor } from './editor.js';
import { applySidebarCollapsed, renderAll, renderSidebar, setMode } from './layout.js';
import { renderReader } from './reader-audio.js';
import { getActiveAccount, getActiveStory, scheduleSave, store, storyTotalWords } from './state.js';
import { $, $$, displayAuthor, el, formatNumber, openDialogSafe } from './utils.js';

// ---------- Story & Chapter Actions ----------

export function selectStory(storyId) {
  const story = store.state.stories.find((s) => s.id === storyId);
  if (!story) return;
  store.state.activeStoryId = story.id;
  store.state.activeChapterId = story.chapters[0] ? story.chapters[0].id : null;
  store.activeReplyCommentId = null;
  store.readerTranslationOverride = null;
  if (!store.state.activeChapterId) {
    addChapter(false);
  }
  renderAll();
  scheduleSave();
}

export function selectChapter(chapterId) {
  const story = getActiveStory();
  if (!story) return;
  const exists = story.chapters.find((c) => c.id === chapterId);
  if (!exists) return;
  store.state.activeChapterId = chapterId;
  store.activeReplyCommentId = null;
  store.readerTranslationOverride = null;
  if (store.state.ui.mode === 'notes') {
    setMode('write');
  } else if (store.state.ui.mode === 'read') {
    renderReader();
  } else {
    renderEditor();
  }
  renderSidebar();
  // Auto-close mobile drawer
  if (window.innerWidth <= 900) {
    store.state.ui.sidebarCollapsed = true;
    applySidebarCollapsed();
  }
  scheduleSave();
}

// ---------- Dialogs ----------

export function setupDialogFallbacks() {
  // Fallback for browsers without <dialog closedby="any">
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of $$('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e, dialog)) dialog.close();
      });
    }
  }

  // Reset returnValue on close so stale values never leak
  // (dlgConfirm reads returnValue before resetting it in its own close listener)
  for (const dialog of $$('dialog')) {
    if (dialog.id === 'dlgConfirm') continue;
    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
    });
  }

  // Header close buttons inside form dialogs use type="button" so pressing Enter
  // submits the primary Save button instead of cancelling the dialog.
  for (const btn of $$('[data-close-dialog]')) {
    btn.addEventListener('click', () => {
      const dlg = btn.closest('dialog');
      if (dlg) dlg.close('cancel');
    });
  }
}

export function openConfirm(title, message, okLabel, onConfirm) {
  $('#dlgConfirmTitle').textContent = title;
  $('#dlgConfirmMessage').textContent = message;
  $('#btnConfirmOk').textContent = okLabel || 'Xác nhận';
  store.confirmCallback = onConfirm;
  openDialogSafe($('#dlgConfirm'));
}

export function renderLibraryContent() {
  const chipsEl = $('#libraryGenreChips');
  const list = $('#libraryList');
  const query = ($('#librarySearchInput').value || '').trim().toLowerCase();

  // Count stories per genre (including any custom genres from imported data)
  const genreCounts = new Map();
  store.state.stories.forEach((s) => {
    const g = (s.genre || 'Khác').trim();
    genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
  });

  if (store.libraryGenreFilter !== 'ALL' && !genreCounts.has(store.libraryGenreFilter)) {
    store.libraryGenreFilter = 'ALL';
  }

  const chipNodes = [
    el(
      'button',
      {
        type: 'button',
        className: 'genre-chip',
        'aria-pressed': String(store.libraryGenreFilter === 'ALL'),
        onClick: () => {
          store.libraryGenreFilter = 'ALL';
          renderLibraryContent();
        },
      },
      [
        el('span', { text: 'Tất cả' }),
        el('span', { className: 'genre-chip-count', text: `(${store.state.stories.length})` }),
      ]
    ),
  ];

  Array.from(genreCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'vi'))
    .forEach(([genre, count]) => {
      chipNodes.push(
        el(
          'button',
          {
            type: 'button',
            className: 'genre-chip',
            'aria-pressed': String(store.libraryGenreFilter === genre),
            onClick: () => {
              store.libraryGenreFilter = genre;
              renderLibraryContent();
            },
          },
          [
            el('span', { text: genre }),
            el('span', { className: 'genre-chip-count', text: `(${count})` }),
          ]
        )
      );
    });
  chipsEl.replaceChildren(...chipNodes);

  const filtered = store.state.stories.filter((story) => {
    const matchGenre = store.libraryGenreFilter === 'ALL' || (story.genre || 'Khác').trim() === store.libraryGenreFilter;
    if (!matchGenre) return false;
    if (!query) return true;
    const haystack = [
      story.title,
      displayAuthor(story),
      story.genre,
      story.scienceField || '',
      CONTENT_TYPE_LABELS[story.contentType] || '',
      story.synopsis,
      ...(story.tags || []),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(query);
  });

  if (!store.state.stories.length) {
    list.replaceChildren(el('p', { className: 'muted-text', text: 'Tủ truyện đang trống. Hãy tạo truyện mới!' }));
    return;
  }

  if (!filtered.length) {
    list.replaceChildren(el('p', { className: 'muted-text', text: 'Không tìm thấy truyện phù hợp với bộ lọc.' }));
    return;
  }

  const cards = filtered.map((story) => {
    const words = storyTotalWords(story);
    const commentCount = (story.comments || []).length;
    const likeCount = Math.max(0, Math.floor(Number(story.likes) || 0));
    const current = story.id === store.state.activeStoryId;
    const tags = Array.isArray(story.tags) ? story.tags : [];
    return el(
      'button',
      {
        type: 'button',
        className: `library-card${current ? ' is-current' : ''}`,
        onClick: () => {
          selectStory(story.id);
          $('#dlgLibrary').close();
        },
      },
      [
        createBookCover(story, 'book-cover-lib'),
        el('div', { className: 'library-card-body' }, [
          el('div', { className: 'library-card-title' }, [
            el('span', { text: story.title }),
          ]),
          el('div', {
            className: 'library-card-meta',
            text: `${displayAuthor(story)} · ${story.genre || 'Truyện'}${story.scienceField ? ` · ${story.scienceField}` : ''} · ${story.chapters.length} chương · ${formatNumber(words)} từ · ${commentCount} lời nhắn${likeCount > 0 ? ` · ♥ ${likeCount}` : ''}`,
          }),
          tags.length
            ? el(
                'div',
                { className: 'story-tags-row' },
                tags.slice(0, 3).map((t) => el('span', { className: 'story-tag-pill', text: `#${t}` }))
              )
            : null,
          story.synopsis ? el('div', { className: 'library-card-synopsis', text: story.synopsis }) : null,
        ]),
      ]
    );
  });
  list.replaceChildren(...cards);
}

export function openLibraryDialog() {
  renderLibraryContent();
  openDialogSafe($('#dlgLibrary'));
}

export function syncStoryScienceFields() {
  const type = $('#storyContentTypeInput').value;
  const isSci = isScienceType(type);
  const isRel = isReligionType(type);
  $('#storyScienceFieldWrap').hidden = !isSci;
  $('#storyReligionWrap').hidden = !isRel;
  $('#storyReferencesWrap').hidden = !(isSci || isRel);
}

export function openStoryDialog(storyId = null, defaultContentType = 'story') {
  store.editingStoryId = storyId;
  const story = storyId ? store.state.stories.find((s) => s.id === storyId) : null;
  const cType = story ? story.contentType || 'story' : defaultContentType;

  $('#dlgStoryTitle').textContent = story
    ? 'Chỉnh sửa thông tin tác phẩm'
    : isScienceType(cType) || isReligionType(cType)
    ? `Tạo ${CONTENT_TYPE_LABELS[cType].toLowerCase()}`
    : 'Tạo truyện / câu chuyện mới';
  const acc = getActiveAccount();
  $('#storyTitleInput').value = story ? story.title : '';
  $('#storyAuthorInput').value = story ? story.author : acc ? acc.penName || acc.handle : '';
  $('#storyContentTypeInput').value = cType;

  const sciSelect = $('#storyScienceFieldInput');
  sciSelect.replaceChildren(...SCIENCE_FIELDS.map((f) => el('option', { value: f, text: f })));
  sciSelect.value = story && story.scienceField ? story.scienceField : SCIENCE_FIELDS[0];

  const relSelect = $('#storyReligionInput');
  relSelect.replaceChildren(...RELIGIONS.map((r) => el('option', { value: r, text: r })));
  relSelect.value = story && story.religion ? story.religion : RELIGIONS[0];

  $('#storyReferencesInput').value = story ? story.references || '' : '';

  // Ensure any custom legacy genre stays selectable in the dropdown
  const genreSelect = $('#storyGenreInput');
  const desiredGenre = story
    ? story.genre || 'Truyện ngắn'
    : isScienceType(cType)
    ? 'Khoa học – Kỹ thuật'
    : isReligionType(cType)
    ? 'Xã hội – Nhân văn'
    : 'Truyện ngắn';
  const known = new Set(DEFAULT_GENRES);
  const options = [...DEFAULT_GENRES];
  if (!known.has(desiredGenre)) options.push(desiredGenre);
  genreSelect.replaceChildren(...options.map((g) => el('option', { value: g, text: g })));
  genreSelect.value = desiredGenre;

  syncStoryScienceFields();

  $('#storyTagsInput').value = story && Array.isArray(story.tags) ? story.tags.join(', ') : '';
  $('#storyGoalInput').value = story ? story.dailyGoal : 1000;
  $('#storyColorInput').value = story ? story.color : isScienceType(cType) ? '#2f5d62' : '#2f5d62';
  $('#storySynopsisInput').value = story ? story.synopsis : '';
  $('#storyPublishedInput').checked = story ? Boolean(story.published) : isScienceType(cType);
  $('#storyAnonymousInput').checked = story ? Boolean(story.anonymous) : acc ? acc.defaultAnonymous !== false : false;
  $('#storyAllowCommentsInput').checked = story ? story.allowComments !== false : true;
  $('#btnStoryDelete').hidden = !story;
  openDialogSafe($('#dlgStory'));
}
