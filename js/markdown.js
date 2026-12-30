import { CONTENT_TYPE_LABELS, isReligionType, isScienceType } from './constants.js';
import { displayAuthor, el } from './utils.js';

// ---------- Safe Markdown → DOM Renderer ----------

export function appendInlineMarkdown(parent, text) {
  // Tokenizes **bold**, *italic*, __underline__, ~~strike~~, ==highlight==, and `code` safely via DOM nodes.
  const pattern = /(\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|==[^=]+==|\*[^*\n]+\*|`[^`\n]+`)/g;
  let last = 0;
  let match;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) {
      parent.appendChild(document.createTextNode(text.slice(last, match.index)));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      const strong = document.createElement('strong');
      strong.textContent = token.slice(2, -2);
      parent.appendChild(strong);
    } else if (token.startsWith('__') && token.endsWith('__')) {
      const u = document.createElement('u');
      u.textContent = token.slice(2, -2);
      parent.appendChild(u);
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      const s = document.createElement('s');
      s.textContent = token.slice(2, -2);
      parent.appendChild(s);
    } else if (token.startsWith('==') && token.endsWith('==')) {
      const mark = document.createElement('mark');
      mark.className = 'text-highlight';
      mark.textContent = token.slice(2, -2);
      parent.appendChild(mark);
    } else if (token.startsWith('*') && token.endsWith('*')) {
      const em = document.createElement('em');
      em.textContent = token.slice(1, -1);
      parent.appendChild(em);
    } else if (token.startsWith('`') && token.endsWith('`')) {
      const code = document.createElement('code');
      code.textContent = token.slice(1, -1);
      parent.appendChild(code);
    }
    last = pattern.lastIndex;
  }
  if (last < text.length) {
    parent.appendChild(document.createTextNode(text.slice(last)));
  }
}

export function renderMarkdownInto(container, markdown) {
  const lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n');
  let paraLines = [];
  let quoteLines = [];
  let listItems = [];

  const flushPara = () => {
    if (!paraLines.length) return;
    const p = document.createElement('p');
    paraLines.forEach((line, idx) => {
      if (idx > 0) p.appendChild(document.createElement('br'));
      appendInlineMarkdown(p, line);
    });
    container.appendChild(p);
    paraLines = [];
  };

  const flushQuote = () => {
    if (!quoteLines.length) return;
    const bq = document.createElement('blockquote');
    const p = document.createElement('p');
    quoteLines.forEach((line, idx) => {
      if (idx > 0) p.appendChild(document.createElement('br'));
      appendInlineMarkdown(p, line);
    });
    bq.appendChild(p);
    container.appendChild(bq);
    quoteLines = [];
  };

  const flushList = () => {
    if (!listItems.length) return;
    const ul = document.createElement('ul');
    listItems.forEach((txt) => {
      const li = document.createElement('li');
      appendInlineMarkdown(li, txt);
      ul.appendChild(li);
    });
    container.appendChild(ul);
    listItems = [];
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (trimmed === '') {
      flushPara();
      flushQuote();
      flushList();
      continue;
    }

    if (/^(\*\s*\*\s*\*|-\s*-\s*-|_\s*_\s*_)$/.test(trimmed)) {
      flushPara();
      flushQuote();
      flushList();
      const hr = document.createElement('hr');
      hr.className = 'scene-break';
      container.appendChild(hr);
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      flushPara();
      flushQuote();
      flushList();
      const level = Math.min(3, headingMatch[1].length);
      const h = document.createElement(`h${level}`);
      appendInlineMarkdown(h, headingMatch[2]);
      container.appendChild(h);
      continue;
    }

    if (trimmed.startsWith('>')) {
      flushPara();
      flushList();
      quoteLines.push(trimmed.replace(/^>\s?/, ''));
      continue;
    }

    const listMatch = trimmed.match(/^[-*]\s+(.+)$/);
    if (listMatch) {
      flushPara();
      flushQuote();
      listItems.push(listMatch[1]);
      continue;
    }

    flushQuote();
    flushList();
    paraLines.push(rawLine);
  }

  flushPara();
  flushQuote();
  flushList();
}

export function buildStoryBookFragment(story, scope, activeChapterId) {
  const frag = document.createDocumentFragment();
  if (!story) return frag;

  if (scope === 'story') {
    const tags = Array.isArray(story.tags) ? story.tags : [];
    const isSci = isScienceType(story.contentType);
    const isRel = isReligionType(story.contentType);
    const kickerLabel = isSci
      ? `${CONTENT_TYPE_LABELS[story.contentType]}${story.scienceField ? ` · ${story.scienceField}` : ''}`
      : isRel
      ? `${CONTENT_TYPE_LABELS[story.contentType]}${story.religion ? ` · ${story.religion}` : ''}`
      : story.genre || 'Truyện';
    const cover = el('header', { className: 'reader-story-cover' }, [
      el('p', { className: 'cover-genre', text: kickerLabel }),
      el('h1', { text: story.title }),
      el('p', { className: 'cover-author', text: displayAuthor(story) }),
      tags.length
        ? el(
            'div',
            { className: 'cover-tags' },
            tags.map((t) => el('span', { className: 'story-tag-pill', text: `#${t}` }))
          )
        : null,
      story.synopsis
        ? isSci
          ? el('div', { className: 'reader-abstract-box' }, [
              el('span', { className: 'reader-abstract-label', text: 'Tóm tắt / Abstract' }),
              el('span', { text: story.synopsis }),
            ])
          : el('p', { className: 'cover-synopsis', text: story.synopsis })
        : null,
    ]);
    frag.appendChild(cover);
  }

  const chaptersToRender =
    scope === 'story'
      ? story.chapters
      : story.chapters.filter((c) => c.id === activeChapterId);

  chaptersToRender.forEach((ch) => {
    const idx = story.chapters.findIndex((item) => item.id === ch.id);
    const section = el('section', { className: 'reader-chapter' });
    section.appendChild(el('p', { className: 'reader-chapter-kicker', text: `Chương ${idx + 1}` }));
    section.appendChild(el('h2', { className: 'chapter-heading', text: ch.title || `Chương ${idx + 1}` }));
    if (ch.content.trim()) {
      renderMarkdownInto(section, ch.content);
    } else {
      section.appendChild(el('p', { text: '(Chương này chưa có nội dung.)' }));
    }
    frag.appendChild(section);
  });

  if ((isScienceType(story.contentType) || isReligionType(story.contentType)) && story.references && story.references.trim()) {
    const refs = story.references
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    if (refs.length) {
      frag.appendChild(
        el('section', { className: 'reader-references' }, [
          el('h3', { text: 'Tài liệu tham khảo & Nguồn trích dẫn' }),
          el('ol', {}, refs.map((r) => {
            const li = document.createElement('li');
            const urlMatch = r.match(/(https:\/\/[^\s<>"]+)/);
            if (urlMatch) {
              const idx = urlMatch.index;
              const cleanUrlStr = urlMatch[1].replace(/[.,;:!?)\]]+$/, '');
              let validHttpsUrl = null;
              try {
                const parsed = new URL(cleanUrlStr);
                if (parsed.protocol === 'https:') validHttpsUrl = parsed.href;
              } catch {
                validHttpsUrl = null;
              }
              if (validHttpsUrl) {
                if (idx > 0) li.appendChild(document.createTextNode(r.slice(0, idx)));
                li.appendChild(
                  el('a', {
                    href: validHttpsUrl,
                    target: '_blank',
                    rel: 'noopener noreferrer',
                    text: cleanUrlStr,
                  })
                );
                const after = r.slice(idx + cleanUrlStr.length);
                if (after) li.appendChild(document.createTextNode(after));
                return li;
              }
            }
            li.textContent = r;
            return li;
          })),
        ])
      );
    }
  }

  if (scope === 'story' && ((story.cover && (story.cover.backBlurb || story.cover.backFooter)) || story.synopsis)) {
    const colColor = (story.cover && story.cover.primaryColor) || story.color || '#2f5d62';
    frag.appendChild(
      el('section', { className: 'reader-back-colophon', style: `--colophon-color:${colColor}` }, [
        el('p', { className: 'colophon-label', text: 'Lời tựa bìa sau' }),
        el('p', { className: 'colophon-blurb', text: story.cover && story.cover.backBlurb ? story.cover.backBlurb : story.synopsis || '' }),
        story.cover && story.cover.backFooter
          ? el('p', { className: 'colophon-footer', text: story.cover.backFooter })
          : el('p', { className: 'colophon-footer', text: `writingstation · ${displayAuthor(story)}` }),
      ])
    );
  }

  return frag;
}
