import { renderComments } from './comments.js';
import { FONT_STACK_VARS, LANG_LABELS } from './constants.js';
import { renderReaderReadingBadge } from './currently-reading.js';
import { renderReaderLikeButton, renderReaderRelated } from './discover-hubs.js';
import { buildStoryBookFragment, renderMarkdownInto } from './markdown.js';
import { renderSocialBar } from './social.js';
import { audioState, getActiveChapter, getActiveStory, showToast, store } from './state.js';
import { selectChapter } from './story-dialogs.js';
import { $, el } from './utils.js';

export function renderReader() {
  const story = getActiveStory();
  const ch = getActiveChapter();
  if (!story) return;

  const scope = store.state.ui.readerScope === 'story' ? 'story' : 'chapter';
  $('#btnReaderScopeChapter').setAttribute('aria-pressed', String(scope === 'chapter'));
  $('#btnReaderScopeStory').setAttribute('aria-pressed', String(scope === 'story'));

  const page = $('#readerPage');
  const rFont = FONT_STACK_VARS[store.state.ui.readerFont] ? store.state.ui.readerFont : 'cambria';
  const normalizedFont = rFont === 'serif' ? 'cambria' : rFont === 'sans' ? 'bevietnam' : rFont;
  page.dataset.font = normalizedFont;
  page.dataset.width = store.state.ui.readerWidth || 'medium';
  page.dataset.align = store.state.ui.readerAlign === 'left' ? 'left' : 'justify';
  page.dataset.contentType = story.contentType || 'story';
  page.style.setProperty('--reader-font-size', `${store.state.ui.readerFontSize || 19}px`);
  page.style.setProperty('--reader-line-height', String(store.state.ui.readerLeading || '1.9'));

  $('#readerFontSelect').value = normalizedFont;
  $('#readerWidthSelect').value = page.dataset.width;
  $('#readerLeadingSelect').value = String(store.state.ui.readerLeading || '1.9');
  $('#btnReaderAlign').textContent = page.dataset.align === 'left' ? 'Căn trái' : 'Căn đều';
  $('#readerFontSizeLabel').textContent = `${store.state.ui.readerFontSize || 19}px`;

  const banner = $('#translationBanner');
  if (store.readerTranslationOverride && scope === 'chapter') {
    banner.hidden = false;
    $('#translationBannerText').textContent = `Đang xem bản dịch (${LANG_LABELS[store.readerTranslationOverride.targetLang] || store.readerTranslationOverride.targetLang}) — bản gốc vẫn giữ nguyên.`;
    const sec = el('section', { className: 'reader-chapter' }, [
      el('p', { className: 'reader-chapter-kicker', text: `Bản dịch · ${LANG_LABELS[store.readerTranslationOverride.targetLang] || store.readerTranslationOverride.targetLang}` }),
      el('h2', { className: 'chapter-heading', text: ch ? ch.title : story.title }),
    ]);
    renderMarkdownInto(sec, store.readerTranslationOverride.text);
    page.replaceChildren(sec);
  } else {
    banner.hidden = true;
    page.replaceChildren(buildStoryBookFragment(story, scope, ch ? ch.id : null));
  }

  const nav = $('#readerNav');
  if (scope === 'chapter' && ch && story.chapters.length > 0) {
    nav.hidden = false;
    const idx = story.chapters.findIndex((c) => c.id === ch.id);
    $('#readerNavPos').textContent = `${idx + 1} / ${story.chapters.length}`;
    $('#btnReaderPrev').disabled = idx <= 0;
    $('#btnReaderNext').disabled = idx >= story.chapters.length - 1;
  } else {
    nav.hidden = true;
  }

  const scroller = $('#readerScroll');
  scroller.scrollTop = 0;
  updateReaderProgress();
  renderReaderLikeButton();
  renderReaderReadingBadge();
  renderSocialBar();
  renderComments();
  renderReaderRelated();
  if (audioState.open) refreshAudiobookSegments(false);
}

// ---------- Audiobook / Read-Aloud (Web Speech API) ----------

export function hasSpeechSupport() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function stripMarkdownForSpeech(md) {
  return String(md || '')
    .replace(/\r\n/g, '\n')
    .replace(/^\s*(\*\s*\*\s*\*|-\s*-\s*-|_\s*_\s*_)\s*$/gm, ' ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^[-*]\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/==([^=]+)==/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim();
}

export function splitSpeechSegments(text) {
  const clean = stripMarkdownForSpeech(text);
  if (!clean) return [];
  const lines = clean.split('\n').map((l) => l.trim()).filter(Boolean);
  const out = [];
  for (const line of lines) {
    // Split long lines gently at sentence punctuation while keeping chunks <= 260 chars
    const parts = line.match(/[^.!?。！？;]+[.!?。！？;]*\s*/g) || [line];
    let buf = '';
    for (const p of parts) {
      const piece = p.trim();
      if (!piece) continue;
      if ((buf + ' ' + piece).trim().length <= 260) {
        buf = (buf + ' ' + piece).trim();
      } else {
        if (buf) out.push(buf);
        buf = piece;
      }
    }
    if (buf) out.push(buf);
  }
  return out;
}

export function populateSpeechVoices() {
  const sel = $('#audioVoiceSelect');
  if (!sel || !hasSpeechSupport()) return;
  const voices = window.speechSynthesis.getVoices() || [];
  audioState.voices = voices;

  const preferredLang = store.readerTranslationOverride
    ? store.readerTranslationOverride.targetLang.split('-')[0].toLowerCase()
    : 'vi';

  const sorted = [...voices].sort((a, b) => {
    const aMatch = a.lang.toLowerCase().startsWith(preferredLang) ? 0 : a.lang.toLowerCase().startsWith('vi') ? 1 : 2;
    const bMatch = b.lang.toLowerCase().startsWith(preferredLang) ? 0 : b.lang.toLowerCase().startsWith('vi') ? 1 : 2;
    if (aMatch !== bMatch) return aMatch - bMatch;
    return a.name.localeCompare(b.name);
  });

  if (!sorted.length) {
    sel.replaceChildren(el('option', { value: '', text: 'Giọng mặc định hệ thống' }));
    return;
  }

  sel.replaceChildren(
    ...sorted.map((v) => {
      const shortName = v.name.length > 28 ? `${v.name.slice(0, 26)}…` : v.name;
      return el('option', {
        value: v.voiceURI,
        title: `${v.name} (${v.lang})`,
        text: `${shortName} (${v.lang})`,
      });
    })
  );

  if (audioState.voiceURI && sorted.some((v) => v.voiceURI === audioState.voiceURI)) {
    sel.value = audioState.voiceURI;
  } else {
    const match = sorted.find((v) => v.lang.toLowerCase().startsWith(preferredLang));
    sel.value = match ? match.voiceURI : sorted[0].voiceURI;
    audioState.voiceURI = sel.value;
  }

  const hasPreferred = voices.some((v) => v.lang.toLowerCase().startsWith(preferredLang));
  const notice = $('#audioNotice');
  if (!hasPreferred && preferredLang === 'vi') {
    notice.textContent = 'Trình duyệt/hệ điều hành hiện chưa có giọng đọc tiếng Việt (vi-VN). Bạn vẫn có thể thử giọng khác hoặc cài gói giọng Tiếng Việt trong Cài đặt hệ thống.';
    notice.hidden = false;
  } else {
    notice.hidden = true;
  }
}

export function buildCurrentSpeechSegments() {
  const story = getActiveStory();
  const ch = getActiveChapter();
  if (!story) return [];
  if (store.readerTranslationOverride && store.state.ui.readerScope === 'chapter') {
    const head = ch ? `${ch.title}\n\n` : '';
    return splitSpeechSegments(head + store.readerTranslationOverride.text);
  }
  if (store.state.ui.readerScope === 'story') {
    const parts = [story.title];
    if (story.synopsis) parts.push(story.synopsis);
    story.chapters.forEach((c, idx) => {
      parts.push(`Chương ${idx + 1}. ${c.title}`);
      parts.push(c.content);
    });
    return splitSpeechSegments(parts.join('\n\n'));
  }
  if (!ch) return [];
  const idx = story.chapters.findIndex((c) => c.id === ch.id);
  return splitSpeechSegments(`Chương ${idx + 1}. ${ch.title}\n\n${ch.content}`);
}

export function updateAudioUi() {
  const total = audioState.segments.length;
  const shownIdx = total ? Math.min(audioState.index + 1, total) : 0;
  $('#audioProgress').max = Math.max(1, total);
  $('#audioProgress').value = audioState.playing || audioState.paused ? shownIdx : 0;
  $('#audioPosLabel').textContent = `${shownIdx} / ${total}`;
  $('#btnAudioPlayPause').textContent = audioState.playing && !audioState.paused ? '⏸ Tạm dừng' : '▶ Phát';
  $('#btnAudioPrev').disabled = !total || audioState.index <= 0;
  $('#btnAudioNext').disabled = !total || audioState.index >= total - 1;
  $('#btnAudioStop').disabled = !audioState.playing && !audioState.paused;

  if (!total) {
    $('#audioCaption').textContent = 'Chưa có nội dung để đọc.';
  } else if (audioState.playing || audioState.paused) {
    $('#audioCaption').textContent = audioState.segments[audioState.index] || '';
  } else {
    $('#audioCaption').textContent = 'Sẵn sàng đọc — nhấn Phát để nghe sách nói.';
  }
}

export function refreshAudiobookSegments(keepPlaying = false) {
  if (!keepPlaying) stopAudiobook(false);
  audioState.segments = buildCurrentSpeechSegments();
  audioState.index = 0;
  populateSpeechVoices();
  updateAudioUi();
}

export function stopAudiobook(updateBtn = false) {
  audioState.token += 1;
  audioState.playing = false;
  audioState.paused = false;
  if (hasSpeechSupport()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel errors
    }
  }
  if (updateBtn) {
    audioState.open = false;
    $('#audioPlayer').hidden = true;
    $('#btnToggleAudiobook').setAttribute('aria-expanded', 'false');
  }
  updateAudioUi();
}

export function speakCurrentSegment() {
  if (!hasSpeechSupport()) return;
  if (audioState.index >= audioState.segments.length) {
    // Finished reading! Check auto-advance chapter when reading single chapter
    const story = getActiveStory();
    const ch = getActiveChapter();
    const autoNext = $('#audioAutoNext').checked;
    if (autoNext && store.state.ui.readerScope === 'chapter' && !store.readerTranslationOverride && story && ch) {
      const idx = story.chapters.findIndex((c) => c.id === ch.id);
      if (idx >= 0 && idx < story.chapters.length - 1) {
        selectChapter(story.chapters[idx + 1].id);
        audioState.segments = buildCurrentSpeechSegments();
        audioState.index = 0;
        if (audioState.segments.length) {
          speakCurrentSegment();
          return;
        }
      }
    }
    audioState.playing = false;
    audioState.paused = false;
    audioState.index = 0;
    updateAudioUi();
    showToast('Đã đọc xong.');
    return;
  }

  audioState.token += 1;
  const myToken = audioState.token;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }

  const text = audioState.segments[audioState.index];
  const utt = new SpeechSynthesisUtterance(text);
  const chosenVoice = audioState.voices.find((v) => v.voiceURI === audioState.voiceURI);
  if (chosenVoice) {
    utt.voice = chosenVoice;
    utt.lang = chosenVoice.lang;
  } else {
    const isEn = (() => {
    try { return localStorage.getItem('notestory_ui_lang_v1') === 'en'; } catch { return false; }
  })();
  utt.lang = store.readerTranslationOverride
    ? store.readerTranslationOverride.targetLang
    : isEn
    ? 'en-US'
    : 'vi-VN';
  }
  utt.rate = audioState.rate || 1;

  utt.onend = () => {
    if (audioState.token !== myToken) return;
    audioState.index += 1;
    speakCurrentSegment();
  };
  utt.onerror = (ev) => {
    if (audioState.token !== myToken) return;
    if (ev && ev.error === 'canceled') return;
    audioState.playing = false;
    audioState.paused = false;
    const notice = $('#audioNotice');
    notice.textContent = `Không thể phát âm thanh (${ev && ev.error ? ev.error : 'lỗi trình duyệt'}).`;
    notice.hidden = false;
    updateAudioUi();
  };

  audioState.playing = true;
  audioState.paused = false;
  updateAudioUi();
  window.speechSynthesis.speak(utt);
}

export function toggleAudiobookPlayer() {
  if (!audioState.open) {
    audioState.open = true;
    $('#audioPlayer').hidden = false;
    $('#btnToggleAudiobook').setAttribute('aria-expanded', 'true');
    if (!hasSpeechSupport()) {
      $('#audioNotice').textContent = 'Trình duyệt này chưa hỗ trợ tính năng đọc sách nói (Web Speech API). Hãy thử trên Chrome, Edge hoặc Safari mới nhất.';
      $('#audioNotice').hidden = false;
      $('#btnAudioPlayPause').disabled = true;
      return;
    }
    refreshAudiobookSegments(false);
  } else {
    stopAudiobook(true);
  }
}

export function updatePublishButton() {
  const story = getActiveStory();
  const btn = $('#btnTogglePublish');
  const lbl = $('#publishToggleLabel');
  if (!btn || !lbl || !story) return;
  const isPub = Boolean(story.published);
  btn.classList.toggle('is-published', isPub);
  lbl.textContent = isPub ? 'Đã đăng chia sẻ' : 'Đăng câu chuyện';
  btn.title = isPub
    ? 'Câu chuyện đang hiện trong mục Khám phá (lưu cục bộ). Nhấn để chuyển về riêng tư.'
    : 'Đăng tự do lên mục Khám phá (có thể bật ẩn danh trong Cài đặt truyện)';
}

export function updateReaderProgress() {
  const scroller = $('#readerScroll');
  const max = scroller.scrollHeight - scroller.clientHeight;
  const pct = max > 0 ? Math.min(100, Math.max(0, (scroller.scrollTop / max) * 100)) : 100;
  $('#readerProgressBar').style.width = `${pct}%`;
}
