/* =====================================================================
   Notestory — CSS Generative 2:3 Portrait Book Cover Component
   Zero external images; supports custom cover uploads & SVG emblems.
   ===================================================================== */

import { ANONYMOUS_LABEL, COVER_POSITIONS, COVER_TITLE_FONTS } from './constants.js';
import { createEmblemElement } from './cover-emblems.js';
import { el } from './utils.js';

export const GENRE_EMBLEMS = {
  'Truyện ngắn': '✒',
  'Tiểu thuyết': '❦',
  'Tình cảm': '❀',
  'Đời thường': '☕',
  'Kỳ ảo / Huyền huyễn': '☾',
  'Khoa học viễn tưởng': '◈',
  'Trinh thám / Kinh dị': '❖',
  'Lịch sử / Cổ đại': '❈',
  'Phiêu lưu': 'compass',
  'Tản văn / Hồi ký': '✿',
  'Khoa học – Kỹ thuật': '⚛',
  'Xã hội – Nhân văn': '❁',
  'Khác': '✦',
};

export function createBookCover(story, sizeClass = 'book-cover-card') {
  const genre = story.genre || 'Truyện';
  const cover = story.cover && typeof story.cover === 'object' ? story.cover : {};
  const rawEmblem = cover.emblem !== undefined && cover.emblem !== ''
    ? cover.emblem
    : GENRE_EMBLEMS[genre] || '✦';
  const emblem = cover.emblem === '' ? '' : rawEmblem === 'compass' ? '✧' : rawEmblem;
  const rawPrimary = cover.primaryColor || story.color;
  const color = typeof rawPrimary === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawPrimary) ? rawPrimary : '#2f5d62';
  const rawInk = cover.accentColor;
  const ink = typeof rawInk === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawInk) ? rawInk : '#fffaf0';
  const template = ['classic', 'minimal', 'arch', 'band', 'gradient'].includes(cover.template) ? cover.template : 'classic';
  const titleFont = COVER_TITLE_FONTS.includes(cover.titleFont) ? cover.titleFont : 'default';
  const emblemSize = Number.isFinite(Number(cover.emblemSize))
    ? Math.max(0.6, Math.min(2.0, Number(cover.emblemSize)))
    : 1.0;
  const emblemPos = COVER_POSITIONS.includes(cover.emblemPos) ? cover.emblemPos : 'center';
  const coverAuthor = story.anonymous
    ? ANONYMOUS_LABEL
    : story.author && story.author.trim()
    ? story.author.trim()
    : 'writingstation';

  const rawCoverImg = typeof cover.imageData === 'string' ? cover.imageData : '';
  const customImage =
    (rawCoverImg.length <= 600000 && /^data:image\/(jpeg|jpg|png|webp|gif);base64,[a-zA-Z0-9+/=]+$/.test(rawCoverImg)) ||
    /^\/api\/media\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|gif)$/i.test(rawCoverImg)
      ? rawCoverImg
      : '';
  const imageFit = cover.imageFit === 'contain' ? 'contain' : 'cover';
  const imageOverlay = cover.imageOverlay !== false;
  const hideTitleOnImage = Boolean(cover.hideTitleOnImage);

  const children = [];
  if (customImage) {
    children.push(el('img', { className: 'book-cover-img', src: customImage, alt: '', loading: 'lazy' }));
  }
  if (!customImage || !hideTitleOnImage) {
    children.push(
      el('div', { className: 'book-cover-genre', text: genre }),
      createEmblemElement('book-cover-emblem', emblem, { emptyText: ' ' }),
      el('div', { className: 'book-cover-title', text: story.title || 'Chưa đặt tên' }),
      el('div', { className: 'book-cover-author', text: coverAuthor })
    );
  }

  return el(
    'div',
    {
      className: `book-cover ${sizeClass}${customImage ? ' has-custom-image' : ''}`,
      style: `--cover-base:${color};--cover-ink:${ink};--emblem-scale:${emblemSize}`,
      dataset: {
        template,
        titleFont,
        emblemPos,
        imageFit,
        imageOverlay: String(Boolean(customImage && imageOverlay)),
        hideText: String(Boolean(customImage && hideTitleOnImage)),
      },
      'aria-hidden': 'true',
    },
    children
  );
}

