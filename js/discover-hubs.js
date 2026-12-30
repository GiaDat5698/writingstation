import { DISCOVER_CATALOG, RELIGION_CATALOG, SCIENCE_CATALOG } from './catalog.js';
import { ANONYMOUS_LABEL, CONTENT_TYPE_LABELS, COVER_POSITIONS, COVER_TITLE_FONTS, DEFAULT_GENRES, RELIGIONS, SCIENCE_FIELDS, isReligionType, isScienceType, mapLegacyHumanitiesGroup, mapLegacyScienceField } from './constants.js';
import { createEmblemElement } from './cover-emblems.js';
import { renderAll, setMode } from './layout.js';
import { getActiveStory, persistNow, scheduleSave, showToast, store, storyTotalWords } from './state.js';
import { openStoryDialog, selectStory } from './story-dialogs.js';
import { $, $$, countWords, displayAuthor, el, formatNumber, uid } from './utils.js';

// ---------- Recommendations & Discover (Judgment-Free) ----------

export function totalEmpathy(comments) {
  if (!Array.isArray(comments) || !comments.length) return 0;
  return comments.reduce((sum, c) => sum + (Number(c.likes) || 0), 0);
}

export function inferTasteWeights() {
  const weights = new Map();
  const explicit = Array.isArray(store.state.ui.preferredGenres) ? store.state.ui.preferredGenres : [];
  explicit.forEach((g) => weights.set(g, (weights.get(g) || 0) + 10));

  store.state.stories.forEach((s) => {
    const g = (s.genre || 'Khác').trim();
    weights.set(g, (weights.get(g) || 0) + 2);
    if (s.published) weights.set(g, (weights.get(g) || 0) + 1);
    if (s.id === store.state.activeStoryId) weights.set(g, (weights.get(g) || 0) + 1);
  });
  return weights;
}

export function buildRecommendationPool(weights) {
  const now = Date.now();
  const importedCatalogIds = new Set(
    store.state.stories.map((s) => s.sourceCatalogId).filter(Boolean)
  );
  const activeStory = getActiveStory();
  const activeTags = new Set(
    activeStory && Array.isArray(activeStory.tags) ? activeStory.tags.map((t) => t.toLowerCase()) : []
  );

  const mineItems = store.state.stories.map((s) => {
    const likes = Math.max(0, Math.floor(Number(s.likes) || 0));
    const empathy = totalEmpathy(s.comments) + likes;
    const ageDays = Math.max(0, (now - new Date(s.updatedAt || s.createdAt || now).getTime()) / 86400000);
    const tagOverlap = (s.tags || []).filter((t) => activeTags.has(t.toLowerCase())).length;
    const genreWeight = weights.get(s.genre) || 0;
    const score = genreWeight * 10 + tagOverlap * 6 + (s.published ? 6 : 0) + (ageDays <= 3 ? 8 : 0);

    let reason = s.published ? 'Đã đăng chia sẻ' : 'Bản nháp riêng tư';
    if ((store.state.ui.preferredGenres || []).includes(s.genre)) {
      reason = `Gần gu: ${s.genre}`;
    } else if (tagOverlap > 0 && s.id !== store.state.activeStoryId) {
      reason = 'Cùng chủ đề';
    } else if (ageDays <= 2 && s.published) {
      reason = 'Mới chia sẻ';
    }

    return {
      source: 'mine',
      published: Boolean(s.published),
      id: s.id,
      title: s.title,
      author: displayAuthor(s),
      anonymous: Boolean(s.anonymous),
      genre: s.genre || 'Khác',
      tags: s.tags || [],
      color: s.color || '#2f5d62',
      cover: s.cover || null,
      synopsis: s.synopsis || '',
      chaptersCount: s.chapters.length,
      wordsCount: storyTotalWords(s),
      likes,
      likedByMe: Boolean(s.likedByMe),
      empathy,
      updatedTs: new Date(s.updatedAt || s.createdAt || now).getTime(),
      isNew: ageDays <= 3,
      score,
      reason,
      alreadyImported: false,
    };
  });

  const catalogItems = DISCOVER_CATALOG
    .filter((item) => !importedCatalogIds.has(item.catalogId))
    .map((item) => {
      const tagOverlap = item.tags.filter((t) => activeTags.has(t.toLowerCase())).length;
      const genreWeight = weights.get(item.genre) || 0;
      const score = genreWeight * 10 + tagOverlap * 6 + (item.ageDays <= 2 ? 9 : 0);
      const liked = isCatalogLiked(item.catalogId);

      let reason = item.ageDays <= 1 ? 'Câu chuyện mới' : 'Gợi ý đọc thử';
      if ((store.state.ui.preferredGenres || []).includes(item.genre)) {
        reason = `Gần gu: ${item.genre}`;
      } else if (activeStory && activeStory.genre === item.genre) {
        reason = 'Cùng thể loại đang đọc';
      } else if (tagOverlap > 0) {
        reason = 'Cùng chủ đề';
      }

      return {
        source: 'catalog',
        published: true,
        id: item.catalogId,
        catalogItem: item,
        title: item.title,
        author: item.author,
        anonymous: false,
        genre: item.genre,
        tags: item.tags,
        color: item.color,
        synopsis: item.synopsis,
        chaptersCount: 1,
        wordsCount: countWords(item.opening),
        likes: liked ? 1 : 0,
        likedByMe: liked,
        empathy: Math.max(1, Math.round((item.rating || 4.5) * 2 - 4)) + (liked ? 1 : 0),
        updatedTs: now - item.ageDays * 86400000,
        isNew: item.ageDays <= 2,
        score,
        reason,
        alreadyImported: false,
      };
    });

  return [...mineItems, ...catalogItems];
}

export function importCatalogStory(catalogItem, openMode = 'read') {
  const existing = store.state.stories.find((s) => s.sourceCatalogId === catalogItem.catalogId);
  if (existing) {
    store.state.activeStoryId = existing.id;
    store.state.activeChapterId = existing.chapters[0] ? existing.chapters[0].id : null;
    renderAll();
    setMode(openMode);
    showToast(`Đã mở "${existing.title}" trong tủ truyện.`);
    return;
  }

  const now = new Date().toISOString();
  const chId = uid('ch');
  const wasLiked = isCatalogLiked(catalogItem.catalogId);
  if (wasLiked) {
    store.state.ui.likedCatalogIds = store.state.ui.likedCatalogIds.filter((id) => id !== catalogItem.catalogId);
  }
  const newStory = {
    id: uid('story'),
    sourceCatalogId: catalogItem.catalogId,
    contentType: catalogItem.contentType || 'story',
    scienceField: catalogItem.scienceField || '',
    religion: catalogItem.religion || '',
    references: catalogItem.references || '',
    title: catalogItem.title,
    author: catalogItem.author,
    genre: catalogItem.genre,
    tags: [...catalogItem.tags],
    color: catalogItem.color,
    dailyGoal: 800,
    synopsis: catalogItem.synopsis,
    published: false,
    anonymous: false,
    allowComments: true,
    likes: wasLiked ? 1 : 0,
    likedByMe: wasLiked,
    createdAt: now,
    updatedAt: now,
    chapters: [
      {
        id: chId,
        title: catalogItem.chapterTitle,
        status: 'draft',
        content: catalogItem.opening,
        updatedAt: now,
      },
    ],
    characters: [],
    world: [],
    outline: [],
    comments: [],
  };
  store.state.stories.push(newStory);
  store.state.activeStoryId = newStory.id;
  store.state.activeChapterId = chId;
  store.state.ui.sidebarTab = 'chapters';
  persistNow(true);
  renderAll();
  setMode(openMode);
  showToast(`Đã thêm "${newStory.title}" vào tủ truyện!`);
}

export { GENRE_EMBLEMS, createBookCover } from './book-cover-card.js';
import { createBookCover } from './book-cover-card.js';

// ---------- Book Heart / Like helpers ----------

export function isCatalogLiked(catalogId) {
  return Array.isArray(store.state.ui.likedCatalogIds) && store.state.ui.likedCatalogIds.includes(catalogId);
}

export function itemLikeKey(item) {
  return `${item.source === 'mine' ? 'mine' : 'catalog'}:${item.id}`;
}

export function getItemLikeState(item) {
  if (item.source === 'mine') {
    const s = store.state.stories.find((st) => st.id === item.id);
    if (!s) return { liked: Boolean(item.likedByMe), count: Math.max(0, Math.floor(Number(item.likes) || 0)) };
    return { liked: Boolean(s.likedByMe), count: Math.max(0, Math.floor(Number(s.likes) || 0)) };
  }
  const liked = isCatalogLiked(item.id);
  return { liked, count: liked ? 1 : 0 };
}

export function createHeartSvg(filled) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '14');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('fill', filled ? 'currentColor' : 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute(
    'd',
    'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z'
  );
  svg.appendChild(path);
  return svg;
}

export function applyHeartButtonState(btn, liked, count, variant, titleText) {
  const isHero = variant === 'hero';
  btn.classList.toggle('is-liked', liked);
  btn.setAttribute('aria-pressed', String(liked));
  btn.setAttribute(
    'aria-label',
    `${liked ? 'Bỏ thích' : 'Thả tim'} "${titleText}"${count > 0 ? ` (${count} lượt thích)` : ''}`
  );
  btn.title = liked ? 'Đã thả tim — bấm để bỏ' : 'Thả tim cho tác phẩm này';

  const nodes = [createHeartSvg(liked)];
  if (isHero) {
    nodes.push(el('span', { text: `${liked ? 'Đã thả tim' : 'Thả tim'}${count > 0 ? ` (${count})` : ''}` }));
  } else if (count > 0) {
    nodes.push(el('span', { text: String(count) }));
  }
  btn.replaceChildren(...nodes);
}

export function triggerHeartPop(btn) {
  btn.classList.remove('is-pop');
  // Restart animation cleanly
  void btn.offsetWidth;
  btn.classList.add('is-pop');
}

export function syncLikeButtonsForKey(key, liked, count, titleText) {
  $$('.book-like-btn').forEach((btn) => {
    if (btn.dataset.likeKey !== key) return;
    const variant = btn.classList.contains('is-hero') ? 'hero' : 'card';
    applyHeartButtonState(btn, liked, count, variant, titleText);
    if (liked) triggerHeartPop(btn);
  });
}

export function renderReaderLikeButton() {
  const btn = $('#btnReaderLike');
  if (!btn) return;
  const story = getActiveStory();
  if (!story) return;
  const liked = Boolean(story.likedByMe);
  const count = Math.max(0, Math.floor(Number(story.likes) || 0));
  btn.classList.toggle('is-liked', liked);
  btn.setAttribute('aria-pressed', String(liked));
  btn.setAttribute(
    'aria-label',
    `${liked ? 'Bỏ thích' : 'Thả tim'} "${story.title}"${count > 0 ? ` (${count} lượt thích)` : ''}`
  );
  btn.title = liked ? 'Đã thả tim — bấm để bỏ' : 'Thả tim / Yêu thích cuốn sách này';
  const svg = btn.querySelector('svg');
  if (svg) svg.setAttribute('fill', liked ? 'currentColor' : 'none');
  const lbl = $('#readerLikeLabel');
  if (lbl) lbl.textContent = `${liked ? 'Đã thích' : 'Thả tim'}${count > 0 ? ` (${count})` : ''}`;
}

export function toggleItemLike(item) {
  const key = itemLikeKey(item);
  let liked = false;
  let count = 0;

  if (item.source === 'mine') {
    const s = store.state.stories.find((st) => st.id === item.id);
    if (!s) return;
    s.likedByMe = !s.likedByMe;
    s.likes = Math.max(0, Math.floor(Number(s.likes) || 0) + (s.likedByMe ? 1 : -1));
    liked = s.likedByMe;
    count = s.likes;
  } else {
    if (!Array.isArray(store.state.ui.likedCatalogIds)) store.state.ui.likedCatalogIds = [];
    if (store.state.ui.likedCatalogIds.includes(item.id)) {
      store.state.ui.likedCatalogIds = store.state.ui.likedCatalogIds.filter((id) => id !== item.id);
      liked = false;
      count = 0;
    } else {
      store.state.ui.likedCatalogIds.push(item.id);
      liked = true;
      count = 1;
    }
  }

  persistNow(true);
  syncLikeButtonsForKey(key, liked, count, item.title);
  renderReaderLikeButton();
  if (liked) {
    const rBtn = $('#btnReaderLike');
    const active = getActiveStory();
    if (rBtn && item.source === 'mine' && active && active.id === item.id) triggerHeartPop(rBtn);
  }
  showToast(liked ? `Đã thả tim cho "${item.title}" ♥` : `Đã bỏ tim "${item.title}".`);
}

export function createBookLikeButton(item, variant = 'card') {
  const key = itemLikeKey(item);
  const { liked, count } = getItemLikeState(item);
  const btn = el('button', {
    type: 'button',
    className: `book-like-btn${variant === 'hero' ? ' is-hero' : ''}`,
    'data-like-key': key,
    onClick: (e) => {
      e.stopPropagation();
      toggleItemLike(item);
    },
  });
  applyHeartButtonState(btn, liked, count, variant, item.title);
  return btn;
}

export function createRecCard(item) {
  const metaParts = [item.author, item.genre];
  if (item.source === 'mine') {
    metaParts.push(`${item.chaptersCount} chương`);
    metaParts.push(`${formatNumber(item.wordsCount)} từ`);
  } else {
    metaParts.push('Mở đầu sẵn');
  }

  const originLabel =
    item.source === 'mine'
      ? item.published
        ? 'Đã đăng'
        : 'Riêng tư'
      : item.isNew
      ? 'Mới sẻ chia'
      : 'Gợi ý đọc';

  const openItem = (mode = 'read') => {
    if (item.source === 'mine') {
      selectStory(item.id);
      setMode(mode);
    } else {
      importCatalogStory(item.catalogItem, mode);
    }
  };

  const card = el(
    'article',
    { className: 'rec-card', style: `--rec-color:${item.color}` },
    [
      el('div', { className: 'rec-card-cover-wrap' }, [
        el(
          'button',
          {
            type: 'button',
            className: 'cover-action-btn',
            'aria-label': `Mở đọc "${item.title}"`,
            title: `Mở đọc "${item.title}"`,
            onClick: () => openItem('read'),
          },
          [createBookCover(item, 'book-cover-card')]
        ),
      ]),
      el('div', { className: 'rec-card-content' }, [
        el('div', { className: 'rec-card-badges' }, [
          el('span', {
            className: `rec-origin-badge${item.source === 'catalog' ? ' is-catalog' : ''}`,
            text: originLabel,
          }),
          el('span', { className: 'rec-reason-badge', text: item.reason }),
        ]),
        el('h3', { className: 'rec-title' }, [
          el('button', {
            type: 'button',
            className: 'rec-title-btn',
            text: item.title,
            onClick: () => openItem('read'),
          }),
        ]),
        el('div', { className: 'rec-meta' }, [
          el('span', { text: metaParts.join(' · ') }),
        ]),
        item.synopsis ? el('p', { className: 'rec-synopsis', text: item.synopsis }) : null,
        item.tags.length
          ? el(
              'div',
              { className: 'story-tags-row' },
              item.tags.slice(0, 2).map((t) => el('span', { className: 'story-tag-pill', text: `#${t}` }))
            )
          : null,
        el('div', { className: 'rec-footer' }, [
          item.source === 'mine'
            ? el('button', {
                type: 'button',
                className: 'btn btn-primary btn-sm',
                text: 'Lắng nghe',
                onClick: () => {
                  selectStory(item.id);
                  setMode('read');
                },
              })
            : el('button', {
                type: 'button',
                className: `btn ${item.alreadyImported ? 'btn-secondary' : 'btn-primary'} btn-sm`,
                text: item.alreadyImported ? 'Mở đọc' : 'Đọc thử',
                onClick: () => importCatalogStory(item.catalogItem, 'read'),
              }),
          item.source === 'mine'
            ? el('button', {
                type: 'button',
                className: 'btn btn-secondary btn-sm',
                text: 'Viết tiếp',
                onClick: () => {
                  selectStory(item.id);
                  setMode('write');
                },
              })
            : el('button', {
                type: 'button',
                className: 'btn btn-secondary btn-sm',
                text: item.alreadyImported ? 'Viết tiếp' : 'Sáng tác tiếp',
                onClick: () => importCatalogStory(item.catalogItem, 'write'),
              }),
          createBookLikeButton(item, 'card'),
        ]),
      ]),
    ]
  );
  return card;
}

export function renderDiscoverHero(featured) {
  const hero = $('#discoverHero');
  if (!featured || !hero) return;
  hero.style.setProperty('--hero-accent', featured.color || '#2f5d62');
  $('#heroTitle').textContent = featured.title;

  const metaNodes = [
    el('span', { className: 'rec-origin-badge' + (featured.source === 'catalog' ? ' is-catalog' : ''), text: featured.source === 'mine' ? (featured.published ? 'Đã đăng chia sẻ' : 'Câu chuyện của bạn') : 'Gợi ý đọc thử' }),
    el('span', { className: 'rec-reason-badge', text: featured.reason }),
    el('span', { text: `${featured.author} · ${featured.genre}` }),
  ].filter(Boolean);
  $('#heroMeta').replaceChildren(...metaNodes);
  $('#heroSynopsis').textContent = featured.synopsis || 'Mọi câu chuyện đều xứng đáng được kể và lắng nghe mà không bị phán xét.';

  const actionNodes = [
    featured.source === 'mine'
      ? el('button', {
          type: 'button',
          className: 'btn btn-primary',
          text: 'Đọc câu chuyện',
          onClick: () => {
            selectStory(featured.id);
            setMode('read');
          },
        })
      : el('button', {
          type: 'button',
          className: 'btn btn-primary',
          text: featured.alreadyImported ? 'Mở đọc trong tủ' : 'Đọc & Thêm vào tủ',
          onClick: () => importCatalogStory(featured.catalogItem, 'read'),
        }),
    el('button', {
      type: 'button',
      className: 'btn btn-secondary',
      text: '+ Kể câu chuyện của bạn',
      onClick: () => openStoryDialog(null),
    }),
    createBookLikeButton(featured, 'hero'),
  ];
  $('#heroActions').replaceChildren(...actionNodes);
  const openHero = () => {
    if (featured.source === 'mine') {
      selectStory(featured.id);
      setMode('read');
    } else {
      importCatalogStory(featured.catalogItem, 'read');
    }
  };
  const heroCoverBtn = el(
    'button',
    {
      type: 'button',
      className: 'cover-action-btn',
      'aria-label': `Đọc câu chuyện "${featured.title}"`,
      title: `Bấm để đọc "${featured.title}"`,
      onClick: openHero,
    },
    [createBookCover(featured, 'book-cover-hero')]
  );
  // Subtle cursor-follow 3D tilt when moving mouse directly over the hero book cover
  heroCoverBtn.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const rect = heroCoverBtn.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const py = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    heroCoverBtn.classList.add('is-tilting');
    heroCoverBtn.style.setProperty('--tilt-ry', `${(px * 18).toFixed(1)}deg`);
    heroCoverBtn.style.setProperty('--tilt-rx', `${(-py * 14).toFixed(1)}deg`);
  });
  heroCoverBtn.addEventListener('pointerleave', () => {
    heroCoverBtn.classList.remove('is-tilting');
    heroCoverBtn.style.removeProperty('--tilt-ry');
    heroCoverBtn.style.removeProperty('--tilt-rx');
  });
  $('#discoverHeroArt').replaceChildren(heroCoverBtn);
}

export function renderDiscover() {
  const prefs = Array.isArray(store.state.ui.preferredGenres) ? store.state.ui.preferredGenres : [];
  const weights = inferTasteWeights();
  const pool = buildRecommendationPool(weights);

  // 1. Taste selector chips
  const tasteChips = DEFAULT_GENRES.map((genre) => {
    const active = prefs.includes(genre);
    return el('button', {
      type: 'button',
      className: 'genre-chip',
      'aria-pressed': String(active),
      text: genre,
      onClick: () => {
        const cur = Array.isArray(store.state.ui.preferredGenres) ? [...store.state.ui.preferredGenres] : [];
        const idx = cur.indexOf(genre);
        if (idx >= 0) cur.splice(idx, 1);
        else cur.push(genre);
        store.state.ui.preferredGenres = cur;
        scheduleSave();
        renderDiscover();
      },
    });
  });
  $('#tasteGenreChips').replaceChildren(...tasteChips);
  $('#tasteHint').textContent = prefs.length
    ? `Đang ưu tiên ${prefs.length} thể loại: ${prefs.join(', ')}. Gợi ý cũng tính thêm từ truyện bạn đang đọc và đánh giá cao.`
    : 'Bạn chưa chọn thể loại ưu tiên — hệ thống đang tạm gợi ý theo truyện trong tủ của bạn và các tác phẩm mới nhất.';

  // 2. Shelf: Recommended for you (symmetric 2x2 grid, no orphan card)
  const forYou = [...pool].sort((a, b) => b.score - a.score);
  renderDiscoverHero(forYou[0] || pool[0]);
  $('#recForYouGrid').replaceChildren(...forYou.slice(0, 4).map((item) => createRecCard(item)));

  // 3. Shelf: Newest stories (symmetric 2x2 grid, no orphan card)
  const newest = [...pool].sort((a, b) => b.updatedTs - a.updatedTs).slice(0, 4);
  $('#recNewGrid').replaceChildren(...newest.map((item) => createRecCard(item)));

  // 4. Shelf: Browse by genre
  const sourceFilter = $('#discoverSourceSelect').value || 'all';
  const sortBy = $('#discoverSortSelect').value || 'match';

  const sourcePool = pool.filter((item) => {
    if (sourceFilter === 'published' && !(item.source === 'mine' && item.published)) return false;
    if (sourceFilter === 'mine' && item.source !== 'mine') return false;
    if (sourceFilter === 'catalog' && item.source !== 'catalog') return false;
    return true;
  });

  const counts = new Map();
  sourcePool.forEach((item) => counts.set(item.genre, (counts.get(item.genre) || 0) + 1));
  if (store.discoverGenreFilter !== 'ALL' && !counts.has(store.discoverGenreFilter)) {
    store.discoverGenreFilter = 'ALL';
  }

  const filterChips = [
    el(
      'button',
      {
        type: 'button',
        className: 'genre-chip',
        'aria-pressed': String(store.discoverGenreFilter === 'ALL'),
        onClick: () => {
          store.discoverGenreFilter = 'ALL';
          renderDiscover();
        },
      },
      [
        el('span', { text: 'Tất cả' }),
        el('span', { className: 'genre-chip-count', text: `(${sourcePool.length})` }),
      ]
    ),
  ];

  Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'vi'))
    .forEach(([genre, count]) => {
      filterChips.push(
        el(
          'button',
          {
            type: 'button',
            className: 'genre-chip',
            'aria-pressed': String(store.discoverGenreFilter === genre),
            onClick: () => {
              store.discoverGenreFilter = genre;
              renderDiscover();
            },
          },
          [
            el('span', { text: genre }),
            el('span', { className: 'genre-chip-count', text: `(${count})` }),
          ]
        )
      );
    });
  $('#discoverGenreChips').replaceChildren(...filterChips);

  let browsed = sourcePool.filter(
    (item) => store.discoverGenreFilter === 'ALL' || item.genre === store.discoverGenreFilter
  );

  browsed.sort((a, b) => {
    if (sortBy === 'newest') return b.updatedTs - a.updatedTs;
    if (sortBy === 'empathy') return b.empathy - a.empathy || b.score - a.score;
    return b.score - a.score;
  });

  if (!browsed.length) {
    $('#recBrowseGrid').replaceChildren(
      el('div', { className: 'rec-empty', text: 'Chưa có câu chuyện nào khớp bộ lọc đã chọn. Bạn có thể tự do đăng câu chuyện đầu tiên!' })
    );
  } else {
    $('#recBrowseGrid').replaceChildren(...browsed.map((item) => createRecCard(item)));
  }
}

export function renderReaderRelated() {
  const story = getActiveStory();
  const container = $('#readerRelatedGrid');
  if (!story || !container) return;

  const weights = inferTasteWeights();
  // Strongly boost the current story's genre for related suggestions
  weights.set(story.genre, (weights.get(story.genre) || 0) + 18);

  const related = buildRecommendationPool(weights)
    .filter((item) => !(item.source === 'mine' && item.id === story.id))
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  container.replaceChildren(...related.map((item) => createRecCard(item, 0)));
}

// ---------- Science Hub (Books, Articles & Analyses by Field) ----------

export function buildSciencePool() {
  const importedIds = new Set(store.state.stories.map((s) => s.sourceCatalogId).filter(Boolean));
  const mineSci = store.state.stories
    .filter((s) => isScienceType(s.contentType))
    .map((s) => ({
      source: 'mine',
      id: s.id,
      contentType: s.contentType,
      scienceField: s.scienceField || 'Liên ngành / Khác',
      title: s.title,
      author: displayAuthor(s),
      genre: CONTENT_TYPE_LABELS[s.contentType],
      tags: s.tags || [],
      color: s.color || '#2b547e',
      synopsis: s.synopsis || '',
      references: s.references || '',
      published: Boolean(s.published),
      chaptersCount: s.chapters.length,
      wordsCount: storyTotalWords(s),
      updatedTs: new Date(s.updatedAt || s.createdAt || Date.now()).getTime(),
    }));

  const catalogSci = SCIENCE_CATALOG
    .filter((item) => !importedIds.has(item.catalogId))
    .map((item) => {
      const mappedField = mapLegacyScienceField(item.scienceField);
      return {
        source: 'catalog',
        id: item.catalogId,
        catalogItem: { ...item, scienceField: mappedField },
        contentType: item.contentType,
        scienceField: mappedField,
        title: item.title,
        author: item.author,
        genre: CONTENT_TYPE_LABELS[item.contentType],
        tags: item.tags || [],
        color: item.color,
        synopsis: item.synopsis,
        references: item.references || '',
        published: true,
        chaptersCount: 1,
        wordsCount: countWords(item.opening),
        updatedTs: Date.now() - item.ageDays * 86400000,
      };
    });

  return [...mineSci, ...catalogSci];
}

export function createScienceCard(item) {
  const metaParts = [item.author];
  if (item.source === 'mine') {
    metaParts.push(`${item.chaptersCount} phần`);
    metaParts.push(`${formatNumber(item.wordsCount)} từ`);
  } else {
    metaParts.push('Tài liệu gợi ý');
  }

  const openSci = (mode = 'read') => {
    if (item.source === 'mine') {
      selectStory(item.id);
      setMode(mode);
    } else {
      importCatalogStory(item.catalogItem, mode);
    }
  };

  return el('article', { className: 'rec-card', style: `--rec-color:${item.color}` }, [
    el('div', { className: 'rec-card-cover-wrap' }, [
      el(
        'button',
        {
          type: 'button',
          className: 'cover-action-btn',
          'aria-label': `Mở đọc "${item.title}"`,
          title: `Mở đọc "${item.title}"`,
          onClick: () => openSci('read'),
        },
        [createBookCover({ ...item, genre: item.scienceField }, 'book-cover-card')]
      ),
    ]),
    el('div', { className: 'rec-card-content' }, [
      el('div', { className: 'rec-card-badges' }, [
        el('span', {
          className: `rec-origin-badge${item.source === 'catalog' ? ' is-catalog' : ''}`,
          text: CONTENT_TYPE_LABELS[item.contentType] || 'Khoa học',
        }),
        el('span', { className: 'sci-field-pill', text: item.scienceField }),
      ]),
      el('h3', { className: 'rec-title' }, [
        el('button', {
          type: 'button',
          className: 'rec-title-btn',
          text: item.title,
          onClick: () => openSci('read'),
        }),
      ]),
      el('div', { className: 'rec-meta' }, [el('span', { text: metaParts.join(' · ') })]),
      item.synopsis ? el('p', { className: 'rec-synopsis', text: item.synopsis }) : null,
      item.tags.length
        ? el(
            'div',
            { className: 'story-tags-row' },
            item.tags.slice(0, 3).map((t) => el('span', { className: 'story-tag-pill', text: `#${t}` }))
          )
        : null,
      el('div', { className: 'rec-footer' }, [
        item.source === 'mine'
          ? el('button', {
              type: 'button',
              className: 'btn btn-primary btn-sm',
              text: 'Đọc ngay',
              onClick: () => {
                selectStory(item.id);
                setMode('read');
              },
            })
          : el('button', {
              type: 'button',
              className: 'btn btn-primary btn-sm',
              text: 'Đọc & Lưu vào tủ',
              onClick: () => importCatalogStory(item.catalogItem, 'read'),
            }),
        item.source === 'mine'
          ? el('button', {
              type: 'button',
              className: 'btn btn-secondary btn-sm',
              text: 'Chỉnh sửa',
              onClick: () => {
                selectStory(item.id);
                setMode('write');
              },
            })
          : el('button', {
              type: 'button',
              className: 'btn btn-secondary btn-sm',
              text: 'Mở để viết tiếp',
              onClick: () => importCatalogStory(item.catalogItem, 'write'),
            }),
        createBookLikeButton(item, 'card'),
      ]),
    ]),
  ]);
}

export function renderScienceHub() {
  const pool = buildSciencePool();
  const books = pool.filter((x) => x.contentType === 'science_book').length;
  const articles = pool.filter((x) => x.contentType === 'science_article').length;
  const analyses = pool.filter((x) => x.contentType === 'science_analysis').length;
  const activeFields = new Set(pool.map((x) => x.scienceField)).size;

  $('#scienceHeroStats').replaceChildren(
    el('div', { className: 'sci-stat-card' }, [
      el('span', { className: 'sci-stat-num', text: String(books) }),
      el('span', { className: 'sci-stat-label', text: 'Sách KH–KT' }),
    ]),
    el('div', { className: 'sci-stat-card' }, [
      el('span', { className: 'sci-stat-num', text: String(articles) }),
      el('span', { className: 'sci-stat-label', text: 'Bài báo' }),
    ]),
    el('div', { className: 'sci-stat-card' }, [
      el('span', { className: 'sci-stat-num', text: String(analyses) }),
      el('span', { className: 'sci-stat-label', text: 'Phân tích' }),
    ]),
    el('div', { className: 'sci-stat-card' }, [
      el('span', { className: 'sci-stat-num', text: String(activeFields) }),
      el('span', { className: 'sci-stat-label', text: 'Nhóm lĩnh vực' }),
    ])
  );

  const typeFilter = $('#scienceTypeSelect').value || 'all';
  const sourceFilter = $('#scienceSourceSelect').value || 'all';
  const q = ($('#scienceSearchInput').value || '').trim().toLowerCase();

  const preFieldPool = pool.filter((item) => {
    if (typeFilter !== 'all' && item.contentType !== typeFilter) return false;
    if (sourceFilter !== 'all' && item.source !== sourceFilter) return false;
    if (q) {
      const hay = [item.title, item.author, item.scienceField, item.synopsis, item.references, ...(item.tags || [])]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const fieldCounts = new Map();
  preFieldPool.forEach((x) => fieldCounts.set(x.scienceField, (fieldCounts.get(x.scienceField) || 0) + 1));

  const chipNodes = [
    el(
      'button',
      {
        type: 'button',
        className: 'genre-chip',
        'aria-pressed': String(store.scienceFieldFilter === 'ALL'),
        onClick: () => {
          store.scienceFieldFilter = 'ALL';
          renderScienceHub();
        },
      },
      [
        el('span', { text: 'Tất cả lĩnh vực' }),
        el('span', { className: 'genre-chip-count', text: `(${preFieldPool.length})` }),
      ]
    ),
  ];

  SCIENCE_FIELDS.forEach((field) => {
    const count = fieldCounts.get(field) || 0;
    chipNodes.push(
      el(
        'button',
        {
          type: 'button',
          className: 'genre-chip',
          'aria-pressed': String(store.scienceFieldFilter === field),
          onClick: () => {
            store.scienceFieldFilter = field;
            renderScienceHub();
          },
        },
        [
          el('span', { text: field }),
          el('span', { className: 'genre-chip-count', text: `(${count})` }),
        ]
      )
    );
  });
  $('#scienceFieldChips').replaceChildren(...chipNodes);

  const filtered = preFieldPool
    .filter((item) => store.scienceFieldFilter === 'ALL' || item.scienceField === store.scienceFieldFilter)
    .sort((a, b) => b.updatedTs - a.updatedTs);

  $('#scienceResultSummary').textContent = `${filtered.length} tài liệu${
    store.scienceFieldFilter !== 'ALL' ? ` thuộc nhóm "${store.scienceFieldFilter}"` : ' trên tất cả lĩnh vực khoa học – kỹ thuật'
  }.`;

  if (!filtered.length) {
    $('#scienceGrid').replaceChildren(
      el('div', {
        className: 'rec-empty',
        text: 'Chưa có bài báo, sách hay phân tích nào trong lĩnh vực này. Hãy là người đầu tiên chia sẻ tri thức!',
      })
    );
  } else {
    $('#scienceGrid').replaceChildren(...filtered.map(createScienceCard));
  }
}

// ---------- Religion Books Hub ----------

export function buildReligionPool() {
  const importedIds = new Set(store.state.stories.map((s) => s.sourceCatalogId).filter(Boolean));
  const mineRel = store.state.stories
    .filter((s) => isReligionType(s.contentType))
    .map((s) => ({
      source: 'mine',
      id: s.id,
      contentType: 'religion_book',
      religion: s.religion || RELIGIONS[0],
      title: s.title,
      author: displayAuthor(s),
      genre: 'Xã hội – Nhân văn',
      tags: s.tags || [],
      color: s.color || '#8a6227',
      synopsis: s.synopsis || '',
      references: s.references || '',
      chaptersCount: s.chapters.length,
      wordsCount: storyTotalWords(s),
      updatedTs: new Date(s.updatedAt || s.createdAt || Date.now()).getTime(),
    }));

  const catalogRel = RELIGION_CATALOG
    .filter((item) => !importedIds.has(item.catalogId))
    .map((item) => {
      const mappedGroup = mapLegacyHumanitiesGroup(item.religion);
      const tags = Array.isArray(item.tags) ? [...item.tags] : [];
      if (item.religion && !tags.includes(item.religion)) tags.unshift(item.religion);
      return {
        source: 'catalog',
        id: item.catalogId,
        catalogItem: { ...item, religion: mappedGroup, tags },
        contentType: 'religion_book',
        religion: mappedGroup,
        title: item.title,
        author: item.author,
        genre: 'Sách Xã hội – Nhân văn',
        tags,
        color: item.color,
        synopsis: item.synopsis,
        references: item.references || '',
        chaptersCount: 1,
        wordsCount: countWords(item.opening),
        updatedTs: Date.now() - item.ageDays * 86400000,
      };
    });

  return [...mineRel, ...catalogRel];
}

export function createReligionCard(item) {
  const metaParts = [item.author];
  if (item.source === 'mine') {
    metaParts.push(`${item.chaptersCount} phần`);
    metaParts.push(`${formatNumber(item.wordsCount)} từ`);
  } else {
    metaParts.push('Tài liệu giới thiệu');
  }

  const openRel = (mode = 'read') => {
    if (item.source === 'mine') {
      selectStory(item.id);
      setMode(mode);
    } else {
      importCatalogStory(item.catalogItem, mode);
    }
  };

  return el('article', { className: 'rec-card', style: `--rec-color:${item.color}` }, [
    el('div', { className: 'rec-card-cover-wrap' }, [
      el(
        'button',
        {
          type: 'button',
          className: 'cover-action-btn',
          'aria-label': `Mở đọc "${item.title}"`,
          title: `Mở đọc "${item.title}"`,
          onClick: () => openRel('read'),
        },
        [createBookCover({ ...item, genre: item.religion }, 'book-cover-card')]
      ),
    ]),
    el('div', { className: 'rec-card-content' }, [
      el('div', { className: 'rec-card-badges' }, [
        el('span', {
          className: `rec-origin-badge${item.source === 'catalog' ? ' is-catalog' : ''}`,
          text: item.source === 'mine' ? 'Sách của bạn' : 'Giới thiệu',
        }),
        el('span', { className: 'sci-field-pill', text: item.religion }),
      ]),
      el('h3', { className: 'rec-title' }, [
        el('button', {
          type: 'button',
          className: 'rec-title-btn',
          text: item.title,
          onClick: () => openRel('read'),
        }),
      ]),
      el('div', { className: 'rec-meta' }, [el('span', { text: metaParts.join(' · ') })]),
      item.synopsis ? el('p', { className: 'rec-synopsis', text: item.synopsis }) : null,
      item.tags.length
        ? el(
            'div',
            { className: 'story-tags-row' },
            item.tags.slice(0, 3).map((t) => el('span', { className: 'story-tag-pill', text: `#${t}` }))
          )
        : null,
      el('div', { className: 'rec-footer' }, [
        item.source === 'mine'
          ? el('button', {
              type: 'button',
              className: 'btn btn-primary btn-sm',
              text: 'Đọc ngay',
              onClick: () => {
                selectStory(item.id);
                setMode('read');
              },
            })
          : el('button', {
              type: 'button',
              className: 'btn btn-primary btn-sm',
              text: 'Đọc & Lưu vào tủ',
              onClick: () => importCatalogStory(item.catalogItem, 'read'),
            }),
        item.source === 'mine'
          ? el('button', {
              type: 'button',
              className: 'btn btn-secondary btn-sm',
              text: 'Chỉnh sửa',
              onClick: () => {
                selectStory(item.id);
                setMode('write');
              },
            })
          : el('button', {
              type: 'button',
              className: 'btn btn-secondary btn-sm',
              text: 'Ghi chép tiếp',
              onClick: () => importCatalogStory(item.catalogItem, 'write'),
            }),
        createBookLikeButton(item, 'card'),
      ]),
    ]),
  ]);
}

export function renderReligionHub() {
  const pool = buildReligionPool();
  const mineCount = pool.filter((x) => x.source === 'mine').length;
  const activeReligions = new Set(pool.map((x) => x.religion)).size;

  $('#religionHeroStats').replaceChildren(
    el('div', { className: 'sci-stat-card' }, [
      el('span', { className: 'sci-stat-num', text: String(pool.length) }),
      el('span', { className: 'sci-stat-label', text: 'Sách & tài liệu' }),
    ]),
    el('div', { className: 'sci-stat-card' }, [
      el('span', { className: 'sci-stat-num', text: String(activeReligions) }),
      el('span', { className: 'sci-stat-label', text: 'Nhóm có sách' }),
    ]),
    el('div', { className: 'sci-stat-card' }, [
      el('span', { className: 'sci-stat-num', text: String(RELIGIONS.length) }),
      el('span', { className: 'sci-stat-label', text: 'Nhóm nhân văn' }),
    ]),
    el('div', { className: 'sci-stat-card' }, [
      el('span', { className: 'sci-stat-num', text: String(mineCount) }),
      el('span', { className: 'sci-stat-label', text: 'Sách của bạn' }),
    ])
  );

  const sourceFilter = $('#religionSourceSelect').value || 'all';
  const q = ($('#religionSearchInput').value || '').trim().toLowerCase();

  const preRelPool = pool.filter((item) => {
    if (sourceFilter !== 'all' && item.source !== sourceFilter) return false;
    if (q) {
      const hay = [item.title, item.author, item.religion, item.synopsis, item.references, ...(item.tags || [])]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const relCounts = new Map();
  preRelPool.forEach((x) => relCounts.set(x.religion, (relCounts.get(x.religion) || 0) + 1));

  const chipNodes = [
    el(
      'button',
      {
        type: 'button',
        className: 'genre-chip',
        'aria-pressed': String(store.religionFilter === 'ALL'),
        onClick: () => {
          store.religionFilter = 'ALL';
          renderReligionHub();
        },
      },
      [
        el('span', { text: 'Tất cả' }),
        el('span', { className: 'genre-chip-count', text: `(${preRelPool.length})` }),
      ]
    ),
  ];

  RELIGIONS.forEach((rel) => {
    const count = relCounts.get(rel) || 0;
    chipNodes.push(
      el(
        'button',
        {
          type: 'button',
          className: 'genre-chip',
          'aria-pressed': String(store.religionFilter === rel),
          onClick: () => {
            store.religionFilter = rel;
            renderReligionHub();
          },
        },
        [
          el('span', { text: rel }),
          el('span', { className: 'genre-chip-count', text: `(${count})` }),
        ]
      )
    );
  });
  $('#religionChips').replaceChildren(...chipNodes);

  const filtered = preRelPool
    .filter((item) => store.religionFilter === 'ALL' || item.religion === store.religionFilter)
    .sort((a, b) => b.updatedTs - a.updatedTs);

  $('#religionResultSummary').textContent = `${filtered.length} tài liệu${
    store.religionFilter !== 'ALL' ? ` thuộc "${store.religionFilter}"` : ' trên các nhóm xã hội & nhân văn'
  }.`;

  if (!filtered.length) {
    $('#religionGrid').replaceChildren(
      el('div', {
        className: 'rec-empty',
        text: 'Chưa có sách hay ghi chép nào trong mục này. Bạn có thể tự do thêm tài liệu tham khảo của mình!',
      })
    );
  } else {
    $('#religionGrid').replaceChildren(...filtered.map(createReligionCard));
  }
}
