/* =====================================================================
   Notestory — Đường Sách Offscreen Static Ground Layer Cache
   Pre-renders sidewalks, brick avenue, rounded stage plaza, curbs,
   corner flowerbeds, benches, planters & gate stone plinths once per
   time-of-day, cutting ~250 draw calls/frame to 1 GPU blit.
   ===================================================================== */

import { WORLD_H, WORLD_W } from './data.js';

let cachedKey = '';
let cachedCanvas = null;

export function getStaticGroundCanvas(key, drawFn) {
  if (cachedCanvas && cachedKey === key) return cachedCanvas;
  if (!cachedCanvas) {
    cachedCanvas = document.createElement('canvas');
    cachedCanvas.width = WORLD_W;
    cachedCanvas.height = WORLD_H;
  }
  const sctx = cachedCanvas.getContext('2d');
  if (!sctx) return null;
  sctx.clearRect(0, 0, WORLD_W, WORLD_H);
  drawFn(sctx);
  cachedKey = key;
  return cachedCanvas;
}

export function drawStaticGroundSlice(ctx, key, viewTop, viewBottom, drawFn) {
  const layer = getStaticGroundCanvas(key, drawFn);
  if (!layer) {
    drawFn(ctx);
    return;
  }
  const sy = Math.max(0, Math.floor(viewTop));
  const ey = Math.min(WORLD_H, Math.ceil(viewBottom));
  const sh = ey - sy;
  if (sh <= 0) return;
  ctx.drawImage(layer, 0, sy, WORLD_W, sh, 0, sy, WORLD_W, sh);
}

export function invalidateStaticGroundCache() {
  cachedKey = '';
}
