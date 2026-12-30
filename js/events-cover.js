/* =====================================================================
   Notestory — Book Cover Studio Event Bindings
   3D/Flat preview switching, drag-to-rotate, stage themes/lighting,
   custom cover image upload, reset & save handlers.
   ===================================================================== */

import {
  applyBook3dTransform,
  compressCoverImageFile,
  renderCoverStudioPreview,
  setCoverPreviewMode,
  setStageBackground,
  setStageDecor,
} from './cover-studio.js';
import { renderAll } from './layout.js';
import { cover3dState, getActiveStory, persistNow, showToast, store } from './state.js';
import { normalizeCover } from './storage.js';
import { $, $$ } from './utils.js';

export function bindCoverEvents() {
  // 3D / Flat Book Cover Preview controls + drag-to-rotate
  $('#btnPreview3D').addEventListener('click', () => setCoverPreviewMode('3d'));
  $('#btnPreviewFlat').addEventListener('click', () => setCoverPreviewMode('flat'));
  $$('#book3dAngles [data-angle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      cover3dState.spinning = false;
      const angle = btn.dataset.angle;
      if (angle === 'front') {
        cover3dState.rx = -4;
        cover3dState.ry = -12;
      } else if (angle === 'spine') {
        cover3dState.rx = -2;
        cover3dState.ry = 86;
      } else if (angle === 'back') {
        cover3dState.rx = -4;
        cover3dState.ry = 188;
      }
      applyBook3dTransform();
    });
  });
  $('#btnToggleAutoSpin').addEventListener('click', () => {
    cover3dState.spinning = !cover3dState.spinning;
    applyBook3dTransform();
  });
  $$('#book3dBgPicker .stage-bg-swatch').forEach((btn) => {
    btn.addEventListener('click', () => setStageBackground(btn.dataset.bg));
  });
  $('#book3dBackdropSelect')?.addEventListener('change', (e) => {
    setStageDecor(e.target.value, undefined, undefined);
  });
  $('#book3dPropsSelect')?.addEventListener('change', (e) => {
    setStageDecor(undefined, e.target.value, undefined);
  });
  $('#book3dLightingSelect')?.addEventListener('change', (e) => {
    setStageDecor(undefined, undefined, e.target.value);
  });
  $$('#coverSpineAlignGroup .spine-align-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!store.draftCover) return;
      store.draftCover.spineAlign = btn.dataset.align;
      renderCoverStudioPreview();
    });
  });

  const stage3d = $('#book3dStage');
  const model3d = $('#book3dModel');
  let dragActive = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragBaseRx = 0;
  let dragBaseRy = 0;

  stage3d.addEventListener('pointerdown', (e) => {
    dragActive = true;
    cover3dState.spinning = false;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragBaseRx = cover3dState.rx;
    dragBaseRy = cover3dState.ry;
    model3d.classList.remove('is-spinning');
    model3d.classList.add('is-dragging');
    $('#btnToggleAutoSpin').setAttribute('aria-pressed', 'false');
    if (stage3d.setPointerCapture) stage3d.setPointerCapture(e.pointerId);
  });
  stage3d.addEventListener('pointermove', (e) => {
    if (!dragActive) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    cover3dState.ry = dragBaseRy + dx * 0.65;
    cover3dState.rx = Math.max(-38, Math.min(38, dragBaseRx - dy * 0.45));
    model3d.style.setProperty('--rx', `${cover3dState.rx.toFixed(1)}deg`);
    model3d.style.setProperty('--ry', `${cover3dState.ry.toFixed(1)}deg`);
  });
  const endDrag = () => {
    if (!dragActive) return;
    dragActive = false;
    model3d.classList.remove('is-dragging');
  };
  stage3d.addEventListener('pointerup', endDrag);
  stage3d.addEventListener('pointercancel', endDrag);
  $('#dlgCover').addEventListener('close', () => {
    cover3dState.spinning = false;
    model3d.classList.remove('is-spinning', 'is-dragging');
  });

  // Book Cover Studio controls
  $('#coverPrimaryColor').addEventListener('input', (e) => {
    if (!store.draftCover) return;
    store.draftCover.primaryColor = e.target.value;
    renderCoverStudioPreview();
  });
  $('#coverAccentColor').addEventListener('input', (e) => {
    if (!store.draftCover) return;
    store.draftCover.accentColor = e.target.value;
    renderCoverStudioPreview();
  });
  $('#coverTemplateSelect').addEventListener('change', (e) => {
    if (!store.draftCover) return;
    store.draftCover.template = e.target.value;
    renderCoverStudioPreview();
  });
  $('#coverSpineSelect').addEventListener('change', (e) => {
    if (!store.draftCover) return;
    store.draftCover.spineStyle = e.target.value;
    renderCoverStudioPreview();
  });
  $('#coverTitleFontSelect').addEventListener('change', (e) => {
    if (!store.draftCover) return;
    store.draftCover.titleFont = e.target.value;
    renderCoverStudioPreview();
  });
  $('#coverEmblemSizeRange').addEventListener('input', (e) => {
    if (!store.draftCover) return;
    store.draftCover.emblemSize = Number(e.target.value) || 1;
    renderCoverStudioPreview();
  });
  $$('#coverEmblemPosGrid .pos-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!store.draftCover) return;
      store.draftCover.emblemPos = btn.dataset.pos;
      renderCoverStudioPreview();
    });
  });
  $('#coverSpineTextInput').addEventListener('input', (e) => {
    if (!store.draftCover) return;
    store.draftCover.spineText = e.target.value;
    renderCoverStudioPreview();
  });
  $('#coverBackBlurbInput').addEventListener('input', (e) => {
    if (!store.draftCover) return;
    store.draftCover.backBlurb = e.target.value;
    renderCoverStudioPreview();
  });
  $('#coverBackFooterInput').addEventListener('input', (e) => {
    if (!store.draftCover) return;
    store.draftCover.backFooter = e.target.value;
    renderCoverStudioPreview();
  });
  $('#btnCoverReset').addEventListener('click', () => {
    const story = getActiveStory();
    if (!story) return;
    store.draftCover = normalizeCover({}, story.color);
    store.draftCover.emblem = GENRE_EMBLEMS[story.genre] || '✒';
    $('#coverPrimaryColor').value = store.draftCover.primaryColor;
    $('#coverAccentColor').value = store.draftCover.accentColor;
    $('#coverTemplateSelect').value = store.draftCover.template;
    $('#coverSpineSelect').value = store.draftCover.spineStyle;
    $('#coverTitleFontSelect').value = store.draftCover.titleFont;
    $('#coverEmblemSizeRange').value = '1';
    $('#coverSpineTextInput').value = '';
    $('#coverBackBlurbInput').value = '';
    $('#coverBackFooterInput').value = '';
    const statusEl = $('#coverImageStatus');
    if (statusEl) statusEl.textContent = 'Hỗ trợ JPG, PNG, WebP, GIF — tự động nén vừa khung để lưu cục bộ.';
    renderCoverStudioPreview();
  });
  $('#btnUploadCoverImage')?.addEventListener('click', () => {
    $('#coverImageFileInput')?.click();
  });
  $('#coverImageFileInput')?.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file || !store.draftCover) return;
    const statusEl = $('#coverImageStatus');
    try {
      if (statusEl) statusEl.textContent = 'Đang xử lý ảnh...';
      const dataUrl = await compressCoverImageFile(file);
      store.draftCover.imageData = dataUrl;
      store.draftCover.imageAssetId = '';
      if (statusEl) statusEl.textContent = 'Đã tải ảnh bìa cá nhân (bấm "Áp dụng bìa sách" để lưu).';
      renderCoverStudioPreview();
    } catch (err) {
      if (statusEl) statusEl.textContent = err.message || 'Không thể tải ảnh.';
      showToast(err.message || 'Không thể tải ảnh.', 3500);
    }
  });
  $('#btnRemoveCoverImage')?.addEventListener('click', () => {
    if (!store.draftCover) return;
    store.draftCover.imageData = '';
    store.draftCover.imageAssetId = '';
    store.draftCover.hideTitleOnImage = false;
    const statusEl = $('#coverImageStatus');
    if (statusEl) statusEl.textContent = 'Đã gỡ ảnh bìa cá nhân.';
    renderCoverStudioPreview();
  });
  $('#coverImageFitSelect')?.addEventListener('change', (e) => {
    if (!store.draftCover) return;
    store.draftCover.imageFit = e.target.value === 'contain' ? 'contain' : 'cover';
    renderCoverStudioPreview();
  });
  $('#coverImageOverlayInput')?.addEventListener('change', (e) => {
    if (!store.draftCover) return;
    store.draftCover.imageOverlay = e.target.checked;
    renderCoverStudioPreview();
  });
  $('#coverHideTitleInput')?.addEventListener('change', (e) => {
    if (!store.draftCover) return;
    store.draftCover.hideTitleOnImage = e.target.checked;
    renderCoverStudioPreview();
  });
  $('#btnCoverSave').addEventListener('click', () => {
    const story = getActiveStory();
    if (!story || !store.draftCover) return;
    story.cover = normalizeCover(store.draftCover, store.draftCover.primaryColor);
    story.color = story.cover.primaryColor;
    story.updatedAt = new Date().toISOString();
    persistNow(true);
    renderAll();
    $('#dlgCover').close();
    showToast('Đã lưu thiết kế bìa sách!');
  });

}
