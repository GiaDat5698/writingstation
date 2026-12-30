import { ANONYMOUS_LABEL, READING_WPM } from './constants.js';

// ---------- Helpers ----------

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export function uid(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function todayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function safeIso(val, fallback) {
  if (!val) return fallback;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? fallback : d.toISOString();
}

function activeLocale() {
  try {
    return localStorage.getItem('notestory_ui_lang_v1') === 'en' ? 'en-US' : 'vi-VN';
  } catch {
    return 'vi-VN';
  }
}

export function formatTime(isoOrDate) {
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString(activeLocale(), { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function formatShortDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(activeLocale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export function formatNumber(n) {
  return (Number(n) || 0).toLocaleString(activeLocale());
}

export function countWords(text) {
  if (!text) return 0;
  const cleaned = String(text).replace(/[*_`>#~]/g, ' ').trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function countChars(text) {
  return text ? String(text).length : 0;
}

export function estimateReadMinutes(words) {
  if (!words) return 0;
  return Math.max(1, Math.round(words / READING_WPM));
}

export function slugifyFilename(name) {
  const base = String(name || 'truyen')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'truyen';
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function parseTags(raw) {
  if (Array.isArray(raw)) {
    return [...new Set(raw.map((t) => String(t || '').trim()).filter(Boolean))].slice(0, 12);
  }
  return [
    ...new Set(
      String(raw || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
    ),
  ].slice(0, 12);
}

export function displayAuthor(story) {
  if (!story) return ANONYMOUS_LABEL;
  if (story.anonymous) return ANONYMOUS_LABEL;
  return story.author && story.author.trim() ? story.author.trim() : ANONYMOUS_LABEL;
}

export function avatarInitial(name) {
  const clean = String(name || 'Đ').trim();
  return clean ? clean.charAt(0).toUpperCase() : 'Đ';
}

export function isImeConfirm(event) {
  return Boolean(event.isComposing) || event.keyCode === 229;
}

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'className') {
      node.className = value;
    } else if (key === 'text') {
      node.textContent = value;
    } else if (key === 'dataset') {
      for (const [dk, dv] of Object.entries(value)) {
        node.dataset[dk] = dv;
      }
    } else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else {
      node.setAttribute(key, value === true ? '' : String(value));
    }
  }
  for (const child of children) {
    if (child === null || child === undefined) continue;
    node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

export function openDialogSafe(dlg) {
  if (!dlg || dlg.open) return;
  if (typeof dlg.showModal === 'function') {
    dlg.showModal();
  } else {
    dlg.setAttribute('open', '');
  }
}
