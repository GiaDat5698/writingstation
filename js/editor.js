import { FONT_STACK_VARS } from './constants.js';
import { renderSidebar, renderStoryStats, setMode, updateStatusStats } from './layout.js';
import { updatePublishButton } from './reader-audio.js';
import { getActiveChapter, getActiveStory, persistNow, scheduleSave, showToast, store, syncDailyDate } from './state.js';
import { openConfirm } from './story-dialogs.js';
import { $, countWords, formatShortDate, uid } from './utils.js';

export function renderEditor() {
  if (editorStatsTimer) {
    clearTimeout(editorStatsTimer);
    editorStatsTimer = null;
  }
  const story = getActiveStory();
  const ch = getActiveChapter();
  if (!story || !ch) return;

  const idx = story.chapters.findIndex((c) => c.id === ch.id);
  $('#chapterIndexLabel').textContent = `Chương ${idx + 1}`;
  $('#chapterUpdatedLabel').textContent = ch.updatedAt ? `Cập nhật ${formatShortDate(ch.updatedAt)}` : '';
  $('#chapterTitleInput').value = ch.title;
  $('#chapterContentInput').value = ch.content;
  $('#chapterStatusSelect').value = ch.status;
  applyEditorTypography();
  updatePublishButton();
  store.lastEditorWordCount = countWords(ch.content);
  updateStatusStats();
  updateFindMatches();
}

export function applyEditorTypography() {
  const fontKey = FONT_STACK_VARS[store.state.ui.editorFont] ? store.state.ui.editorFont : 'cambria';
  const fontSize = Math.max(14, Math.min(28, Number(store.state.ui.editorFontSize) || 18));
  document.documentElement.style.setProperty('--editor-font-family', FONT_STACK_VARS[fontKey]);
  document.documentElement.style.setProperty('--editor-font-size', `${fontSize}px`);
  $('#editorFontSelect').value = fontKey === 'serif' ? 'cambria' : fontKey === 'sans' ? 'bevietnam' : fontKey;
  $('#editorFontSizeLabel').textContent = `${fontSize}px`;
}

export function addChapter(switchFocus = true) {
  const story = getActiveStory();
  if (!story) return;
  const num = story.chapters.length + 1;
  const ch = {
    id: uid('ch'),
    title: `Chương ${num}`,
    status: 'draft',
    content: '',
    updatedAt: new Date().toISOString(),
  };
  story.chapters.push(ch);
  story.updatedAt = ch.updatedAt;
  store.state.activeChapterId = ch.id;
  store.state.ui.sidebarTab = 'chapters';
  renderStoryStats();
  renderSidebar();
  setMode('write');
  persistNow();
  if (switchFocus) {
    const titleInput = $('#chapterTitleInput');
    titleInput.focus();
    titleInput.select();
  }
  showToast(`Đã tạo "${ch.title}"`);
}

export function duplicateActiveChapter() {
  const story = getActiveStory();
  const ch = getActiveChapter();
  if (!story || !ch) return;
  const idx = story.chapters.findIndex((c) => c.id === ch.id);
  const copy = {
    id: uid('ch'),
    title: `${ch.title} (bản sao)`,
    status: 'draft',
    content: ch.content,
    updatedAt: new Date().toISOString(),
  };
  story.chapters.splice(idx + 1, 0, copy);
  store.state.activeChapterId = copy.id;
  renderStoryStats();
  renderSidebar();
  renderEditor();
  persistNow();
  showToast('Đã nhân đôi chương');
}

export function moveChapter(index, delta) {
  const story = getActiveStory();
  if (!story) return;
  const target = index + delta;
  if (target < 0 || target >= story.chapters.length) return;
  const [item] = story.chapters.splice(index, 1);
  story.chapters.splice(target, 0, item);
  renderSidebar();
  if (store.state.ui.mode === 'write') renderEditor();
  persistNow();
}

export function confirmDeleteActiveChapter() {
  const story = getActiveStory();
  const ch = getActiveChapter();
  if (!story || !ch) return;
  if (story.chapters.length <= 1) {
    showToast('Truyện cần ít nhất 1 chương.');
    return;
  }
  openConfirm(
    'Xóa chương',
    `Bạn có chắc muốn xóa "${ch.title || 'chương này'}"? Thao tác này không thể hoàn tác.`,
    'Xóa chương',
    () => {
      const idx = story.chapters.findIndex((c) => c.id === ch.id);
      story.chapters.splice(idx, 1);
      const next = story.chapters[Math.min(idx, story.chapters.length - 1)];
      store.state.activeChapterId = next ? next.id : null;
      renderStoryStats();
      renderSidebar();
      renderEditor();
      persistNow();
      showToast('Đã xóa chương');
    }
  );
}

// ---------- Editor Formatting & Find/Replace ----------

export function applyFormat(fmt) {
  const ta = $('#chapterContentInput');
  if (!ta) return;
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  const val = ta.value;
  const selected = val.slice(start, end);

  let insert = '';
  let cursorStart = start;
  let cursorEnd = end;

  if (fmt === 'bold') {
    const inner = selected || 'chữ đậm';
    insert = `**${inner}**`;
    cursorStart = start + 2;
    cursorEnd = start + 2 + inner.length;
  } else if (fmt === 'italic') {
    const inner = selected || 'chữ nghiêng';
    insert = `*${inner}*`;
    cursorStart = start + 1;
    cursorEnd = start + 1 + inner.length;
  } else if (fmt === 'underline') {
    const inner = selected || 'chữ gạch chân';
    insert = `__${inner}__`;
    cursorStart = start + 2;
    cursorEnd = start + 2 + inner.length;
  } else if (fmt === 'strike') {
    const inner = selected || 'chữ gạch ngang';
    insert = `~~${inner}~~`;
    cursorStart = start + 2;
    cursorEnd = start + 2 + inner.length;
  } else if (fmt === 'mark') {
    const inner = selected || 'điểm nổi bật';
    insert = `==${inner}==`;
    cursorStart = start + 2;
    cursorEnd = start + 2 + inner.length;
  } else if (fmt === 'h2') {
    const inner = selected || 'Tiêu đề phụ';
    const prefix = start > 0 && val[start - 1] !== '\n' ? '\n\n' : '';
    insert = `${prefix}## ${inner}`;
    cursorStart = start + prefix.length + 3;
    cursorEnd = cursorStart + inner.length;
  } else if (fmt === 'quote') {
    const inner = selected || 'Lời trích dẫn...';
    const prefix = start > 0 && val[start - 1] !== '\n' ? '\n' : '';
    insert = `${prefix}> ${inner}`;
    cursorStart = start + prefix.length + 2;
    cursorEnd = cursorStart + inner.length;
  } else if (fmt === 'divider') {
    const prefix = start > 0 && val[start - 1] !== '\n' ? '\n\n' : '\n';
    insert = `${prefix}***\n\n`;
    cursorStart = start + insert.length;
    cursorEnd = cursorStart;
  }

  ta.focus();
  ta.setRangeText(insert, start, end, 'select');
  ta.setSelectionRange(cursorStart, cursorEnd);
  handleContentChange();
}

let editorStatsTimer = null;

export function handleContentChange() {
  const story = getActiveStory();
  const ch = getActiveChapter();
  if (!story || !ch) return;

  const val = $('#chapterContentInput').value;
  ch.content = val;
  const now = new Date().toISOString();
  ch.updatedAt = now;
  story.updatedAt = now;

  // Debounce heavy full-story word recount & regex find-match scans so typing stays instant
  const activeStoryId = story.id;
  const activeChapterId = ch.id;
  if (editorStatsTimer) clearTimeout(editorStatsTimer);
  editorStatsTimer = setTimeout(() => {
    editorStatsTimer = null;
    if (store.state.activeStoryId !== activeStoryId || store.state.activeChapterId !== activeChapterId) return;
    const currentWords = countWords(ch.content);
    const delta = currentWords - store.lastEditorWordCount;
    store.lastEditorWordCount = currentWords;
    if (delta > 0) {
      syncDailyDate();
      store.state.dailyStats.wordsWritten += delta;
    }
    const updatedEl = $('#chapterUpdatedLabel');
    if (updatedEl) updatedEl.textContent = `Cập nhật ${formatShortDate(now)}`;
    updateStatusStats();
    renderStoryStats();
    updateFindMatches();
  }, 160);

  scheduleSave();
}

export function toggleFindBar(forceOpen) {
  const bar = $('#findBar');
  const willOpen = typeof forceOpen === 'boolean' ? forceOpen : bar.hidden;
  bar.hidden = !willOpen;
  $('#btnToggleFind').setAttribute('aria-expanded', String(willOpen));
  if (willOpen) {
    const input = $('#findInput');
    input.focus();
    input.select();
    updateFindMatches();
  } else {
    store.findLastIndex = -1;
  }
}

export function updateFindMatches() {
  if ($('#findBar').hidden) return;
  const term = $('#findInput').value;
  const text = $('#chapterContentInput').value;
  if (!term) {
    $('#findCount').textContent = '0 kết quả';
    return;
  }
  const lowerText = text.toLowerCase();
  const lowerTerm = term.toLowerCase();
  let count = 0;
  let pos = 0;
  while ((pos = lowerText.indexOf(lowerTerm, pos)) !== -1) {
    count += 1;
    pos += lowerTerm.length;
  }
  $('#findCount').textContent = `${count} kết quả`;
}

export function findNext() {
  const term = $('#findInput').value;
  if (!term) return;
  const ta = $('#chapterContentInput');
  const text = ta.value.toLowerCase();
  const lowerTerm = term.toLowerCase();
  let idx = text.indexOf(lowerTerm, store.findLastIndex + 1);
  if (idx === -1) idx = text.indexOf(lowerTerm, 0);
  if (idx === -1) {
    showToast('Không tìm thấy từ khóa trong chương.');
    return;
  }
  store.findLastIndex = idx;
  ta.focus();
  ta.setSelectionRange(idx, idx + term.length);
}

export function replaceOne() {
  const term = $('#findInput').value;
  const replacement = $('#replaceInput').value;
  if (!term) return;
  const ta = $('#chapterContentInput');
  const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
  if (sel.toLowerCase() === term.toLowerCase()) {
    ta.setRangeText(replacement, ta.selectionStart, ta.selectionEnd, 'end');
    handleContentChange();
    store.findLastIndex = ta.selectionStart - 1;
    findNext();
  } else {
    findNext();
  }
}

export function replaceAll() {
  const term = $('#findInput').value;
  const replacement = $('#replaceInput').value;
  if (!term) return;
  const ta = $('#chapterContentInput');
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(escaped, 'gi');
  const matches = ta.value.match(re);
  if (!matches || !matches.length) {
    showToast('Không có từ nào để thay thế.');
    return;
  }
  ta.value = ta.value.replace(re, () => replacement);
  handleContentChange();
  showToast(`Đã thay thế ${matches.length} vị trí.`);
}
