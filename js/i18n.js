/* =====================================================================
   Notestory — Full Reversible UI Translation (VI <-> EN)
   Translates interface chrome, labels, tooltips, options, and dynamic
   counts only; never alters user stories, titles, or comments.
   ===================================================================== */

const LANG_KEY = 'notestory_ui_lang_v1';

const SKIP_SELECTOR = [
  '.reader-page',
  '#chapterContentInput',
  '#chapterTitleInput',
  '.comment-body',
  '.note-detail',
  '#translateSourcePreview',
  '#translateOutputPreview',
  '.rec-title',
  '.rec-synopsis',
  '.story-switcher-title',
  '.library-card-title',
  '.library-card-synopsis',
  '#shareStoryTitle',
  '#socialChannelName',
  '#commentAuthorInput',
  '#storyTitleInput',
  '#storyAuthorInput',
  '#storySynopsisInput',
  '#storyTagsInput',
  '#storyReferencesInput',
  '#coverSpineTextInput',
  '#coverBackBlurbInput',
  '#coverBackFooterInput',
  '#noteNameInput',
  '#noteDetailInput',
  '#shareLinkInput',
  '#btnLangToggle',
  'script',
  'style',
].join(', ');

let VI_TO_EN = {};
let DYNAMIC_RULES = [];
let enPackReady = false;
let enPackPromise = null;

function ensureEnPack() {
  if (enPackReady) return Promise.resolve(true);
  if (enPackPromise) return enPackPromise;
  enPackPromise = import('./i18n-en.js')
    .then((mod) => {
      VI_TO_EN = mod.VI_TO_EN || {};
      DYNAMIC_RULES = mod.DYNAMIC_RULES || [];
      enPackReady = true;
      return true;
    })
    .catch((err) => {
      enPackPromise = null;
      console.error('Failed to load EN dictionary:', err);
      return false;
    });
  return enPackPromise;
}

let currentLang = (() => {
  try {
    return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'vi';
  } catch {
    return 'vi';
  }
})();

let observer = null;
let isApplying = false;
let onChangeCallback = null;

function translateViToEn(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (VI_TO_EN[trimmed]) {
    return raw.replace(trimmed, VI_TO_EN[trimmed]);
  }
  for (const [regex, fn] of DYNAMIC_RULES) {
    const match = trimmed.match(regex);
    if (match) {
      const res = fn(match);
      if (res !== null && res !== undefined) {
        return raw.replace(trimmed, res);
      }
    }
  }
  return null;
}

function shouldSkip(node) {
  const el = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
  if (!el || !el.closest) return true;
  return Boolean(el.closest(SKIP_SELECTOR));
}

function applyTextNode(node, lang) {
  if (shouldSkip(node)) return;
  const val = node.nodeValue;
  if (!val || !val.trim()) return;

  if (node.__viOrig === undefined) {
    node.__viOrig = val;
  }
  if (lang === 'en') {
    const next = translateViToEn(node.__viOrig);
    if (next !== null && node.nodeValue !== next) {
      node.nodeValue = next;
    } else if (next === null && node.nodeValue !== val) {
      node.__viOrig = val;
      const fresh = translateViToEn(val);
      if (fresh !== null) node.nodeValue = fresh;
    }
  } else if (node.nodeValue !== node.__viOrig) {
    node.nodeValue = node.__viOrig;
  }
}

function applyAttr(el, attrName, storeKey, lang) {
  if (!el.hasAttribute(attrName)) return;
  if (el.dataset[storeKey] === undefined) {
    el.dataset[storeKey] = el.getAttribute(attrName);
  }
  const orig = el.dataset[storeKey];
  if (lang === 'en') {
    const next = translateViToEn(orig);
    if (next !== null) el.setAttribute(attrName, next);
  } else {
    el.setAttribute(attrName, orig);
  }
}

function applySubtree(root, lang) {
  if (!root || shouldSkip(root)) return;

  if (root.nodeType === Node.ELEMENT_NODE) {
    applyAttr(root, 'placeholder', 'viPlaceholder', lang);
    applyAttr(root, 'title', 'viTitle', lang);
    applyAttr(root, 'aria-label', 'viAriaLabel', lang);
  }

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let node = walker.nextNode();
  while (node) {
    if (node.nodeType === Node.TEXT_NODE) {
      applyTextNode(node, lang);
    } else if (node.nodeType === Node.ELEMENT_NODE && !shouldSkip(node)) {
      applyAttr(node, 'placeholder', 'viPlaceholder', lang);
      applyAttr(node, 'title', 'viTitle', lang);
      applyAttr(node, 'aria-label', 'viAriaLabel', lang);
    }
    node = walker.nextNode();
  }
}

function updateLangButton() {
  const btn = document.getElementById('btnLangToggle');
  if (!btn) return;
  btn.textContent = currentLang === 'en' ? 'EN' : 'VI';
  btn.classList.toggle('is-en', currentLang === 'en');
  btn.setAttribute('aria-pressed', String(currentLang === 'en'));
  btn.setAttribute(
    'aria-label',
    currentLang === 'en' ? 'Switch interface language' : 'Chuyển ngôn ngữ giao diện'
  );
  btn.title = currentLang === 'en'
    ? 'Switch back to Vietnamese (Tiếng Việt)'
    : 'Switch interface to English';
}

const PLACEHOLDER_ONLY_IDS = [
  'chapterTitleInput',
  'chapterContentInput',
  'commentAuthorInput',
  'storyTitleInput',
  'storyAuthorInput',
  'storySynopsisInput',
  'storyTagsInput',
  'storyReferencesInput',
  'coverSpineTextInput',
  'coverBackBlurbInput',
  'coverBackFooterInput',
  'noteNameInput',
  'noteDetailInput',
  'translateSourcePreview',
  'translateOutputPreview',
  'streetChatInput',
  'avatarNameInput',
];

function applyInputPlaceholders(lang) {
  for (const id of PLACEHOLDER_ONLY_IDS) {
    const el = document.getElementById(id);
    if (el) applyAttr(el, 'placeholder', 'viPlaceholder', lang);
  }
}

export function getUiLanguage() {
  return currentLang;
}

function syncObserverForLang() {
  if (!observer) return;
  if (currentLang === 'en' && enPackReady) {
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  } else {
    observer.disconnect();
  }
}

export function applyLanguage(lang, triggerRender = false) {
  currentLang = lang === 'en' ? 'en' : 'vi';
  try {
    localStorage.setItem(LANG_KEY, currentLang);
  } catch {
    // Ignore storage errors
  }

  if (currentLang === 'en' && !enPackReady) {
    ensureEnPack().then((ok) => {
      if (ok && currentLang === 'en') {
        applyLanguage('en', triggerRender);
      }
    });
    return;
  }

  if (triggerRender && typeof onChangeCallback === 'function') {
    onChangeCallback(currentLang);
  }

  isApplying = true;
  try {
    document.documentElement.lang = currentLang;
    document.title = currentLang === 'en'
      ? 'Notestory — Every voice has a story'
      : 'Notestory — Mỗi người một câu chuyện';
    applySubtree(document.body, currentLang);
    applyInputPlaceholders(currentLang);
    updateLangButton();
  } finally {
    isApplying = false;
  }
  syncObserverForLang();
}

export function initI18n(onChange = null) {
  onChangeCallback = typeof onChange === 'function' ? onChange : null;

  const btn = document.getElementById('btnLangToggle');
  if (btn) {
    btn.addEventListener('click', () => {
      applyLanguage(currentLang === 'en' ? 'vi' : 'en', true);
    });
  }

  if (observer) observer.disconnect();
  observer = new MutationObserver((mutations) => {
    if (isApplying || currentLang !== 'en' || !enPackReady) return;
    isApplying = true;
    try {
      for (const m of mutations) {
        if (m.type === 'characterData' && m.target) {
          const val = m.target.nodeValue;
          // Fast-path skip empty, pure ASCII/numbers/clock ticks to avoid DOM closest() & regex scans
          if (!val || /^[\x00-\x7F\s\d:.,!?·—–\-/()%+]*$/.test(val)) continue;
          if (!shouldSkip(m.target) && val.trim()) {
            const next = translateViToEn(val);
            if (next !== null && next !== val) {
              m.target.__viOrig = val;
              m.target.nodeValue = next;
            }
          }
        } else if (m.type === 'childList') {
          for (const added of m.addedNodes) {
            if (added.nodeType === Node.TEXT_NODE) {
              const val = added.nodeValue;
              if (!val || /^[\x00-\x7F\s\d:.,!?·—–\-/()%+]*$/.test(val)) continue;
              if (!shouldSkip(added) && val.trim()) {
                const next = translateViToEn(val);
                if (next !== null && next !== val) {
                  added.__viOrig = val;
                  added.nodeValue = next;
                }
              }
            } else if (added.nodeType === Node.ELEMENT_NODE) {
              applySubtree(added, 'en');
            }
          }
        }
      }
    } finally {
      isApplying = false;
    }
  });

  applyLanguage(currentLang, currentLang === 'en');
}
