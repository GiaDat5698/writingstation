import { openAccountDialog, renderCurrentAccountPanel, switchAccountTab, switchToAccount } from './account.js';
import { renderComments, setCommentMood } from './comments.js';
import { ANONYMOUS_LABEL, CONTENT_TYPE_LABELS, THEMES, THEME_LABELS, isReligionType, isScienceType } from './constants.js';
import { openCoverDialog } from './cover-studio.js';
import { bindCoverEvents } from './events-cover.js';
import { GENRE_EMBLEMS, renderDiscover, renderReligionHub, renderScienceHub, toggleItemLike } from './discover-hubs.js';
import { addChapter, applyEditorTypography, applyFormat, confirmDeleteActiveChapter, duplicateActiveChapter, findNext, handleContentChange, replaceAll, replaceOne, toggleFindBar, updateFindMatches } from './editor.js';
import { buildHtmlExport, buildMarkdownExport, buildTxtExport, downloadFile, exportNotestoryBackup, handleJsonImportFile, printCurrentSelection } from './export-backup.js';
import { applySidebarCollapsed, applyTheme, renderAll, renderSidebar, renderStoryStats, setFocusMode, setMode, updateAccountTopbar } from './layout.js';
import { openNoteDialog, renderNotesView } from './notes.js';
import { buildCurrentSpeechSegments, hasSpeechSupport, populateSpeechVoices, renderReader, speakCurrentSegment, stopAudiobook, toggleAudiobookPlayer, updateAudioUi, updatePublishButton, updateReaderProgress } from './reader-audio.js';
import { activeStorageKey, audioState, cover3dState, getActiveAccount, getActiveChapter, getActiveStory, persistNow, pushLibraryToServerNow, scheduleSave, showToast, store, wipeCurrentAccountLocalDb } from './state.js';
import { createRandomSaltHex, generateAnonymousHandle, hashPasswordSalted, normalizeCover, saveAccountsRegistry } from './storage.js';
import { openConfirm, openLibraryDialog, openStoryDialog, renderLibraryContent, selectChapter, syncStoryScienceFields } from './story-dialogs.js';
import { openTranslateDialog, runAutoTranslation } from './translate.js';
import { $, $$, isImeConfirm, openDialogSafe, parseTags, slugifyFilename, todayKey, uid } from './utils.js';

// ---------- Event Wiring ----------

export function bindEvents() {
  // Top bar
  $('#btnBrandHome').addEventListener('click', () => {
    if ($('#appShell').classList.contains('focus-mode')) setFocusMode(false);
    setMode('discover');
    const scroller = $('#discoverView .discover-scroll');
    if (scroller) scroller.scrollTo({ top: 0, behavior: 'smooth' });
  });

  $('#btnPortalWrite').addEventListener('click', () => openStoryDialog(null));
  $('#btnPortalScience')?.addEventListener('click', () => setMode('science'));
  $('#btnPortalReligion')?.addEventListener('click', () => setMode('religion'));
  $('#btnPortalStreet')?.addEventListener('click', () => setMode('street'));
  $('#btnFabBookStreet')?.addEventListener('click', () => setMode('street'));
  $('#btnPortalLibrary').addEventListener('click', openLibraryDialog);

  $('#btnToggleSidebar').addEventListener('click', () => {
    store.state.ui.sidebarCollapsed = !store.state.ui.sidebarCollapsed;
    applySidebarCollapsed();
    scheduleSave();
  });

  $('#sidebarBackdrop').addEventListener('click', () => {
    store.state.ui.sidebarCollapsed = true;
    applySidebarCollapsed();
  });

  $('#btnStoryMenu').addEventListener('click', openLibraryDialog);
  $('#btnEditStoryMeta').addEventListener('click', () => {
    const s = getActiveStory();
    if (s) openStoryDialog(s.id);
  });
  $('#btnOpenCoverSidebar').addEventListener('click', openCoverDialog);
  $('#btnOpenCoverEditor').addEventListener('click', openCoverDialog);

  bindCoverEvents();

  $$('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });

  $('#themeSelect').addEventListener('change', (e) => {
    applyTheme(e.target.value);
    showToast(`Đã đổi giao diện: ${THEME_LABELS[e.target.value] || e.target.value}`);
  });

  $('#btnFocusMode').addEventListener('click', () => setFocusMode(true));
  $('#btnExitFocus').addEventListener('click', () => setFocusMode(false));
  $('#btnFocusTheme').addEventListener('click', () => {
    const idx = THEMES.indexOf(store.state.ui.theme);
    const next = THEMES[(idx + 1) % THEMES.length];
    applyTheme(next);
    showToast(`Màu hiển thị: ${THEME_LABELS[next]}`);
  });

  $('#btnAccountModal').addEventListener('click', () => openAccountDialog(store.currentAccountId ? 'current' : 'create'));
  $$('[data-atab]').forEach((btn) => {
    btn.addEventListener('click', () => switchAccountTab(btn.dataset.atab));
  });
  $('#btnRandomHandle').addEventListener('click', () => {
    $('#accNewHandle').value = generateAnonymousHandle();
  });
  $('#formAccountCreate').addEventListener('submit', async (e) => {
    e.preventDefault();
    const handle = $('#accNewHandle').value.trim() || generateAnonymousHandle();
    const penName = $('#accNewPenName').value.trim();
    const password = $('#accNewPassword').value;
    const color = $('#accNewColor').value || '#2f5d62';
    const statusEl = $('#accCreateStatus');

    if (password && password.length < 4) {
      statusEl.textContent = 'Mật khẩu cần tối thiểu 4 ký tự.';
      statusEl.classList.add('is-error');
      return;
    }

    let passwordSalt = '';
    let passwordHash = '';
    if (password) {
      try {
        passwordSalt = createRandomSaltHex();
        passwordHash = await hashPasswordSalted(password, passwordSalt);
      } catch (err) {
        statusEl.textContent = err.message;
        statusEl.classList.add('is-error');
        return;
      }
    }

    const newAcc = {
      id: uid('acc'),
      handle,
      penName,
      color,
      defaultAnonymous: true,
      passwordSalt,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    store.accounts.push(newAcc);
    try {
      saveAccountsRegistry(store.accounts);
    } catch {
      statusEl.textContent = 'Không thể lưu tài khoản (bộ nhớ trình duyệt đầy?).';
      statusEl.classList.add('is-error');
      return;
    }

    $('#accNewPassword').value = '';
    $('#accNewPenName').value = '';
    $('#accNewHandle').value = '';
    statusEl.classList.remove('is-error');
    switchToAccount(newAcc.id);
    openStoryDialog(null);
  });

  $('#formAccountProfile').addEventListener('submit', (e) => {
    e.preventDefault();
    const acc = getActiveAccount();
    if (!acc) return;
    acc.penName = $('#accEditPenName').value.trim();
    acc.defaultAnonymous = $('#accEditDefaultAnon').checked;
    saveAccountsRegistry(store.accounts);
    updateAccountTopbar();
    renderCurrentAccountPanel();
    showToast('Đã cập nhật thông tin tài khoản.');
  });

  $('#btnAccountLogout').addEventListener('click', () => switchToAccount(''));

  $('#btnAccountDelete').addEventListener('click', () => {
    const acc = getActiveAccount();
    if (!acc) return;
    const label = acc.penName || acc.handle;
    $('#dlgAccount').close();
    openConfirm(
      'Xóa tài khoản cục bộ?',
      `Xóa vĩnh viễn tài khoản "${label}" cùng toàn bộ tác phẩm lưu trong tài khoản này?`,
      'Xóa tài khoản',
      () => {
        try {
          localStorage.removeItem(`butmuc_account_data_${acc.id}`);
        } catch {
          // Ignore
        }
        store.accounts = store.accounts.filter((a) => a.id !== acc.id);
        saveAccountsRegistry(store.accounts);
        switchToAccount('');
        showToast('Đã xóa tài khoản cục bộ.');
      }
    );
  });

  $('#formAccountLogin').addEventListener('submit', async (e) => {
    e.preventDefault();
    const acc = store.accounts.find((a) => a.id === store.pendingLoginAccountId);
    if (!acc) return;
    const pw = $('#accLoginPassword').value;
    const errEl = $('#accLoginError');
    try {
      const hash = await hashPasswordSalted(pw, acc.passwordSalt || '');
      if (hash !== acc.passwordHash) {
        errEl.textContent = 'Mật khẩu không đúng.';
        return;
      }
      errEl.textContent = '';
      $('#accLoginPassword').value = '';
      switchToAccount(acc.id);
    } catch (err) {
      errEl.textContent = err.message;
    }
  });

  $('#btnExportModal').addEventListener('click', () => {
    if (!getActiveStory()) {
      store.pendingJsonImportMode = 'merge';
      $('#jsonFileInput').click();
      return;
    }
    openDialogSafe($('#dlgExport'));
  });

  $('#btnShortcuts').addEventListener('click', () => openDialogSafe($('#dlgShortcuts')));

  // Empty state
  $('#btnEmptyNewStory').addEventListener('click', () => openStoryDialog(null));
  $('#btnEmptyImport').addEventListener('click', () => {
    store.pendingJsonImportMode = 'merge';
    $('#jsonFileInput').click();
  });

  // Sidebar tabs & search
  $$('.sidebar-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.stab;
      store.state.ui.sidebarTab = tab;
      renderSidebar();
      if (store.state.ui.mode === 'notes' && tab !== 'chapters') {
        renderNotesView();
      }
      scheduleSave();
    });
  });

  $('#sidebarSearch').addEventListener('input', () => renderSidebar());
  $('#sidebarSearch').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && isImeConfirm(e)) {
      e.preventDefault();
    }
  });

  $('#btnSidebarAdd').addEventListener('click', () => {
    if (!getActiveStory()) {
      openStoryDialog(null);
      return;
    }
    const tab = store.state.ui.sidebarTab || 'chapters';
    if (tab === 'chapters') addChapter(true);
    else openNoteDialog(tab, null);
  });

  // Editor toolbar
  $$('.tool-btn[data-fmt]').forEach((btn) => {
    btn.addEventListener('click', () => applyFormat(btn.dataset.fmt));
  });

  $('#chapterStatusSelect').addEventListener('change', (e) => {
    const ch = getActiveChapter();
    if (!ch) return;
    ch.status = e.target.value;
    renderSidebar();
    scheduleSave();
  });

  $('#btnToggleFind').addEventListener('click', () => toggleFindBar());
  $('#btnCloseFind').addEventListener('click', () => toggleFindBar(false));
  $('#findInput').addEventListener('input', () => {
    store.findLastIndex = -1;
    updateFindMatches();
  });
  $('#findInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (isImeConfirm(e)) return;
      findNext();
    }
  });
  $('#replaceInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (isImeConfirm(e)) return;
      replaceOne();
    }
  });
  $('#btnFindNext').addEventListener('click', findNext);
  $('#btnReplaceOne').addEventListener('click', replaceOne);
  $('#btnReplaceAll').addEventListener('click', replaceAll);

  $('#btnTogglePublish').addEventListener('click', () => {
    const story = getActiveStory();
    if (!story) return;
    story.published = !story.published;
    story.updatedAt = new Date().toISOString();
    updatePublishButton();
    persistNow(true);
    showToast(
      story.published
        ? 'Đã đăng câu chuyện lên mục Khám phá (lưu cục bộ trên trình duyệt này).'
        : 'Đã chuyển câu chuyện về chế độ riêng tư.'
    );
  });
  $('#btnDuplicateChapter').addEventListener('click', duplicateActiveChapter);
  $('#btnDeleteChapter').addEventListener('click', confirmDeleteActiveChapter);

  // Editor fields
  $('#chapterTitleInput').addEventListener('input', (e) => {
    const ch = getActiveChapter();
    if (!ch) return;
    ch.title = e.target.value;
    ch.updatedAt = new Date().toISOString();
    renderSidebar();
    scheduleSave();
  });

  $('#chapterTitleInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      if (isImeConfirm(e)) return;
      e.preventDefault();
      $('#chapterContentInput').focus();
    }
  });

  $('#chapterContentInput').addEventListener('input', handleContentChange);

  // Reader controls
  $('#btnReaderScopeChapter').addEventListener('click', () => {
    store.state.ui.readerScope = 'chapter';
    renderReader();
    scheduleSave();
  });
  $('#btnReaderScopeStory').addEventListener('click', () => {
    store.state.ui.readerScope = 'story';
    renderReader();
    scheduleSave();
  });
  $('#readerFontSelect').addEventListener('change', (e) => {
    store.state.ui.readerFont = e.target.value;
    renderReader();
    scheduleSave();
  });
  $('#readerWidthSelect').addEventListener('change', (e) => {
    store.state.ui.readerWidth = e.target.value;
    renderReader();
    scheduleSave();
  });
  $('#btnFontDec').addEventListener('click', () => {
    store.state.ui.readerFontSize = Math.max(14, (store.state.ui.readerFontSize || 19) - 1);
    renderReader();
    scheduleSave();
  });
  $('#btnFontInc').addEventListener('click', () => {
    store.state.ui.readerFontSize = Math.min(28, (store.state.ui.readerFontSize || 19) + 1);
    renderReader();
    scheduleSave();
  });
  $('#btnReaderPrint').addEventListener('click', () => printCurrentSelection(store.state.ui.readerScope));
  $('#btnToggleAudiobook').addEventListener('click', toggleAudiobookPlayer);
  $('#btnCloseAudiobook').addEventListener('click', () => stopAudiobook(true));
  $('#btnAudioPlayPause').addEventListener('click', () => {
    if (!hasSpeechSupport()) return;
    if (audioState.playing && !audioState.paused) {
      window.speechSynthesis.pause();
      audioState.paused = true;
      updateAudioUi();
    } else if (audioState.paused) {
      window.speechSynthesis.resume();
      audioState.paused = false;
      updateAudioUi();
    } else {
      if (!audioState.segments.length) audioState.segments = buildCurrentSpeechSegments();
      if (!audioState.segments.length) return;
      speakCurrentSegment();
    }
  });
  $('#btnAudioStop').addEventListener('click', () => {
    stopAudiobook(false);
    audioState.index = 0;
    updateAudioUi();
  });
  $('#btnAudioPrev').addEventListener('click', () => {
    if (!audioState.segments.length) return;
    audioState.index = Math.max(0, audioState.index - 1);
    if (audioState.playing) speakCurrentSegment();
    else updateAudioUi();
  });
  $('#btnAudioNext').addEventListener('click', () => {
    if (!audioState.segments.length) return;
    audioState.index = Math.min(audioState.segments.length - 1, audioState.index + 1);
    if (audioState.playing) speakCurrentSegment();
    else updateAudioUi();
  });
  $('#audioVoiceSelect').addEventListener('change', (e) => {
    audioState.voiceURI = e.target.value;
    if (audioState.playing && !audioState.paused) speakCurrentSegment();
  });
  $('#audioRateSelect').addEventListener('change', (e) => {
    audioState.rate = Math.max(0.5, Math.min(2.5, Number(e.target.value) || 1));
    if (audioState.playing && !audioState.paused) speakCurrentSegment();
  });
  if (hasSpeechSupport() && typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      if (audioState.open) populateSpeechVoices();
    });
  }
  $('#btnOpenTranslateReader').addEventListener('click', openTranslateDialog);
  $('#btnOpenTranslateEditor').addEventListener('click', openTranslateDialog);
  $('#btnExitTranslationView').addEventListener('click', () => {
    store.readerTranslationOverride = null;
    renderReader();
  });

  // Editor typography controls
  $('#editorFontSelect').addEventListener('change', (e) => {
    store.state.ui.editorFont = e.target.value;
    applyEditorTypography();
    scheduleSave();
  });
  $('#btnEditorFontDec').addEventListener('click', () => {
    store.state.ui.editorFontSize = Math.max(14, (Number(store.state.ui.editorFontSize) || 18) - 1);
    applyEditorTypography();
    scheduleSave();
  });
  $('#btnEditorFontInc').addEventListener('click', () => {
    store.state.ui.editorFontSize = Math.min(28, (Number(store.state.ui.editorFontSize) || 18) + 1);
    applyEditorTypography();
    scheduleSave();
  });

  // Reader leading & alignment controls
  $('#readerLeadingSelect').addEventListener('change', (e) => {
    store.state.ui.readerLeading = e.target.value;
    renderReader();
    scheduleSave();
  });
  $('#btnReaderAlign').addEventListener('click', () => {
    store.state.ui.readerAlign = store.state.ui.readerAlign === 'left' ? 'justify' : 'left';
    renderReader();
    scheduleSave();
  });

  // Translation modal actions
  $('#dlgTranslate').addEventListener('close', () => {
    if (store.activeTranslateAbort) {
      store.activeTranslateAbort.abort();
      store.activeTranslateAbort = null;
    }
    $('#btnRunTranslate').disabled = false;
  });
  $('#btnRunTranslate').addEventListener('click', runAutoTranslation);
  $('#btnOpenGoogleTranslate').addEventListener('click', () => {
    const src = $('#translateSourceSelect').value || 'auto';
    const tgt = $('#translateTargetSelect').value || 'en';
    const raw = $('#translateSourcePreview').value.slice(0, 4500);
    const url = `https://translate.google.com/?sl=${encodeURIComponent(src)}&tl=${encodeURIComponent(tgt)}&text=${encodeURIComponent(raw)}&op=translate`;
    window.open(url, '_blank', 'noopener,noreferrer');
  });
  $('#btnCopySourceText').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('#translateSourcePreview').value);
      showToast('Đã sao chép bản gốc.');
    } catch {
      showToast('Không thể truy cập clipboard tự động.');
    }
  });
  $('#btnCopyTranslation').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(store.lastTranslatedOutput);
      showToast('Đã sao chép bản dịch.');
    } catch {
      showToast('Không thể truy cập clipboard tự động.');
    }
  });
  $('#btnApplyTranslationReader').addEventListener('click', () => {
    if (!store.lastTranslatedOutput) return;
    store.readerTranslationOverride = {
      targetLang: $('#translateTargetSelect').value,
      text: store.lastTranslatedOutput,
    };
    store.state.ui.readerScope = 'chapter';
    $('#dlgTranslate').close();
    setMode('read');
  });
  $('#btnSaveTranslatedChapter').addEventListener('click', () => {
    const story = getActiveStory();
    const ch = getActiveChapter();
    if (!story || !store.lastTranslatedOutput) return;
    const tgt = $('#translateTargetSelect').value;
    const now = new Date().toISOString();
    const newCh = {
      id: uid('ch'),
      title: `${ch ? ch.title : 'Bản dịch'} (${tgt.toUpperCase()})`,
      status: 'draft',
      content: store.lastTranslatedOutput,
      updatedAt: now,
    };
    story.chapters.push(newCh);
    story.updatedAt = now;
    store.state.activeChapterId = newCh.id;
    store.readerTranslationOverride = null;
    $('#dlgTranslate').close();
    renderStoryStats();
    renderSidebar();
    setMode('write');
    persistNow(true);
    showToast(`Đã lưu bản dịch thành chương "${newCh.title}".`);
  });
  $('#btnReaderLike')?.addEventListener('click', () => {
    const story = getActiveStory();
    if (!story) return;
    toggleItemLike({ source: 'mine', id: story.id, title: story.title });
  });
  $('#btnScrollComments').addEventListener('click', () => {
    $('#readerComments').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('#readerScroll').addEventListener('scroll', updateReaderProgress);

  // Reader comments controls
  $('#commentsFilterSelect').addEventListener('change', renderComments);
  $('#commentsSortSelect').addEventListener('change', renderComments);

  $$('#commentMoodPicker .mood-btn').forEach((btn) => {
    btn.addEventListener('click', () => setCommentMood(btn.dataset.mood));
  });

  $('#commentAuthorInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && isImeConfirm(e)) e.preventDefault();
  });

  $('#formComment').addEventListener('submit', (e) => {
    e.preventDefault();
    const story = getActiveStory();
    const ch = getActiveChapter();
    if (!story || story.allowComments === false) return;

    const body = $('#commentBodyInput').value.trim();
    if (!body) {
      $('#commentBodyInput').focus();
      return;
    }

    const author = $('#commentAuthorInput').value.trim() || 'Người đọc ẩn danh';
    const attachChapter = $('#commentAttachChapter').checked && ch;
    if (!Array.isArray(story.comments)) story.comments = [];

    story.comments.push({
      id: uid('cmt'),
      chapterId: attachChapter ? ch.id : '',
      author,
      mood: store.selectedCommentMood,
      body,
      likes: 0,
      likedByMe: false,
      createdAt: new Date().toISOString(),
      replies: [],
    });

    $('#commentBodyInput').value = '';
    setCommentMood('empathy');
    persistNow(true);
    renderComments();
    showToast('Cảm ơn bạn đã gửi lời khích lệ!');
  });

  // Library search
  $('#librarySearchInput').addEventListener('input', renderLibraryContent);
  $('#librarySearchInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && isImeConfirm(e)) e.preventDefault();
  });

  // Discover / Recommendations controls
  $('#btnOpenDiscoverFromReader').addEventListener('click', () => setMode('discover'));
  const newStoryBtn = $('#btnDiscoverNewStory');
  if (newStoryBtn) newStoryBtn.addEventListener('click', () => openStoryDialog(null));
  $('#btnClearTaste').addEventListener('click', () => {
    store.state.ui.preferredGenres = [];
    scheduleSave();
    renderDiscover();
    showToast('Đã đặt lại sở thích thể loại.');
  });
  $('#discoverSourceSelect').addEventListener('change', renderDiscover);
  $('#discoverSortSelect').addEventListener('change', renderDiscover);

  // Science Hub controls
  $('#btnScienceNewArticle').addEventListener('click', () => openStoryDialog(null, 'science_article'));
  $('#btnScienceNewAnalysis').addEventListener('click', () => openStoryDialog(null, 'science_analysis'));
  $('#btnScienceNewBook').addEventListener('click', () => openStoryDialog(null, 'science_book'));
  $('#scienceTypeSelect').addEventListener('change', renderScienceHub);
  $('#scienceSourceSelect').addEventListener('change', renderScienceHub);
  $('#scienceSearchInput').addEventListener('input', renderScienceHub);
  $('#scienceSearchInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && isImeConfirm(e)) e.preventDefault();
  });
  $('#storyContentTypeInput').addEventListener('change', () => {
    syncStoryScienceFields();
    const t = $('#storyContentTypeInput').value;
    const gSel = $('#storyGenreInput');
    if (isScienceType(t) || isReligionType(t)) {
      gSel.value = CONTENT_TYPE_LABELS[t];
    } else if (Object.values(CONTENT_TYPE_LABELS).includes(gSel.value)) {
      gSel.value = 'Truyện ngắn';
    }
  });

  // Religion Hub controls
  $('#btnReligionNewBook').addEventListener('click', () => openStoryDialog(null, 'religion_book'));
  $('#religionSourceSelect').addEventListener('change', renderReligionHub);
  $('#religionSearchInput').addEventListener('input', renderReligionHub);
  $('#religionSearchInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && isImeConfirm(e)) e.preventDefault();
  });

  $('#btnReaderPrev').addEventListener('click', () => {
    const story = getActiveStory();
    const ch = getActiveChapter();
    if (!story || !ch) return;
    const idx = story.chapters.findIndex((c) => c.id === ch.id);
    if (idx > 0) selectChapter(story.chapters[idx - 1].id);
  });
  $('#btnReaderNext').addEventListener('click', () => {
    const story = getActiveStory();
    const ch = getActiveChapter();
    if (!story || !ch) return;
    const idx = story.chapters.findIndex((c) => c.id === ch.id);
    if (idx >= 0 && idx < story.chapters.length - 1) selectChapter(story.chapters[idx + 1].id);
  });

  // Notes view
  $$('.notes-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.state.ui.sidebarTab = btn.dataset.ntype;
      renderSidebar();
      renderNotesView();
      scheduleSave();
    });
  });
  $('#btnNotesAdd').addEventListener('click', () => {
    const type = ['characters', 'world', 'outline'].includes(store.state.ui.sidebarTab)
      ? store.state.ui.sidebarTab
      : 'characters';
    openNoteDialog(type, null);
  });

  // Library dialog
  $('#btnLibNewStory').addEventListener('click', () => {
    $('#dlgLibrary').close();
    openStoryDialog(null);
  });

  // Story form dialog
  $('#formStory').addEventListener('submit', (e) => {
    const submitterVal = e.submitter ? e.submitter.value : 'save';
    if (submitterVal !== 'save') return;

    const title = $('#storyTitleInput').value.trim();
    if (!title) {
      e.preventDefault();
      $('#storyTitleInput').focus();
      return;
    }
    const now = new Date().toISOString();
    const contentType = $('#storyContentTypeInput').value || 'story';
    const data = {
      contentType,
      scienceField: isScienceType(contentType) ? $('#storyScienceFieldInput').value : '',
      religion: isReligionType(contentType) ? $('#storyReligionInput').value : '',
      references: isScienceType(contentType) || isReligionType(contentType) ? $('#storyReferencesInput').value.trim() : '',
      title,
      author: $('#storyAuthorInput').value.trim(),
      genre: $('#storyGenreInput').value.trim() || 'Truyện ngắn',
      tags: parseTags($('#storyTagsInput').value),
      dailyGoal: Math.max(100, Math.min(50000, Number($('#storyGoalInput').value) || 1000)),
      color: $('#storyColorInput').value || '#2f5d62',
      synopsis: $('#storySynopsisInput').value.trim(),
      published: $('#storyPublishedInput').checked,
      anonymous: $('#storyAnonymousInput').checked,
      allowComments: $('#storyAllowCommentsInput').checked,
    };

    if (store.editingStoryId) {
      const story = store.state.stories.find((s) => s.id === store.editingStoryId);
      if (story) {
        Object.assign(story, data, { updatedAt: now });
        showToast('Đã cập nhật thông tin truyện.');
      }
    } else {
      const chId = uid('ch');
      const newStory = {
        id: uid('story'),
        ...data,
        createdAt: now,
        updatedAt: now,
        chapters: [
          { id: chId, title: 'Chương 1', status: 'draft', content: '', updatedAt: now },
        ],
        characters: [],
        world: [],
        outline: [],
        comments: [],
      };
      store.state.stories.push(newStory);
      store.state.activeStoryId = newStory.id;
      store.state.activeChapterId = chId;
      store.state.ui.mode = 'write';
      store.state.ui.sidebarTab = 'chapters';
      showToast(`Đã tạo truyện "${title}".`);
    }
    persistNow();
    renderAll();
  });

  $('#btnStoryDelete').addEventListener('click', () => {
    const story = store.state.stories.find((s) => s.id === store.editingStoryId);
    if (!story) return;
    $('#dlgStory').close();
    openConfirm(
      'Xóa truyện',
      `Xóa vĩnh viễn "${story.title}" cùng toàn bộ chương và hồ sơ nhân vật? Hãy sao lưu JSON nếu cần.`,
      'Xóa vĩnh viễn',
      () => {
        store.state.stories = store.state.stories.filter((s) => s.id !== story.id);
        const next = store.state.stories[0] || null;
        store.state.activeStoryId = next ? next.id : null;
        store.state.activeChapterId = next && next.chapters[0] ? next.chapters[0].id : null;
        persistNow();
        renderAll();
        showToast('Đã xóa truyện.');
      }
    );
  });

  // Note form dialog
  $('#formNote').addEventListener('submit', (e) => {
    const submitterVal = e.submitter ? e.submitter.value : 'save';
    if (submitterVal !== 'save') return;

    const story = getActiveStory();
    if (!story) return;
    const name = $('#noteNameInput').value.trim();
    if (!name) {
      e.preventDefault();
      $('#noteNameInput').focus();
      return;
    }

    const { type, id } = store.editingNoteContext;
    const list = Array.isArray(story[type]) ? story[type] : (story[type] = []);
    const payload = {
      name,
      tag: $('#noteTagInput').value.trim(),
      extra: type === 'outline' ? '' : $('#noteExtraInput').value.trim(),
      chapterId: type === 'outline' ? $('#noteChapterSelect').value : '',
      detail: $('#noteDetailInput').value.trim(),
    };

    if (id) {
      const existing = list.find((item) => item.id === id);
      if (existing) Object.assign(existing, payload);
      showToast('Đã cập nhật hồ sơ.');
    } else {
      list.push({ id: uid('note'), ...payload });
      showToast('Đã thêm hồ sơ mới.');
    }

    story.updatedAt = new Date().toISOString();
    persistNow();
    renderSidebar();
    if (store.state.ui.mode === 'notes') renderNotesView();
  });

  $('#btnNoteDelete').addEventListener('click', () => {
    const story = getActiveStory();
    if (!story) return;
    const { type, id } = store.editingNoteContext;
    if (!id) return;
    const item = (story[type] || []).find((n) => n.id === id);
    $('#dlgNote').close();
    openConfirm(
      'Xóa hồ sơ',
      `Bạn có chắc muốn xóa "${item ? item.name : 'mục này'}"?`,
      'Xóa',
      () => {
        story[type] = (story[type] || []).filter((n) => n.id !== id);
        persistNow();
        renderSidebar();
        if (store.state.ui.mode === 'notes') renderNotesView();
        showToast('Đã xóa hồ sơ.');
      }
    );
  });

  // Export & Backup buttons
  $('#btnExportMd').addEventListener('click', () => {
    const story = getActiveStory();
    if (!story) return;
    const scope = $('#exportScopeSelect').value;
    const includeNotes = $('#exportIncludeNotes').checked;
    const md = buildMarkdownExport(story, scope, includeNotes);
    const fname = scope === 'chapter' && getActiveChapter()
      ? `${slugifyFilename(story.title)}-${slugifyFilename(getActiveChapter().title)}.md`
      : `${slugifyFilename(story.title)}.md`;
    downloadFile(fname, md, 'text/markdown;charset=utf-8');
    showToast('Đã tải file Markdown (.md).');
  });

  $('#btnExportTxt').addEventListener('click', () => {
    const story = getActiveStory();
    if (!story) return;
    const scope = $('#exportScopeSelect').value;
    const txt = buildTxtExport(story, scope);
    const fname = scope === 'chapter' && getActiveChapter()
      ? `${slugifyFilename(story.title)}-${slugifyFilename(getActiveChapter().title)}.txt`
      : `${slugifyFilename(story.title)}.txt`;
    downloadFile(fname, txt, 'text/plain;charset=utf-8');
    showToast('Đã tải file TXT (.txt).');
  });

  $('#btnExportHtml').addEventListener('click', () => {
    const story = getActiveStory();
    if (!story) return;
    const scope = $('#exportScopeSelect').value;
    const html = buildHtmlExport(story, scope);
    const fname = scope === 'chapter' && getActiveChapter()
      ? `${slugifyFilename(story.title)}-${slugifyFilename(getActiveChapter().title)}.html`
      : `${slugifyFilename(story.title)}.html`;
    downloadFile(fname, html, 'text/html;charset=utf-8');
    showToast('Đã tải file HTML (.html) — mở bằng trình duyệt để đọc hoặc in PDF.');
  });

  $('#btnExportPrint').addEventListener('click', () => {
    const scope = $('#exportScopeSelect').value;
    $('#dlgExport').close();
    setTimeout(() => printCurrentSelection(scope), 80);
  });

  $('#btnBackupNotestory')?.addEventListener('click', () => {
    exportNotestoryBackup();
  });

  $('#btnSyncServerNow')?.addEventListener('click', async () => {
    const ok = await pushLibraryToServerNow(false);
    if (!ok) {
      showToast('Không thể lưu vào IndexedDB trên trình duyệt này (đã dùng localStorage).', 3500);
    }
  });

  $('#btnBackupJson').addEventListener('click', () => {
    const stamp = todayKey();
    downloadFile(`notestory-backup-${stamp}.json`, JSON.stringify(store.state, null, 2), 'application/json;charset=utf-8');
    showToast('Đã tải bản sao lưu cá nhân đầy đủ (.json).');
  });

  $('#btnBackupJsonPublic').addEventListener('click', () => {
    const stamp = todayKey();
    const sanitizedStories = store.state.stories
      .filter((s) => Boolean(s.published))
      .map((s) => ({
        ...s,
        author: s.anonymous ? ANONYMOUS_LABEL : s.author,
        likedByMe: false,
        comments: Array.isArray(s.comments)
          ? s.comments.map((c) => ({ ...c, likedByMe: false }))
          : [],
      }));
    if (!sanitizedStories.length) {
      showToast('Chưa có tác phẩm nào ở trạng thái "Đã đăng chia sẻ" để xuất.');
      return;
    }
    const payload = { version: 1, stories: sanitizedStories };
    downloadFile(`notestory-shared-${stamp}.json`, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    showToast(`Đã xuất ${sanitizedStories.length} tác phẩm công khai (đã ẩn danh hóa).`);
  });

  $('#btnWipeLocalData').addEventListener('click', () => {
    $('#dlgExport').close();
    openConfirm(
      'Xóa toàn bộ dữ liệu khỏi trình duyệt?',
      'Thao tác này sẽ xóa vĩnh viễn mọi truyện, ghi chú và lời nhắn lưu trong localStorage trên trình duyệt này. Hãy tải bản sao lưu JSON trước nếu bạn muốn giữ lại.',
      'Xóa sạch dữ liệu',
      () => {
        try {
          localStorage.removeItem(activeStorageKey());
        } catch {
          // Ignore storage errors
        }
        wipeCurrentAccountLocalDb();
        store.state = {
          version: 1,
          activeStoryId: null,
          activeChapterId: null,
          ui: {
            theme: 'light',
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
            likedCatalogIds: [],
          },
          dailyStats: { date: todayKey(), wordsWritten: 0 },
          stories: [],
        };
        store.readerTranslationOverride = null;
        store.activeReplyCommentId = null;
        renderAll();
        showToast('Đã xóa toàn bộ dữ liệu trên trình duyệt này.');
      }
    );
  });

  $('#btnRestoreJsonMerge').addEventListener('click', () => {
    store.pendingJsonImportMode = 'merge';
    $('#jsonFileInput').click();
  });

  $('#btnRestoreJsonReplace').addEventListener('click', () => {
    store.pendingJsonImportMode = 'replace';
    $('#jsonFileInput').click();
  });

  $('#jsonFileInput').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) handleJsonImportFile(file);
    e.target.value = '';
  });

  // Confirmation dialog handler (read returnValue BEFORE resetting it)
  $('#dlgConfirm').addEventListener('close', () => {
    const dlg = $('#dlgConfirm');
    const val = dlg.returnValue;
    dlg.returnValue = '';
    const cb = store.confirmCallback;
    store.confirmCallback = null;
    if (val === 'confirm' && typeof cb === 'function') cb();
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const ctrl = e.ctrlKey || e.metaKey;

    if (e.key === 'Escape' && $('#appShell').classList.contains('focus-mode') && !$$('dialog[open]').length) {
      setFocusMode(false);
      return;
    }

    if (ctrl && e.key.toLowerCase() === 's') {
      e.preventDefault();
      persistNow(false);
      showToast('Đã lưu bản thảo.');
      return;
    }

    if (ctrl && e.shiftKey && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      setFocusMode(!$('#appShell').classList.contains('focus-mode'));
      return;
    }

    if (ctrl && e.key === '\\') {
      e.preventDefault();
      store.state.ui.sidebarCollapsed = !store.state.ui.sidebarCollapsed;
      applySidebarCollapsed();
      scheduleSave();
      return;
    }

    if (ctrl && e.key.toLowerCase() === 'h' && store.state.ui.mode === 'write' && getActiveStory()) {
      e.preventDefault();
      toggleFindBar(true);
      return;
    }

    if (document.activeElement === $('#chapterContentInput') && ctrl && !e.shiftKey) {
      const k = e.key.toLowerCase();
      if (k === 'b') {
        e.preventDefault();
        applyFormat('bold');
      } else if (k === 'i') {
        e.preventDefault();
        applyFormat('italic');
      }
    }
  });

  // Flush pending autosave & stop speech on page hide/unload
  window.addEventListener('beforeunload', () => {
    if (store.saveTimer) persistNow(true);
    if (hasSpeechSupport()) {
      try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
    }
  });
}
