import { LANG_LABELS } from './constants.js';
import { getActiveChapter, store } from './state.js';
import { $, openDialogSafe } from './utils.js';

// ---------- Multi-language Translation ----------

export function setTranslateStatus(text, isError = false) {
  const elStatus = $('#translateStatus');
  elStatus.textContent = text;
  elStatus.classList.toggle('is-error', isError);
}

export function setTranslateResultActionsEnabled(enabled) {
  $('#btnCopyTranslation').disabled = !enabled;
  $('#btnApplyTranslationReader').disabled = !enabled;
  $('#btnSaveTranslatedChapter').disabled = !enabled;
}

export function openTranslateDialog() {
  const ch = getActiveChapter();
  $('#translateSourcePreview').value = ch ? ch.content : '';
  $('#translateOutputPreview').value = '';
  store.lastTranslatedOutput = '';
  setTranslateResultActionsEnabled(false);

  const hasOnDevice =
    (typeof self !== 'undefined' && 'Translator' in self) ||
    (typeof self !== 'undefined' && self.translation && typeof self.translation.createTranslator === 'function');
  setTranslateStatus(
    hasOnDevice
      ? 'Trình duyệt hỗ trợ dịch nội bộ (on-device) hoặc trực tuyến.'
      : 'Sẽ dùng dịch trực tuyến MyMemory hoặc mở Google Dịch.'
  );
  openDialogSafe($('#dlgTranslate'));
}

export function splitTextForTranslation(text, maxLen = 420) {
  const paragraphs = String(text || '').replace(/\r\n/g, '\n').split('\n');
  const chunks = [];
  for (const para of paragraphs) {
    if (!para.trim()) {
      chunks.push({ raw: para, translate: false });
      continue;
    }
    if (para.length <= maxLen) {
      chunks.push({ raw: para, translate: true });
    } else {
      let rest = para;
      while (rest.length > maxLen) {
        let cut = rest.lastIndexOf('. ', maxLen);
        if (cut < maxLen * 0.4) cut = rest.lastIndexOf(' ', maxLen);
        if (cut <= 0) cut = maxLen;
        chunks.push({ raw: rest.slice(0, cut + 1), translate: true });
        rest = rest.slice(cut + 1);
      }
      if (rest.length) chunks.push({ raw: rest, translate: true });
    }
  }
  return chunks;
}


export async function withTimeout(promise, ms, label) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(label || 'Hết thời gian chờ')), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function translateWithBrowserApi(text, src, tgt) {
  if (src === 'auto') return null;
  if ('Translator' in self && typeof self.Translator.create === 'function') {
    const translator = await withTimeout(
      self.Translator.create({
        sourceLanguage: src.split('-')[0],
        targetLanguage: tgt.split('-')[0],
      }),
      4500,
      'Translator API phản hồi quá lâu'
    );
    return withTimeout(translator.translate(text), 8000, 'Quá thời gian dịch nội bộ');
  }
  if (self.translation && typeof self.translation.createTranslator === 'function') {
    const translator = await withTimeout(
      self.translation.createTranslator({
        sourceLanguage: src.split('-')[0],
        targetLanguage: tgt.split('-')[0],
      }),
      4500,
      'Translator API phản hồi quá lâu'
    );
    return withTimeout(translator.translate(text), 8000, 'Quá thời gian dịch nội bộ');
  }
  return null;
}

export async function translateChunkMyMemory(chunk, src, tgt, signal) {
  const pairSrc = src === 'auto' ? 'autodetect' : src;
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=${encodeURIComponent(`${pairSrc}|${tgt}`)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  const onParentAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timer);
      throw new Error('Đã hủy dịch.');
    }
    signal.addEventListener('abort', onParentAbort, { once: true });
  }
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data || !data.responseData || typeof data.responseData.translatedText !== 'string') {
      throw new Error('Phản hồi dịch không hợp lệ');
    }
    if (Number(data.responseStatus) === 429 || /MYMEMORY WARNING/i.test(data.responseData.translatedText)) {
      throw new Error('Đã chạm giới hạn lượt dịch miễn phí hôm nay — hãy dùng nút "Mở trong Google Dịch".');
    }
    return data.responseData.translatedText;
  } catch (err) {
    if (err && err.name === 'AbortError') {
      if (signal && signal.aborted) throw new Error('Đã hủy dịch.');
      throw new Error('Kết nối tới dịch vụ dịch bị quá thời gian (9 giây).');
    }
    throw err;
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onParentAbort);
  }
}

export async function runAutoTranslation() {
  const sourceText = $('#translateSourcePreview').value;
  if (!sourceText.trim()) {
    setTranslateStatus('Chưa có văn bản để dịch.', true);
    return;
  }

  const src = $('#translateSourceSelect').value;
  const tgt = $('#translateTargetSelect').value;
  if (src !== 'auto' && src === tgt) {
    setTranslateStatus('Ngôn ngữ gốc và ngôn ngữ đích đang giống nhau.', true);
    return;
  }

  if (store.activeTranslateAbort) store.activeTranslateAbort.abort();
  const abortCtrl = new AbortController();
  store.activeTranslateAbort = abortCtrl;

  const runBtn = $('#btnRunTranslate');
  runBtn.disabled = true;
  setTranslateResultActionsEnabled(false);
  setTranslateStatus('Đang kết nối trình dịch...');

  try {
    // 1. Try browser built-in on-device Translator API first (bounded timeout)
    try {
      const localRes = await translateWithBrowserApi(sourceText, src, tgt);
      if (abortCtrl.signal.aborted) return;
      if (localRes) {
        store.lastTranslatedOutput = localRes;
        $('#translateOutputPreview').value = localRes;
        setTranslateResultActionsEnabled(true);
        setTranslateStatus(`Đã dịch xong bằng trình dịch nội bộ (${LANG_LABELS[tgt]}).`);
        return;
      }
    } catch {
      if (abortCtrl.signal.aborted) return;
      // Fall through cleanly to public API
    }

    // 2. Fallback: MyMemory public REST API (chunked line-by-line preserving paragraphs)
    const chunks = splitTextForTranslation(sourceText, 420);
    const out = [];
    let doneCount = 0;
    const totalToTranslate = chunks.filter((c) => c.translate).length;

    for (const item of chunks) {
      if (abortCtrl.signal.aborted) return;
      if (!item.translate) {
        out.push(item.raw);
        continue;
      }
      doneCount += 1;
      setTranslateStatus(`Đang dịch đoạn ${doneCount}/${totalToTranslate} sang ${LANG_LABELS[tgt]}...`);
      const translated = await translateChunkMyMemory(item.raw, src, tgt, abortCtrl.signal);
      out.push(translated);
    }

    if (abortCtrl.signal.aborted) return;
    const finalText = out.join('\n');
    store.lastTranslatedOutput = finalText;
    $('#translateOutputPreview').value = finalText;
    setTranslateResultActionsEnabled(true);
    setTranslateStatus(`Đã dịch xong sang ${LANG_LABELS[tgt]} (qua MyMemory).`);
  } catch (err) {
    if (!abortCtrl.signal.aborted) {
      setTranslateStatus(`Không thể dịch tự động: ${err.message || 'lỗi mạng'}. Bạn có thể bấm "Mở trong Google Dịch".`, true);
    }
  } finally {
    if (store.activeTranslateAbort === abortCtrl) store.activeTranslateAbort = null;
    runBtn.disabled = false;
  }
}
