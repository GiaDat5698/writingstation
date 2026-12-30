import { COVER_ACCENT_SWATCHES, COVER_EMBLEM_CATEGORIES, COVER_SWATCHES, COVER_TITLE_FONTS } from './constants.js';
import { createEmblemElement, getEmblemLabel, renderEmblemNode } from './cover-emblems.js';

let stageArtModule = null;
let stageArtPromise = null;
function ensureStageArt() {
  if (stageArtModule) return Promise.resolve(stageArtModule);
  if (stageArtPromise) return stageArtPromise;
  stageArtPromise = import('./cover-stage-art.js')
    .then((mod) => {
      stageArtModule = mod;
      return mod;
    })
    .catch((err) => {
      stageArtPromise = null;
      console.error('Failed to load cover stage art:', err);
      return null;
    });
  return stageArtPromise;
}
import { GENRE_EMBLEMS, createBookCover } from './discover-hubs.js';
import { cover3dState, getActiveStory, showToast, store } from './state.js';
import { normalizeCover } from './storage.js';
import { $, $$, displayAuthor, el, openDialogSafe } from './utils.js';

// ---------- Book Cover Decorator Studio (3D + Flat) ----------
export function applyBook3dTransform() {
  const model = $('#book3dModel');
  if (!model) return;
  model.style.setProperty('--rx', `${cover3dState.rx.toFixed(1)}deg`);
  model.style.setProperty('--ry', `${cover3dState.ry.toFixed(1)}deg`);
  model.classList.toggle('is-spinning', cover3dState.spinning);
  $('#btnToggleAutoSpin').setAttribute('aria-pressed', String(cover3dState.spinning));
}

const STAGE_BG_KEY = 'notestory_cover_stage_bg_v1';
const STAGE_BACKDROP_KEY = 'notestory_cover_stage_backdrop_v1';
const STAGE_PROPS_KEY = 'notestory_cover_stage_props_v1';
const STAGE_LIGHTING_KEY = 'notestory_cover_stage_lighting_v1';
const STAGE_BG_VALUES = [
  'slate',
  'wood',
  'charcoal',
  'sage',
  'light',
  'oriental_red',
  'ink_wash',
  'jade_palace',
  'royal_velvet',
  'baroque_gold',
  'forest_mist',
  'nature_sun',
  'stream_jade',
  'ocean_deep',
  'ocean_sunset',
  'cafe_warm',
];
const STAGE_BACKDROP_VALUES = [
  'none', 'dragon', 'ink_painting', 'curtain_chandelier', 'western_library',
  'forest', 'nature', 'stream', 'ocean', 'cafe',
];
const STAGE_PROPS_VALUES = ['none', 'oriental_desk', 'western_desk', 'both'];
const STAGE_LIGHTING_VALUES = ['auto', 'sunbeams', 'candle', 'moonlight', 'studio', 'off'];
let currentStageBackdrop = 'none';
let currentStageProps = 'none';
let currentStageLighting = 'auto';
let currentStageBg = 'slate';

function resolveAutoLighting(bg, backdrop) {
  if (backdrop === 'forest' || backdrop === 'nature' || backdrop === 'stream' || backdrop === 'ocean') return 'sunbeams';
  if (backdrop === 'cafe' || backdrop === 'curtain_chandelier' || backdrop === 'western_library' || backdrop === 'dragon') return 'candle';
  if (backdrop === 'ink_painting') return 'studio';
  if (bg === 'forest_mist' || bg === 'nature_sun' || bg === 'stream_jade' || bg === 'ocean_sunset') return 'sunbeams';
  if (bg === 'cafe_warm' || bg === 'wood' || bg === 'oriental_red' || bg === 'baroque_gold') return 'candle';
  if (bg === 'ocean_deep' || bg === 'royal_velvet' || bg === 'slate' || bg === 'charcoal') return 'moonlight';
  return 'studio';
}

function applyEffectiveStageLighting() {
  const stage = $('#book3dStage');
  if (!stage) return;
  const resolved =
    currentStageLighting === 'auto'
      ? resolveAutoLighting(currentStageBg, currentStageBackdrop)
      : currentStageLighting;
  stage.dataset.stageLighting = resolved;
}
const SPINE_FONT_MAX = 10;
const SPINE_FONT_MIN = 6;
const SPINE_FONT_STEP = 0.25;
const SPINE_FIT_SAFETY = 0.4; // px of slack so sub-pixel rounding never triggers an ellipsis
let spineTextProbe = null;

function measureSpineTextLength(text, fontSize, titleFont = 'default') {
  if (!spineTextProbe || !spineTextProbe.isConnected) {
    spineTextProbe = document.createElement('span');
    spineTextProbe.className = 'jacket-spine-text spine-text-probe';
    spineTextProbe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(spineTextProbe);
  }
  spineTextProbe.dataset.titleFont = titleFont;
  spineTextProbe.textContent = text;
  spineTextProbe.style.fontSize = `${fontSize}px`;
  return spineTextProbe.getBoundingClientRect().height;
}

// Pick the largest font size (--spine-font-max, 10px by default, down to 6px)
// at which the whole spine title fits the free length between the top edge and
// the emblem. The probe measures real rendered text because glyph advances and
// display faces differ greatly at small sizes.
function fitSpineText(el) {
  if (!el) return;
  el.style.removeProperty('font-size');
  el.classList.remove('is-clamped');
  const cs = getComputedStyle(el);
  const available = parseFloat(cs.height);
  if (!Number.isFinite(available) || available <= 0) return; // Hidden preview (other mode)

  const text = el.textContent || '';
  const titleFont = el.dataset.titleFont || 'default';
  const cssMax = parseFloat(cs.getPropertyValue('--spine-font-max'));
  const maxSize = Number.isFinite(cssMax) && cssMax > 0 ? Math.min(cssMax, 16) : SPINE_FONT_MAX;
  const limit = available - SPINE_FIT_SAFETY;
  let size = maxSize;

  if (measureSpineTextLength(text, maxSize, titleFont) > limit) {
    size = SPINE_FONT_MIN;
    const first = Math.max(SPINE_FONT_MIN, +(maxSize - SPINE_FONT_STEP).toFixed(2));
    for (let s = first; s >= SPINE_FONT_MIN; s = +(s - SPINE_FONT_STEP).toFixed(2)) {
      if (measureSpineTextLength(text, s, titleFont) <= limit) {
        size = s;
        break;
      }
    }
  }
  el.style.fontSize = `${size}px`;
  // Still too long at the minimum size: CSS keeps the beginning of the title
  // at the visual bottom and clamps the rest with an ellipsis at the top.
  if (measureSpineTextLength(text, size, titleFont) > available) el.classList.add('is-clamped');
}

let spineFontRefitQueued = false;

function fitVisibleSpineTexts() {
  const nodes = $$('#dlgCover .jacket-spine-text');
  nodes.forEach((el) => fitSpineText(el));
  // Web fonts load asynchronously and often run wider than the fallback:
  // re-fit once the selected face is ready so its real glyphs decide the size.
  if (!nodes.length || spineFontRefitQueued || !document.fonts || !document.fonts.ready) return;
  spineFontRefitQueued = true;
  document.fonts.ready
    .then(() => {
      spineFontRefitQueued = false;
      $$('#dlgCover .jacket-spine-text').forEach((el) => fitSpineText(el));
    })
    .catch(() => {
      spineFontRefitQueued = false;
    });
}

export function setStageBackground(bg) {
  const next = STAGE_BG_VALUES.includes(bg) ? bg : 'slate';
  currentStageBg = next;
  const stage = $('#book3dStage');
  if (stage) stage.dataset.stageBg = next;
  $$('#book3dBgPicker .stage-bg-swatch').forEach((btn) => {
    btn.setAttribute('aria-checked', String(btn.dataset.bg === next));
  });
  applyEffectiveStageLighting();
  try {
    localStorage.setItem(STAGE_BG_KEY, next);
  } catch {
    // Ignore storage errors
  }
}

export function loadStageBackground() {
  try {
    const saved = localStorage.getItem(STAGE_BG_KEY);
    return STAGE_BG_VALUES.includes(saved) ? saved : 'slate';
  } catch {
    return 'slate';
  }
}

export function setStageDecor(backdropId, propsId, lightingId) {
  if (backdropId !== undefined) {
    currentStageBackdrop = STAGE_BACKDROP_VALUES.includes(backdropId) ? backdropId : 'none';
    const sel = $('#book3dBackdropSelect');
    if (sel) sel.value = currentStageBackdrop;
    try {
      localStorage.setItem(STAGE_BACKDROP_KEY, currentStageBackdrop);
    } catch {
      // Ignore storage errors
    }
  }
  if (propsId !== undefined) {
    currentStageProps = STAGE_PROPS_VALUES.includes(propsId) ? propsId : 'none';
    const sel = $('#book3dPropsSelect');
    if (sel) sel.value = currentStageProps;
    try {
      localStorage.setItem(STAGE_PROPS_KEY, currentStageProps);
    } catch {
      // Ignore storage errors
    }
  }
  if (lightingId !== undefined) {
    currentStageLighting = STAGE_LIGHTING_VALUES.includes(lightingId) ? lightingId : 'auto';
    const sel = $('#book3dLightingSelect');
    if (sel) sel.value = currentStageLighting;
    try {
      localStorage.setItem(STAGE_LIGHTING_KEY, currentStageLighting);
    } catch {
      // Ignore storage errors
    }
  }
  const stage = $('#book3dStage');
  if (stage) stage.dataset.stageProps = currentStageProps;
  applyEffectiveStageLighting();
  if (stageArtModule) {
    stageArtModule.renderStageDecor(
      $('#book3dBackdropLayer'),
      $('#book3dPropsLayer'),
      currentStageBackdrop,
      currentStageProps
    );
  } else if (currentStageBackdrop !== 'none' || currentStageProps !== 'none') {
    ensureStageArt().then((mod) => {
      if (mod) {
        mod.renderStageDecor(
          $('#book3dBackdropLayer'),
          $('#book3dPropsLayer'),
          currentStageBackdrop,
          currentStageProps
        );
      }
    });
  }
}

export function loadStageDecor() {
  try {
    const b = localStorage.getItem(STAGE_BACKDROP_KEY);
    const p = localStorage.getItem(STAGE_PROPS_KEY);
    const l = localStorage.getItem(STAGE_LIGHTING_KEY);
    return {
      backdrop: STAGE_BACKDROP_VALUES.includes(b) ? b : 'none',
      props: STAGE_PROPS_VALUES.includes(p) ? p : 'none',
      lighting: STAGE_LIGHTING_VALUES.includes(l) ? l : 'auto',
    };
  } catch {
    return { backdrop: 'none', props: 'none', lighting: 'auto' };
  }
}

export function setCoverPreviewMode(mode) {
  cover3dState.mode = mode === 'flat' ? 'flat' : '3d';
  const is3d = cover3dState.mode === '3d';
  $('#btnPreview3D').setAttribute('aria-pressed', String(is3d));
  $('#btnPreviewFlat').setAttribute('aria-pressed', String(!is3d));
  $('#book3dStage').hidden = !is3d;
  $('#book3dAngles').hidden = !is3d;
  const bgRow = $('#book3dBgRow');
  if (bgRow) bgRow.hidden = !is3d;
  $('#coverJacketPreview').hidden = is3d;
  $('#coverPreviewHint').textContent = is3d
    ? 'Kéo ngang/dọc để xoay sách 3D và xem bìa trước, gáy sách, bìa sau.'
    : 'Xem trước trải phẳng: Bìa sau · Gáy sách · Bìa trước.';
  if (is3d) applyBook3dTransform();
  else {
    cover3dState.spinning = false;
    $('#book3dModel').classList.remove('is-spinning');
  }
  fitVisibleSpineTexts();
}

export function buildBackCoverNode(story, primary, ink, blurb, footer) {
  return el(
    'div',
    { className: 'jacket-back', style: `--cover-base:${primary};--cover-ink:${ink}` },
    [
      el('div', { className: 'jacket-back-top' }, [
        el('span', { className: 'jacket-back-genre', text: story.genre || 'Truyện' }),
        createEmblemElement('jacket-back-emblem', store.draftCover.emblem || '', { tag: 'span', 'aria-hidden': 'true' }),
      ]),
      el('p', { className: 'jacket-back-blurb', text: blurb }),
      el('div', { className: 'jacket-back-footer', text: footer }),
    ]
  );
}

export function buildSpineNode(primary, ink, spineStyle, spineTitle, spineAlign = 'center', titleFont = 'default') {
  return el(
    'div',
    {
      className: 'jacket-spine',
      style: `--cover-base:${primary};--cover-ink:${ink}`,
      dataset: { spine: spineStyle, spineAlign, titleFont },
    },
    [
      el('span', { className: 'jacket-spine-text', text: spineTitle, dataset: { titleFont } }),
      createEmblemElement('jacket-spine-emblem', store.draftCover.emblem || '', { tag: 'span', 'aria-hidden': 'true' }),
    ]
  );
}

export function renderCoverStudioPreview() {
  const story = getActiveStory();
  if (!story || !store.draftCover) return;

  const primary = /^#[0-9a-fA-F]{6}$/.test(store.draftCover.primaryColor) ? store.draftCover.primaryColor : '#2f5d62';
  const ink = /^#[0-9a-fA-F]{6}$/.test(store.draftCover.accentColor) ? store.draftCover.accentColor : '#f8eed4';
  const blurb =
    store.draftCover.backBlurb.trim() ||
    story.synopsis ||
    '“Mỗi trang sách là một bến đỗ bình yên cho những câu chuyện chưa kịp kể.”';
  const footer = store.draftCover.backFooter.trim() || `writingstation · ${displayAuthor(story)}`;
  const spineTitle = store.draftCover.spineText.trim() || story.title;
  const spineStyle = store.draftCover.spineStyle || 'solid';
  const titleFont = COVER_TITLE_FONTS.includes(store.draftCover.titleFont) ? store.draftCover.titleFont : 'default';

  $('#coverPrimaryHex').textContent = primary.toUpperCase();
  $('#coverAccentHex').textContent = ink.toUpperCase();

  // Update flat jacket spread
  const backEl = $('#previewBackCover');
  backEl.style.setProperty('--cover-base', primary);
  backEl.style.setProperty('--cover-ink', ink);
  $('#prevBackGenre').textContent = story.genre || 'Truyện';
  renderEmblemNode($('#prevBackEmblem'), store.draftCover.emblem || '');
  $('#prevBackBlurb').textContent = blurb;
  $('#prevBackFooter').textContent = footer;

  const spineEl = $('#previewSpine');
  const spineAlign = ['top', 'center', 'bottom'].includes(store.draftCover.spineAlign) ? store.draftCover.spineAlign : 'center';
  spineEl.style.setProperty('--cover-base', primary);
  spineEl.style.setProperty('--cover-ink', ink);
  spineEl.dataset.spine = spineStyle;
  spineEl.dataset.spineAlign = spineAlign;
  spineEl.dataset.titleFont = titleFont;
  $('#prevSpineText').textContent = spineTitle;
  $('#prevSpineText').dataset.titleFont = titleFont;
  renderEmblemNode($('#prevSpineEmblem'), store.draftCover.emblem || '');

  const frontStory = {
    ...story,
    color: primary,
    cover: { ...store.draftCover, primaryColor: primary, accentColor: ink },
  };
  $('#previewFrontWrap').replaceChildren(createBookCover(frontStory, 'book-cover-hero'));

  // Update interactive 3D hardcover faces
  $('#book3dFront').replaceChildren(createBookCover(frontStory, 'book-cover-hero'));
  $('#book3dSpine').replaceChildren(buildSpineNode(primary, ink, spineStyle, spineTitle, spineAlign, titleFont));
  $('#book3dBack').replaceChildren(buildBackCoverNode(story, primary, ink, blurb, footer));
  fitVisibleSpineTexts();

  $$('#coverEmblemPicker .emblem-btn').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.emblem === store.draftCover.emblem));
  });
  $('#coverEmblemSizeLabel').textContent = `${Number(store.draftCover.emblemSize || 1).toFixed(1)}×`;
  $$('#coverEmblemPosGrid .pos-btn').forEach((btn) => {
    btn.setAttribute('aria-checked', String(btn.dataset.pos === (store.draftCover.emblemPos || 'center')));
  });
  $$('#coverSpineAlignGroup .spine-align-btn').forEach((btn) => {
    btn.setAttribute('aria-checked', String(btn.dataset.align === spineAlign));
  });

  // Sync custom image controls
  const hasImg = Boolean(store.draftCover.imageData);
  const removeBtn = $('#btnRemoveCoverImage');
  const optsEl = $('#coverImageOptions');
  const fitSel = $('#coverImageFitSelect');
  const overlayChk = $('#coverImageOverlayInput');
  const hideChk = $('#coverHideTitleInput');
  if (removeBtn) removeBtn.hidden = !hasImg;
  if (optsEl) optsEl.hidden = !hasImg;
  if (fitSel) fitSel.value = store.draftCover.imageFit === 'contain' ? 'contain' : 'cover';
  if (overlayChk) overlayChk.checked = store.draftCover.imageOverlay !== false;
  if (hideChk) hideChk.checked = Boolean(store.draftCover.hideTitleOnImage);
}

export function compressCoverImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\/(jpeg|jpg|png|webp|gif)$/i.test(file.type)) {
      reject(new Error('Vui lòng chọn ảnh định dạng JPG, PNG, WebP hoặc GIF.'));
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      reject(new Error('Ảnh quá lớn (vượt quá 12 MB). Hãy chọn ảnh nhỏ hơn.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc file ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File ảnh bị lỗi hoặc không hợp lệ.'));
      img.onload = () => {
        const maxW = 480;
        const maxH = 720;
        const scale = Math.min(1, maxW / img.width, maxH / img.height);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Trình duyệt không hỗ trợ xử lý ảnh.'));
          return;
        }
        ctx.fillStyle =
          store.draftCover && /^#[0-9a-fA-F]{6}$/.test(store.draftCover.primaryColor)
            ? store.draftCover.primaryColor
            : '#1f2630';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        let dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        if (dataUrl.length > 260000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.62);
        }
        if (dataUrl.length > 580000) {
          reject(new Error('Ảnh sau khi nén vẫn quá nặng. Hãy chọn ảnh đơn giản hơn.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function openCoverDialog() {
  const story = getActiveStory();
  if (!story) {
    showToast('Hãy chọn hoặc tạo một tác phẩm trước khi trang trí bìa.');
    return;
  }

  const base = normalizeCover(story.cover, story.color);
  if (!story.cover || story.cover.emblem === undefined) {
    base.emblem = GENRE_EMBLEMS[story.genre] || '✒';
  }
  store.draftCover = { ...base };
  cover3dState.rx = -6;
  cover3dState.ry = -28;
  cover3dState.spinning = false;
  setStageBackground(loadStageBackground());
  const savedDecor = loadStageDecor();
  setStageDecor(savedDecor.backdrop, savedDecor.props, savedDecor.lighting);
  setCoverPreviewMode('3d');

  $('#coverPrimaryColor').value = store.draftCover.primaryColor;
  $('#coverAccentColor').value = store.draftCover.accentColor;
  $('#coverTemplateSelect').value = store.draftCover.template;
  $('#coverSpineSelect').value = store.draftCover.spineStyle;
  $('#coverTitleFontSelect').value = store.draftCover.titleFont;
  $('#coverEmblemSizeRange').value = String(store.draftCover.emblemSize || 1);
  $('#coverSpineTextInput').value = store.draftCover.spineText;
  $('#coverBackBlurbInput').value = store.draftCover.backBlurb;
  $('#coverBackFooterInput').value = store.draftCover.backFooter;

  // Populate quick background & foil/accent swatches
  $('#coverPrimarySwatches').replaceChildren(
    ...COVER_SWATCHES.map((hex) =>
      el('button', {
        type: 'button',
        className: 'color-swatch-btn',
        style: `background:${hex}`,
        title: `Chọn màu nền ${hex}`,
        'aria-label': `Chọn màu nền ${hex}`,
        onClick: () => {
          store.draftCover.primaryColor = hex;
          $('#coverPrimaryColor').value = hex;
          renderCoverStudioPreview();
        },
      })
    )
  );

  const accentSwatchesEl = $('#coverAccentSwatches');
  if (accentSwatchesEl) {
    accentSwatchesEl.replaceChildren(
      ...COVER_ACCENT_SWATCHES.map((hex) =>
        el('button', {
          type: 'button',
          className: 'color-swatch-btn',
          style: `background:${hex}`,
          title: `Chọn màu chữ & khung ${hex}`,
          'aria-label': `Chọn màu chữ & khung ${hex}`,
          onClick: () => {
            store.draftCover.accentColor = hex;
            $('#coverAccentColor').value = hex;
            renderCoverStudioPreview();
          },
        })
      )
    );
  }

  // Detect which category holds the story's current emblem
  const foundCat = COVER_EMBLEM_CATEGORIES.find((c) => c.items.includes(store.draftCover.emblem));
  store.activeEmblemCat = foundCat ? foundCat.id : 'classic';

  const renderEmblemCategoryPicker = () => {
    $('#coverEmblemCats').replaceChildren(
      ...COVER_EMBLEM_CATEGORIES.map((cat) =>
        el('button', {
          type: 'button',
          className: `emblem-cat-btn${cat.id === store.activeEmblemCat ? ' is-active' : ''}`,
          role: 'tab',
          'aria-selected': String(cat.id === store.activeEmblemCat),
          text: cat.label,
          onClick: () => {
            store.activeEmblemCat = cat.id;
            renderEmblemCategoryPicker();
          },
        })
      )
    );

    const currentCat = COVER_EMBLEM_CATEGORIES.find((c) => c.id === store.activeEmblemCat) || COVER_EMBLEM_CATEGORIES[0];
    const items = [...currentCat.items, ''];
    $('#coverEmblemPicker').replaceChildren(
      ...items.map((sym) => {
        const label = getEmblemLabel(sym);
        const btn = el('button', {
          type: 'button',
          className: 'emblem-btn',
          dataset: { emblem: sym },
          title: label,
          'aria-label': label,
          'aria-pressed': String(store.draftCover.emblem === sym),
          onClick: () => {
            store.draftCover.emblem = sym;
            renderCoverStudioPreview();
          },
        });
        if (sym) renderEmblemNode(btn, sym);
        else btn.textContent = '∅';
        return btn;
      })
    );
  };

  renderEmblemCategoryPicker();

  renderCoverStudioPreview();
  openDialogSafe($('#dlgCover'));
  fitVisibleSpineTexts();
}
