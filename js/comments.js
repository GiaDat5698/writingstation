import { MOOD_LABELS } from './constants.js';
import { totalEmpathy } from './discover-hubs.js';
import { getActiveChapter, getActiveStory, persistNow, showToast, store } from './state.js';
import { openConfirm } from './story-dialogs.js';
import { $, $$, avatarInitial, displayAuthor, el, formatShortDate, isImeConfirm, uid } from './utils.js';

// ---------- Listening & Encouragement (Judgment-Free Comments) ----------

export function setCommentMood(mood) {
  store.selectedCommentMood = MOOD_LABELS[mood] ? mood : 'empathy';
  $$('#commentMoodPicker .mood-btn').forEach((btn) => {
    const active = btn.dataset.mood === store.selectedCommentMood;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', String(active));
  });
}

export function renderComments() {
  const story = getActiveStory();
  const ch = getActiveChapter();
  if (!story) return;

  const allComments = Array.isArray(story.comments) ? story.comments : (story.comments = []);
  const allowComments = story.allowComments !== false;
  $('#readerCommentBadge').textContent = String(allComments.length);

  $('#commentsPledgeBar').hidden = !allowComments;
  $('#formComment').hidden = !allowComments;
  $('#commentsPausedBox').hidden = allowComments;

  const chIdx = ch ? story.chapters.findIndex((c) => c.id === ch.id) : -1;
  $('#commentAttachLabel').textContent = ch
    ? `Gắn với Chương ${chIdx + 1}: ${ch.title || `Chương ${chIdx + 1}`}`
    : 'Gắn với chương đang đọc';
  $('#commentAttachChapter').disabled = !ch;
  if (!ch) $('#commentAttachChapter').checked = false;

  const empathySum = totalEmpathy(allComments);
  if (!allowComments) {
    $('#commentsSummary').textContent = 'Người kể chọn giữ không gian yên lặng cho câu chuyện này.';
  } else if (allComments.length === 0) {
    $('#commentsSummary').textContent = 'Chưa có lời nhắn nào. Hãy là người đầu tiên gửi chút đồng cảm nhé!';
  } else {
    $('#commentsSummary').textContent = `${allComments.length} lời nhắn khích lệ · ${empathySum} lượt đồng cảm`;
  }

  const filter = $('#commentsFilterSelect').value || 'all';
  const sort = $('#commentsSortSelect').value || 'newest';

  let visible = allComments.filter((c) => {
    if (filter === 'chapter') return ch && c.chapterId === ch.id;
    if (filter === 'story') return !c.chapterId;
    return true;
  });

  visible = [...visible].sort((a, b) => {
    if (sort === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
    if (sort === 'likes') return (b.likes - a.likes) || (new Date(b.createdAt) - new Date(a.createdAt));
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  const listEl = $('#commentsList');
  if (!visible.length) {
    listEl.replaceChildren(
      el('div', {
        className: 'comments-empty',
        text: !allowComments
          ? 'Không có lời nhắn nào đang hiển thị.'
          : filter === 'all'
          ? 'Chưa có lời nhắn nào cho câu chuyện này.'
          : 'Chưa có lời nhắn nào trong bộ lọc đã chọn.',
      })
    );
    return;
  }

  const cards = visible.map((c) => {
    const linkedIdx = c.chapterId ? story.chapters.findIndex((x) => x.id === c.chapterId) : -1;
    const linkedCh = linkedIdx >= 0 ? story.chapters[linkedIdx] : null;
    const isReplying = store.activeReplyCommentId === c.id;
    const moodLabel = MOOD_LABELS[c.mood] || MOOD_LABELS.empathy;

    const card = el('article', { className: 'comment-card' }, [
      el('div', { className: 'comment-head' }, [
        el('div', { className: 'comment-author-wrap' }, [
          el('span', { className: 'comment-avatar', text: avatarInitial(c.author), 'aria-hidden': 'true' }),
          el('div', {}, [
            el('div', { className: 'comment-author-line' }, [
              el('span', { className: 'comment-author-name', text: c.author || 'Người đọc ẩn danh' }),
              linkedCh
                ? el('span', {
                    className: 'comment-chapter-pill',
                    text: `Chương ${linkedIdx + 1}`,
                    title: linkedCh.title,
                  })
                : el('span', { className: 'comment-chapter-pill', text: 'Cả câu chuyện' }),
            ]),
            el('div', { className: 'comment-time', text: formatShortDate(c.createdAt) }),
          ]),
        ]),
        el('span', { className: 'comment-mood-pill', text: moodLabel }),
      ]),
      el('p', { className: 'comment-body', text: c.body }),
      el('div', { className: 'comment-actions' }, [
        el('button', {
          type: 'button',
          className: `comment-action-btn${c.likedByMe ? ' is-liked' : ''}`,
          'aria-pressed': String(c.likedByMe),
          text: `${c.likedByMe ? '♥' : '♡'} Đồng cảm${c.likes > 0 ? ` (${c.likes})` : ''}`,
          onClick: () => {
            c.likedByMe = !c.likedByMe;
            c.likes = Math.max(0, c.likes + (c.likedByMe ? 1 : -1));
            persistNow(true);
            renderComments();
          },
        }),
        allowComments
          ? el('button', {
              type: 'button',
              className: 'comment-action-btn',
              text: isReplying ? 'Đóng trả lời' : `↩ Phản hồi${c.replies.length ? ` (${c.replies.length})` : ''}`,
              onClick: () => {
                store.activeReplyCommentId = isReplying ? null : c.id;
                renderComments();
              },
            })
          : null,
        el('button', {
          type: 'button',
          className: 'comment-action-btn is-danger',
          text: 'Xóa',
          onClick: () => {
            openConfirm(
              'Xóa lời nhắn',
              `Xóa lời nhắn của "${c.author}"?`,
              'Xóa',
              () => {
                story.comments = story.comments.filter((item) => item.id !== c.id);
                if (store.activeReplyCommentId === c.id) store.activeReplyCommentId = null;
                persistNow(true);
                renderComments();
                showToast('Đã xóa lời nhắn.');
              }
            );
          },
        }),
      ]),
    ]);

    if (c.replies && c.replies.length) {
      const repliesEl = el(
        'div',
        { className: 'replies-list' },
        c.replies.map((r) =>
          el('div', { className: 'reply-item' }, [
            el('div', { className: 'comment-head' }, [
              el('div', { className: 'comment-author-wrap' }, [
                el('span', {
                  className: `comment-avatar${r.isAuthor ? ' is-author' : ''}`,
                  text: avatarInitial(r.author),
                  'aria-hidden': 'true',
                }),
                el('div', {}, [
                  el('div', { className: 'comment-author-line' }, [
                    el('span', { className: 'comment-author-name', text: r.author }),
                    r.isAuthor ? el('span', { className: 'author-badge', text: 'Người kể' }) : null,
                  ]),
                  el('div', { className: 'comment-time', text: formatShortDate(r.createdAt) }),
                ]),
              ]),
              el('button', {
                type: 'button',
                className: 'comment-action-btn is-danger',
                text: 'Xóa',
                onClick: () => {
                  c.replies = c.replies.filter((item) => item.id !== r.id);
                  persistNow(true);
                  renderComments();
                },
              }),
            ]),
            el('p', { className: 'comment-body', text: r.body }),
          ])
        )
      );
      card.appendChild(repliesEl);
    }

    if (isReplying) {
      const replyDefaultName = displayAuthor(story);
      const replyAuthorInput = el('input', {
        type: 'text',
        maxlength: '60',
        placeholder: `Tên (mặc định: ${replyDefaultName})`,
        value: story.anonymous ? '' : story.author || '',
      });
      const replyAsAuthor = el('input', { type: 'checkbox', checked: true });
      const replyBody = el('textarea', {
        rows: '2',
        required: true,
        maxlength: '1500',
        placeholder: 'Gửi lời cảm ơn hoặc chia sẻ thêm...',
      });

      replyAuthorInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && isImeConfirm(e)) e.preventDefault();
      });

      const replyForm = el(
        'form',
        {
          className: 'reply-form',
          onSubmit: (e) => {
            e.preventDefault();
            const body = replyBody.value.trim();
            if (!body) {
              replyBody.focus();
              return;
            }
            const isAuthor = replyAsAuthor.checked;
            const authorName =
              replyAuthorInput.value.trim() || (isAuthor ? replyDefaultName : 'Người đọc ẩn danh');
            c.replies.push({
              id: uid('rpl'),
              author: authorName,
              isAuthor,
              body,
              createdAt: new Date().toISOString(),
            });
            store.activeReplyCommentId = null;
            persistNow(true);
            renderComments();
            showToast('Đã gửi phản hồi.');
          },
        },
        [
          el('div', { className: 'reply-form-row' }, [
            replyAuthorInput,
            el('label', { className: 'checkbox-row comment-scope-check' }, [
              replyAsAuthor,
              el('span', { text: 'Nhãn Người kể' }),
            ]),
          ]),
          replyBody,
          el('div', { className: 'comment-form-footer' }, [
            el('button', {
              type: 'button',
              className: 'btn btn-secondary btn-sm',
              text: 'Hủy',
              onClick: () => {
                store.activeReplyCommentId = null;
                renderComments();
              },
            }),
            el('button', { type: 'submit', className: 'btn btn-primary btn-sm', text: 'Gửi phản hồi' }),
          ]),
        ]
      );
      card.appendChild(replyForm);
    }

    return card;
  });

  listEl.replaceChildren(...cards);
}
