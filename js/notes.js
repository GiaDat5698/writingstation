import { getActiveStory, store } from './state.js';
import { $, $$, el, openDialogSafe } from './utils.js';

export function renderNotesView() {
  const story = getActiveStory();
  if (!story) return;

  const ntype = ['characters', 'world', 'outline'].includes(store.state.ui.sidebarTab)
    ? store.state.ui.sidebarTab
    : 'characters';

  $$('.notes-tab').forEach((btn) => {
    const active = btn.dataset.ntype === ntype;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  const addMap = {
    characters: '+ Thêm nhân vật',
    world: '+ Thêm bối cảnh',
    outline: '+ Thêm mục dàn ý',
  };
  $('#btnNotesAdd').textContent = addMap[ntype];

  const list = Array.isArray(story[ntype]) ? story[ntype] : [];
  const grid = $('#notesGrid');

  if (!list.length) {
    const emptyLabels = {
      characters: 'Chưa có hồ sơ nhân vật nào. Ghi lại tính cách, ngoại hình và xung đột để giữ truyện nhất quán!',
      world: 'Chưa có bối cảnh hoặc quy tắc thế giới nào. Thêm địa điểm, thời đại hoặc vật phẩm quan trọng.',
      outline: 'Chưa có mục dàn ý nào. Phác thảo các mốc cốt truyện trước hoặc trong khi viết.',
    };
    grid.replaceChildren(
      el('div', { className: 'notes-empty' }, [
        el('p', { text: emptyLabels[ntype] }),
        el('button', {
          type: 'button',
          className: 'btn btn-primary',
          text: addMap[ntype],
          onClick: () => openNoteDialog(ntype, null),
        }),
      ])
    );
    return;
  }

  const cards = list.map((item) => {
    let extraText = item.extra || '';
    if (ntype === 'outline' && item.chapterId) {
      const linked = story.chapters.find((c) => c.id === item.chapterId);
      if (linked) extraText = `Gắn với: ${linked.title}`;
    }
    return el(
      'button',
      {
        type: 'button',
        className: 'note-card',
        onClick: () => openNoteDialog(ntype, item.id),
      },
      [
        el('div', { className: 'note-card-top' }, [
          el('h2', { className: 'note-card-title', text: item.name }),
          item.tag ? el('span', { className: 'note-tag', text: item.tag }) : null,
        ]),
        extraText ? el('p', { className: 'note-extra', text: extraText }) : null,
        item.detail ? el('p', { className: 'note-detail', text: item.detail }) : null,
      ]
    );
  });
  grid.replaceChildren(...cards);
}

export function openNoteDialog(type, noteId = null) {
  const story = getActiveStory();
  if (!story) return;

  store.editingNoteContext = { type, id: noteId };
  const collection = Array.isArray(story[type]) ? story[type] : [];
  const existing = noteId ? collection.find((n) => n.id === noteId) : null;

  const cfg = {
    characters: {
      titleNew: 'Thêm nhân vật',
      titleEdit: 'Chỉnh sửa nhân vật',
      nameLabel: 'Tên nhân vật',
      namePh: 'Ví dụ: Trần Quang Minh',
      tagLabel: 'Vai trò',
      tagPh: 'Chính / Phụ / Phản diện...',
      extraLabel: 'Tuổi / Nghề nghiệp / Ngoại hình ngắn',
      extraPh: '26 tuổi · Kiến trúc sư',
      detailLabel: 'Tính cách, mục tiêu & tiểu sử',
    },
    world: {
      titleNew: 'Thêm bối cảnh / ghi chú thế giới',
      titleEdit: 'Chỉnh sửa bối cảnh',
      nameLabel: 'Tên địa điểm / Khái niệm',
      namePh: 'Ví dụ: Quán Trà Cuối Hẻm',
      tagLabel: 'Phân loại',
      tagPh: 'Địa điểm / Quy tắc / Vật phẩm...',
      extraLabel: 'Thời điểm / Đặc điểm nổi bật',
      extraPh: 'Chỉ mở khi trời mưa',
      detailLabel: 'Mô tả chi tiết & không khí',
    },
    outline: {
      titleNew: 'Thêm mục dàn ý',
      titleEdit: 'Chỉnh sửa mục dàn ý',
      nameLabel: 'Tên cảnh / Mốc cốt truyện',
      namePh: 'Ví dụ: Cao trào tại nhà ga cũ',
      tagLabel: 'Trạng thái',
      tagPh: 'Ý tưởng / Đang viết / Hoàn thành',
      extraLabel: '',
      extraPh: '',
      detailLabel: 'Diễn biến chính & ghi chú',
    },
  }[type];

  $('#dlgNoteTitle').textContent = existing ? cfg.titleEdit : cfg.titleNew;
  $('#noteNameLabel').textContent = `${cfg.nameLabel} *`;
  $('#noteNameInput').placeholder = cfg.namePh;
  $('#noteNameInput').value = existing ? existing.name : '';

  $('#noteTagLabel').textContent = cfg.tagLabel;
  $('#noteTagInput').placeholder = cfg.tagPh;
  $('#noteTagInput').value = existing ? existing.tag : '';

  const isOutline = type === 'outline';
  $('#noteExtraField').hidden = isOutline;
  $('#noteChapterLinkField').hidden = !isOutline;

  if (isOutline) {
    const sel = $('#noteChapterSelect');
    const opts = [el('option', { value: '', text: '— Không gắn chương —' })];
    story.chapters.forEach((ch, idx) => {
      opts.push(el('option', { value: ch.id, text: `Chương ${idx + 1}: ${ch.title}` }));
    });
    sel.replaceChildren(...opts);
    sel.value = existing ? existing.chapterId || '' : '';
  } else {
    $('#noteExtraLabel').textContent = cfg.extraLabel;
    $('#noteExtraInput').placeholder = cfg.extraPh;
    $('#noteExtraInput').value = existing ? existing.extra : '';
  }

  $('#noteDetailLabel').textContent = cfg.detailLabel;
  $('#noteDetailInput').value = existing ? existing.detail : '';
  $('#btnNoteDelete').hidden = !existing;
  openDialogSafe($('#dlgNote'));
}
