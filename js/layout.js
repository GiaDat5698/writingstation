import { STATUS_LABELS, THEMES } from './constants.js';

let streetModule = null;
let streetLoadPromise = null;
let streetWanted = false;

function loadBookStreet() {
  if (streetModule) return Promise.resolve(streetModule);
  if (streetLoadPromise) return streetLoadPromise;
  streetLoadPromise = import('./book-street.js')
    .then((mod) => {
      streetModule = mod;
      return mod;
    })
    .catch((err) => {
      streetLoadPromise = null;
      console.error('Failed to load Đường Sách module:', err);
      return null;
    });
  return streetLoadPromise;
}
import { renderCurrentlyReadingCard } from './currently-reading.js';
import { renderDiscover, renderReligionHub, renderScienceHub } from './discover-hubs.js';
import { moveChapter, renderEditor } from './editor.js';
import { openNoteDialog, renderNotesView } from './notes.js';
import { renderReader, stopAudiobook } from './reader-audio.js';
import { getActiveAccount, getActiveChapter, getActiveStory, scheduleSave, store, storyTotalWords, syncDailyDate } from './state.js';
import { selectChapter } from './story-dialogs.js';
import { $, $$, countChars, countWords, el, estimateReadMinutes, formatNumber } from './utils.js';

// ---------- Theme & Layout Controls ----------

export function applyTheme(theme) {
  const next = THEMES.includes(theme) ? theme : 'light';
  store.state.ui.theme = next;
  document.documentElement.setAttribute('data-theme', next);
  const sel = $('#themeSelect');
  if (sel) sel.value = next;
  scheduleSave();
}

export function applySidebarCollapsed() {
  const shell = $('#appShell');
  const collapsed = Boolean(store.state.ui.sidebarCollapsed);
  shell.classList.toggle('sidebar-collapsed', collapsed);
  $('#btnToggleSidebar').setAttribute('aria-expanded', String(!collapsed));
  $('#sidebarBackdrop').hidden = collapsed;
}

export function setMode(mode) {
  store.state.ui.mode = mode;
  $$('.mode-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.mode === mode);
  });

  const story = getActiveStory();
  const isFullPageMode = mode === 'discover' || mode === 'science' || mode === 'religion' || mode === 'street';
  const wasFullPage = $('#appShell').classList.contains('is-hub-mode');
  $('#appShell').classList.toggle('is-hub-mode', isFullPageMode);
  $('#appShell').classList.toggle('is-street-mode', mode === 'street');
  // Prevent the mobile/tablet sidebar backdrop from unexpectedly dimming the editor when leaving Phố Sách / hubs
  if (wasFullPage && !isFullPageMode && window.innerWidth <= 960) {
    store.state.ui.sidebarCollapsed = true;
    applySidebarCollapsed();
  }
  $('#emptyState').hidden = isFullPageMode || Boolean(story);
  $('#editorView').hidden = !story || mode !== 'write';
  $('#readerView').hidden = !story || mode !== 'read';
  $('#notesView').hidden = !story || mode !== 'notes';
  $('#discoverView').hidden = mode !== 'discover';
  $('#scienceView').hidden = mode !== 'science';
  $('#religionView').hidden = mode !== 'religion';
  const streetView = $('#streetView');
  if (streetView) streetView.hidden = mode !== 'street';

  if (mode === 'street') {
    stopAudiobook(false);
    streetWanted = true;
    if (streetModule) {
      streetModule.startBookStreet();
    } else {
      loadBookStreet().then((mod) => {
        if (mod && streetWanted && store.state.ui.mode === 'street') {
          mod.startBookStreet();
        }
      });
    }
  } else {
    streetWanted = false;
    if (streetModule) streetModule.stopBookStreet();
    if (mode === 'read') {
      renderReader();
    } else {
      stopAudiobook(false);
      if (mode === 'notes') renderNotesView();
      else if (mode === 'discover') {
        renderDiscover();
        renderCurrentlyReadingCard();
      }
      else if (mode === 'science') renderScienceHub();
      else if (mode === 'religion') renderReligionHub();
      else if (mode === 'write') renderEditor();
    }
  }
  scheduleSave();
}

export function setFocusMode(enabled) {
  const shell = $('#appShell');
  const on = Boolean(enabled);
  shell.classList.toggle('focus-mode', on);
  $('#focusHud').hidden = !on;
  if (on) {
    if (store.state.ui.mode !== 'write') setMode('write');
    updateStatusStats();
    $('#chapterContentInput').focus();
  }
}

// ---------- Rendering ----------

export function updateAccountTopbar() {
  const acc = getActiveAccount();
  const lbl = $('#topbarAccountLabel');
  const dot = $('#topbarAccountDot');
  if (!lbl || !dot) return;
  if (acc) {
    lbl.textContent = acc.penName || acc.handle;
    dot.style.background = acc.color || 'var(--accent)';
    $('#btnAccountModal').title = `Tài khoản: ${acc.penName || acc.handle} (${acc.handle})`;
  } else {
    lbl.textContent = 'Khách';
    dot.style.background = 'var(--text-faint)';
    $('#btnAccountModal').title = 'Tạo hoặc chuyển tài khoản ẩn danh';
  }
}

export function renderAll() {
  applyTheme(store.state.ui.theme);
  applySidebarCollapsed();
  updateAccountTopbar();

  const story = getActiveStory();
  $('#topbarStoryTitle').textContent = story ? story.title : 'Chưa có truyện';
  $('#topbarStoryDot').style.background = story ? story.color : 'var(--accent)';

  if (!story) {
    $('#emptyState').hidden = store.state.ui.mode === 'discover' || store.state.ui.mode === 'science' || store.state.ui.mode === 'religion' || store.state.ui.mode === 'street';
    $('#editorView').hidden = true;
    $('#readerView').hidden = true;
    $('#notesView').hidden = true;
    $('#discoverView').hidden = store.state.ui.mode !== 'discover';
    $('#scienceView').hidden = store.state.ui.mode !== 'science';
    $('#religionView').hidden = store.state.ui.mode !== 'religion';
    if (store.state.ui.mode === 'discover') renderDiscover();
    if (store.state.ui.mode === 'science') renderScienceHub();
    if (store.state.ui.mode === 'religion') renderReligionHub();
    $('#sidebarStoryCard').hidden = true;
    $('#sidebarList').replaceChildren(el('div', { className: 'sidebar-empty', text: 'Hãy tạo tác phẩm mới hoặc chọn ở Khám phá / KH – Kỹ thuật / XH – Nhân văn.' }));
    $('#btnSidebarAdd').disabled = true;
    updateStatusStats();
    return;
  }

  $('#sidebarStoryCard').hidden = false;
  $('#btnSidebarAdd').disabled = false;
  renderStoryStats();
  renderSidebar();
  setMode(store.state.ui.mode);
  updateStatusStats();
}

export function renderStoryStats() {
  syncDailyDate();
  const story = getActiveStory();
  if (!story) return;

  const total = storyTotalWords(story);
  $('#sidebarStoryGenre').textContent = story.genre || 'Truyện';
  $('#sidebarTotalWords').textContent = `${formatNumber(total)} từ`;
  $('#sidebarChapterCount').textContent = `${story.chapters.length} chương`;

  const goal = story.dailyGoal || 1000;
  const written = store.state.dailyStats.wordsWritten || 0;
  $('#goalText').textContent = `${formatNumber(written)} / ${formatNumber(goal)} từ`;
  const prog = $('#goalProgress');
  prog.max = goal;
  prog.value = Math.min(written, goal);
}

export function renderSidebar() {
  const story = getActiveStory();
  const tab = store.state.ui.sidebarTab || 'chapters';

  $$('.sidebar-tab').forEach((btn) => {
    const active = btn.dataset.stab === tab;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  const addLabels = {
    chapters: '+ Thêm chương mới',
    characters: '+ Thêm nhân vật',
    world: '+ Thêm bối cảnh',
    outline: '+ Thêm mục dàn ý',
  };
  $('#btnSidebarAdd').textContent = addLabels[tab] || '+ Thêm mới';

  const listEl = $('#sidebarList');
  if (!story) {
    listEl.replaceChildren();
    return;
  }

  const q = $('#sidebarSearch').value.trim().toLowerCase();

  if (tab === 'chapters') {
    const items = story.chapters
      .map((ch, index) => ({ ch, index }))
      .filter(({ ch }) => {
        if (!q) return true;
        return ch.title.toLowerCase().includes(q) || ch.content.toLowerCase().includes(q);
      });

    if (!items.length) {
      listEl.replaceChildren(el('div', { className: 'sidebar-empty', text: q ? 'Không tìm thấy chương khớp từ khóa.' : 'Chưa có chương nào.' }));
      return;
    }

    const nodes = items.map(({ ch, index }) => {
      const words = countWords(ch.content);
      const isCurrent = ch.id === store.state.activeChapterId;
      const canReorder = !q && story.chapters.length > 1;

      const row = el(
        'div',
        {
          className: `sidebar-item${isCurrent ? ' is-active' : ''}`,
          role: 'button',
          tabindex: '0',
          onClick: () => selectChapter(ch.id),
          onKeydown: (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              selectChapter(ch.id);
            }
          },
        },
        [
          el('div', { className: 'sidebar-item-main' }, [
            el('div', { className: 'sidebar-item-title', text: ch.title || `Chương ${index + 1}` }),
            el('div', { className: 'sidebar-item-sub' }, [
              el('span', { className: 'status-pill', dataset: { status: ch.status }, title: STATUS_LABELS[ch.status] }),
              el('span', { text: `${index + 1} · ${formatNumber(words)} từ` }),
            ]),
          ]),
          canReorder
            ? el('div', { className: 'reorder-btns' }, [
                el('button', {
                  type: 'button',
                  className: 'reorder-btn',
                  text: '▲',
                  title: 'Đưa chương lên',
                  'aria-label': 'Đưa chương lên',
                  disabled: index === 0,
                  onClick: (e) => {
                    e.stopPropagation();
                    moveChapter(index, -1);
                  },
                }),
                el('button', {
                  type: 'button',
                  className: 'reorder-btn',
                  text: '▼',
                  title: 'Đưa chương xuống',
                  'aria-label': 'Đưa chương xuống',
                  disabled: index === story.chapters.length - 1,
                  onClick: (e) => {
                    e.stopPropagation();
                    moveChapter(index, 1);
                  },
                }),
              ])
            : null,
        ]
      );
      return row;
    });
    listEl.replaceChildren(...nodes);
    return;
  }

  // Characters / World / Outline list in sidebar
  const collection = Array.isArray(story[tab]) ? story[tab] : [];
  const filtered = collection.filter((item) => {
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.tag.toLowerCase().includes(q) ||
      item.detail.toLowerCase().includes(q)
    );
  });

  if (!filtered.length) {
    listEl.replaceChildren(
      el('div', {
        className: 'sidebar-empty',
        text: q ? 'Không tìm thấy ghi chú khớp từ khóa.' : 'Chưa có mục nào. Bấm nút bên dưới để thêm!',
      })
    );
    return;
  }

  const nodes = filtered.map((item) =>
    el(
      'button',
      {
        type: 'button',
        className: 'sidebar-item',
        onClick: () => openNoteDialog(tab, item.id),
      },
      [
        el('div', { className: 'sidebar-item-main' }, [
          el('div', { className: 'sidebar-item-title', text: item.name }),
          el('div', { className: 'sidebar-item-sub' }, [
            el('span', { text: item.tag || item.extra || 'Chưa phân loại' }),
          ]),
        ]),
      ]
    )
  );
  listEl.replaceChildren(...nodes);
}

export function updateStatusStats() {
  const ch = getActiveChapter();
  const words = ch ? countWords(ch.content) : 0;
  const chars = ch ? countChars(ch.content) : 0;
  const mins = estimateReadMinutes(words);

  $('#statusWordCount').textContent = `${formatNumber(words)} từ`;
  $('#statusCharCount').textContent = `${formatNumber(chars)} ký tự`;
  $('#statusReadTime').textContent = mins ? `${mins} phút đọc` : '0 phút đọc';
  $('#focusWordCount').textContent = `${formatNumber(words)} từ`;
}
