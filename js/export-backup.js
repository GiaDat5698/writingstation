import { CONTENT_TYPE_LABELS, isReligionType, isScienceType } from './constants.js';
import { renderAll } from './layout.js';
import { buildStoryBookFragment } from './markdown.js';
import { buildNotestoryPackage, verifyNotestoryPackage } from './notestory-format.js';
import { getActiveChapter, getActiveStory, persistNow, showToast, store } from './state.js';
import { normalizeStory } from './storage.js';
import { openConfirm } from './story-dialogs.js';
import { $, displayAuthor, escapeHtml, uid } from './utils.js';

// ---------- Export & Backup ----------

export function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function buildMarkdownExport(story, scope, includeNotes) {
  const lines = [];
  if (scope === 'chapter') {
    const ch = getActiveChapter();
    if (!ch) return '';
    lines.push(`# ${ch.title}`, '', ch.content.trim(), '');
    return lines.join('\n');
  }

  const authorText = displayAuthor(story);
  lines.push(`# ${story.title}`, '');
  lines.push(`**Tác giả:** ${authorText}`);
  if (isScienceType(story.contentType)) {
    lines.push(`**Loại tài liệu:** ${CONTENT_TYPE_LABELS[story.contentType]}`);
    if (story.scienceField) lines.push(`**Lĩnh vực khoa học:** ${story.scienceField}`);
  } else if (isReligionType(story.contentType)) {
    lines.push(`**Loại tài liệu:** ${CONTENT_TYPE_LABELS[story.contentType]}`);
    if (story.religion) lines.push(`**Tôn giáo / Truyền thống:** ${story.religion}`);
  } else if (story.genre) {
    lines.push(`**Thể loại:** ${story.genre}`);
  }
  if (story.tags && story.tags.length) lines.push(`**Thẻ:** ${story.tags.map((t) => `#${t}`).join(' ')}`);
  if (story.synopsis) lines.push('', `> ${story.synopsis.replace(/\n/g, '\n> ')}`);
  lines.push('', '---', '');

  story.chapters.forEach((ch, idx) => {
    lines.push(`## Chương ${idx + 1}: ${ch.title}`, '', ch.content.trim(), '', '---', '');
  });

  if ((isScienceType(story.contentType) || isReligionType(story.contentType)) && story.references && story.references.trim()) {
    lines.push('## Tài liệu tham khảo & Nguồn trích dẫn', '');
    story.references
      .split('\n')
      .map((r) => r.trim())
      .filter(Boolean)
      .forEach((r, idx) => lines.push(`${idx + 1}. ${r}`));
    lines.push('');
  }

  if (includeNotes) {
    if (story.characters.length) {
      lines.push('## Hồ sơ nhân vật', '');
      story.characters.forEach((c) => {
        lines.push(`### ${c.name}${c.tag ? ` (${c.tag})` : ''}`);
        if (c.extra) lines.push(`*${c.extra}*`);
        if (c.detail) lines.push('', c.detail);
        lines.push('');
      });
    }
    if (story.world.length) {
      lines.push('## Bối cảnh & Thế giới', '');
      story.world.forEach((w) => {
        lines.push(`### ${w.name}${w.tag ? ` (${w.tag})` : ''}`);
        if (w.extra) lines.push(`*${w.extra}*`);
        if (w.detail) lines.push('', w.detail);
        lines.push('');
      });
    }
    if (story.outline.length) {
      lines.push('## Dàn ý', '');
      story.outline.forEach((o) => {
        lines.push(`- **${o.name}**${o.tag ? ` [${o.tag}]` : ''}${o.detail ? `: ${o.detail}` : ''}`);
      });
      lines.push('');
    }
  }
  return lines.join('\n');
}

export function buildTxtExport(story, scope) {
  if (scope === 'chapter') {
    const ch = getActiveChapter();
    if (!ch) return '';
    return `${ch.title.toUpperCase()}\n${'='.repeat(Math.min(50, ch.title.length))}\n\n${ch.content.trim()}\n`;
  }
  const parts = [story.title.toUpperCase()];
  parts.push(`Tác giả: ${displayAuthor(story)}`);
  if (isScienceType(story.contentType)) {
    parts.push(`Loại: ${CONTENT_TYPE_LABELS[story.contentType]}${story.scienceField ? ` · ${story.scienceField}` : ''}`);
  } else if (isReligionType(story.contentType)) {
    parts.push(`Loại: ${CONTENT_TYPE_LABELS[story.contentType]}${story.religion ? ` · ${story.religion}` : ''}`);
  } else if (story.genre) {
    parts.push(`Thể loại: ${story.genre}`);
  }
  if (story.synopsis) parts.push('', story.synopsis);
  parts.push('', '='.repeat(48), '');
  story.chapters.forEach((ch, idx) => {
    parts.push(`CHƯƠNG ${idx + 1}: ${ch.title}`, '', ch.content.trim(), '', '-'.repeat(32), '');
  });
  if ((isScienceType(story.contentType) || isReligionType(story.contentType)) && story.references && story.references.trim()) {
    parts.push('TÀI LIỆU THAM KHẢO & NGUỒN TRÍCH DẪN', '');
    story.references
      .split('\n')
      .map((r) => r.trim())
      .filter(Boolean)
      .forEach((r, idx) => parts.push(`${idx + 1}. ${r}`));
    parts.push('');
  }
  return parts.join('\n');
}

export function buildHtmlExport(story, scope) {
  const temp = document.createElement('div');
  const ch = getActiveChapter();
  temp.appendChild(buildStoryBookFragment(story, scope, ch ? ch.id : null));
  const title = scope === 'chapter' && ch ? `${story.title} — ${ch.title}` : story.title;

  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none';">
<title>${escapeHtml(title)}</title>
<style>
  body { margin: 0; padding: 48px 20px 80px; background: #f6f2ea; color: #24201b; font-family: Cambria, "Times New Roman", "Noto Serif", serif; line-height: 1.85; font-size: 18px; }
  main { max-width: 720px; margin: 0 auto; background: #fff; padding: 54px 60px; border-radius: 10px; box-shadow: 0 8px 30px rgba(0,0,0,0.06); }
  .reader-story-cover { text-align: center; padding-bottom: 32px; margin-bottom: 32px; border-bottom: 1px solid #dfd7c9; }
  .cover-genre { font-family: system-ui, sans-serif; font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: #2f5d62; font-weight: 700; }
  .cover-author { font-style: italic; color: #665f56; }
  .cover-synopsis { color: #5b544c; font-size: 0.92em; }
  .reader-abstract-box { margin: 18px auto 0; padding: 14px 18px; border-radius: 8px; background: #f8f5ef; border-left: 3px solid #2f5d62; text-align: left; font-family: system-ui, sans-serif; font-size: 14px; line-height: 1.6; }
  .reader-abstract-label { display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #2f5d62; margin-bottom: 4px; }
  .reader-references { margin-top: 32px; padding-top: 20px; border-top: 1px solid #dfd7c9; font-family: system-ui, sans-serif; font-size: 14px; }
  .reader-references h3 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.08em; color: #2f5d62; }
  .reader-references ol { color: #554f47; line-height: 1.65; }
  .reader-chapter + .reader-chapter { margin-top: 44px; padding-top: 36px; border-top: 1px solid #dfd7c9; }
  .reader-chapter-kicker { font-family: system-ui, sans-serif; font-size: 11.5px; letter-spacing: 0.14em; text-transform: uppercase; color: #8c8276; margin: 0 0 6px; }
  h1, h2, h3 { color: #1f1b16; line-height: 1.25; }
  p { text-align: justify; margin: 0 0 1em; }
  blockquote { margin: 1.2em 0; padding: 4px 18px; border-left: 3px solid #2f5d62; color: #554f47; font-style: italic; }
  hr.scene-break { border: 0; text-align: center; margin: 2em 0; }
  hr.scene-break::before { content: "✦  ✦  ✦"; color: #8c8276; letter-spacing: 0.25em; }
  @media print {
    body { background: #fff; padding: 0; font-size: 12pt; }
    main { box-shadow: none; padding: 0; max-width: none; }
    .reader-story-cover, .reader-chapter { page-break-after: always; break-after: page; }
    .reader-chapter:last-child { page-break-after: auto; break-after: auto; }
  }
</style>
</head>
<body>
<main>${temp.innerHTML}</main>
</body>
</html>`;
}

export function printCurrentSelection(scope) {
  const story = getActiveStory();
  const ch = getActiveChapter();
  if (!story) return;
  const container = $('#printContainer');
  container.replaceChildren(buildStoryBookFragment(story, scope, ch ? ch.id : null));
  window.print();
}

export async function exportNotestoryBackup() {
  const stamp = new Date().toISOString().slice(0, 10);
  try {
    const pkg = await buildNotestoryPackage(store.state);
    downloadFile(
      `notestory-backup-${stamp}.notestory`,
      JSON.stringify(pkg, null, 2),
      'application/json;charset=utf-8'
    );
    const mediaNote = pkg.meta.mediaCount > 0 ? ` (${pkg.meta.mediaCount} ảnh tách riêng)` : '';
    showToast(`Đã tải gói .notestory v2${mediaNote} kèm checksum SHA-256!`);
  } catch (err) {
    console.error('Export .notestory error:', err);
    showToast('Không thể tạo gói .notestory. Hãy thử lại.', 3500);
  }
}

export function handleJsonImportFile(file) {
  if (file.size > 20 * 1024 * 1024) {
    showToast('File sao lưu vượt quá giới hạn 20 MB.', 3500);
    return;
  }
  const reader = new FileReader();
  reader.onerror = () => {
    showToast('Không thể đọc file từ thiết bị.', 3500);
  };
  reader.onload = async () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      const check = await verifyNotestoryPackage(parsed);
      if (!check.valid) {
        showToast('File .notestory / .json không hợp lệ hoặc không chứa truyện nào.', 3500);
        return;
      }

      if (check.status === 'mismatch') {
        showToast('Cảnh báo: checksum gói .notestory không khớp (file có thể đã bị chỉnh sửa ngoài ứng dụng).', 4500);
      }

      const incomingStories = check.stories.filter((s) => s && typeof s === 'object').map(normalizeStory);
      if (!incomingStories.length) {
        showToast('File sao lưu không chứa truyện hợp lệ.', 3500);
        return;
      }

      const statusBadge =
        check.status === 'verified'
          ? ' (đã xác minh SHA-256 v2)'
          : check.status === 'legacy'
          ? ' (đã tự nâng cấp từ JSON v1)'
          : '';

      if (store.pendingJsonImportMode === 'replace') {
        openConfirm(
          'Thay thế toàn bộ thư viện?',
          `Thao tác này sẽ xóa toàn bộ truyện hiện tại và thay bằng ${incomingStories.length} truyện từ file sao lưu${statusBadge}.`,
          'Thay thế',
          () => {
            store.state.stories = incomingStories;
            store.state.activeStoryId = incomingStories[0].id;
            store.state.activeChapterId = incomingStories[0].chapters[0] ? incomingStories[0].chapters[0].id : null;
            store.readerTranslationOverride = null;
            store.activeReplyCommentId = null;
            persistNow();
            renderAll();
            if ($('#dlgExport').open) $('#dlgExport').close();
            showToast(`Đã khôi phục ${incomingStories.length} truyện${statusBadge}.`);
          }
        );
      } else {
        // Merge: assign fresh IDs if colliding
        const existingIds = new Set(store.state.stories.map((s) => s.id));
        incomingStories.forEach((s) => {
          if (existingIds.has(s.id)) s.id = uid('story');
          existingIds.add(s.id);
          store.state.stories.push(s);
        });
        store.state.activeStoryId = incomingStories[0].id;
        store.state.activeChapterId = incomingStories[0].chapters[0] ? incomingStories[0].chapters[0].id : null;
        store.readerTranslationOverride = null;
        store.activeReplyCommentId = null;
        persistNow();
        renderAll();
        if ($('#dlgExport').open) $('#dlgExport').close();
        showToast(`Đã gộp thêm ${incomingStories.length} truyện${statusBadge}.`);
      }
    } catch {
      showToast('Không đọc được file sao lưu. Hãy kiểm tra định dạng .notestory / .json.', 3500);
    }
  };
  reader.readAsText(file, 'utf-8');
}
