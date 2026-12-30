/* =====================================================================
   Notestory — Đường Sách Physics & Collision Helpers
   Pure road bounds, stage AABB collision & fountain basin exclusion.
   ===================================================================== */

import {
  CATHEDRAL_FOUNTAIN,
  EVENT_STAGE,
  ROAD_LEFT,
  ROAD_RIGHT,
  STAGE_PLAZA_BOTTOM,
  STAGE_PLAZA_LEFT,
  STAGE_PLAZA_RIGHT,
  STAGE_PLAZA_TOP,
} from './data.js';

export function getRoadBoundsAtY(y) {
  if (y >= STAGE_PLAZA_TOP && y <= STAGE_PLAZA_BOTTOM) {
    return { left: STAGE_PLAZA_LEFT, right: STAGE_PLAZA_RIGHT };
  }
  return { left: ROAD_LEFT, right: ROAD_RIGHT };
}

export function getStageCollisionBox(pad = 16) {
  return {
    left: EVENT_STAGE.x - EVENT_STAGE.w / 2 - pad,
    right: EVENT_STAGE.x + EVENT_STAGE.w / 2 + pad,
    // Cover full height of the giant LED screen + overhead truss roof bar (sy - 68)
    top: EVENT_STAGE.y - EVENT_STAGE.h / 2 - 70,
    bottom: EVENT_STAGE.y + EVENT_STAGE.h / 2 + 10,
  };
}

export function isInsideStage(x, y, pad = 18) {
  const b = getStageCollisionBox(pad);
  return x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
}

export function resolveStageCollision(ent, pad = 16) {
  const b = getStageCollisionBox(pad);
  if (ent.x <= b.left || ent.x >= b.right || ent.y <= b.top || ent.y >= b.bottom) return false;
  const dLeft = ent.x - b.left;
  const dRight = b.right - ent.x;
  const dTop = ent.y - b.top;
  const dBottom = b.bottom - ent.y;
  const m = Math.min(dLeft, dRight, dTop, dBottom);
  if (m === dLeft) ent.x = b.left;
  else if (m === dRight) ent.x = b.right;
  else if (m === dTop) ent.y = b.top;
  else ent.y = b.bottom;
  return true;
}

export function resolveFountainCollision(ent, pad = 10) {
  const rx = 86 + pad;
  const ry = 35 + pad;
  const dx = ent.x - CATHEDRAL_FOUNTAIN.x;
  const dy = ent.y - (CATHEDRAL_FOUNTAIN.y + 2);
  const norm = Math.hypot(dx / rx, dy / ry);
  if (norm < 1) {
    if (norm < 0.001) {
      ent.y = CATHEDRAL_FOUNTAIN.y + 2 + ry;
    } else {
      ent.x = CATHEDRAL_FOUNTAIN.x + dx / norm;
      ent.y = CATHEDRAL_FOUNTAIN.y + 2 + dy / norm;
    }
    return true;
  }
  return false;
}
