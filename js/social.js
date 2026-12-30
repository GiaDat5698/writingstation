/* =====================================================================
   Notestory — Facebook-inspired Social Actions (Like, Share, Subscribe)
   Data stored locally in localStorage under SOCIAL_KEY (zero backend).
   ===================================================================== */

import { getActiveStory, showToast } from './state.js';
import { $, avatarInitial, displayAuthor, formatNumber, openDialogSafe } from './utils.js';

const SOCIAL_KEY = 'butmuc_social_v1';

function loadSocialStore() {
  try {
    const raw = localStorage.getItem(SOCIAL_KEY);
    if (!raw) return { likes: {}, shares: {}, channels: {} };
    const parsed = JSON.parse(raw);
    return {
      likes: parsed && typeof parsed.likes === 'object' && parsed.likes ? parsed.likes : {},
      shares: parsed && typeof parsed.shares === 'object' && parsed.shares ? parsed.shares : {},
      channels: parsed && typeof parsed.channels === 'object' && parsed.channels ? parsed.channels : {},
    };
  } catch {
    return { likes: {}, shares: {}, channels: {} };
  }
}

function saveSocialStore(data) {
  try {
    localStorage.setItem(SOCIAL_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

const socialData = loadSocialStore();

function channelKeyForAuthor(authorName) {
  return String(authorName || 'writingstation').trim().toLowerCase() || 'writingstation';
}

function seedNumberFromKey(key, min, span) {
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = ((hash << 5) - hash + key.charCodeAt(i)) | 0;
  }
  return min + (Math.abs(hash) % span);
}

function getStorySocial(story) {
  const storyId = story.id;
  if (!socialData.likes[storyId]) {
    socialData.likes[storyId] = {
      liked: false,
      count: seedNumberFromKey(storyId, 12, 86),
    };
  }
  if (typeof socialData.shares[storyId] !== 'number') {
    socialData.shares[storyId] = seedNumberFromKey(`share:${storyId}`, 2, 19);
  }
  const authorName = displayAuthor(story);
  const cKey = channelKeyForAuthor(authorName);
  if (!socialData.channels[cKey]) {
    socialData.channels[cKey] = {
      subscribed: false,
      subscribers: seedNumberFromKey(`sub:${cKey}`, 18, 240),
    };
  }
  return {
    like: socialData.likes[storyId],
    shares: socialData.shares[storyId],
    channelKey: cKey,
    channelName: authorName,
    channel: socialData.channels[cKey],
  };
}

function triggerSocialPop(btn) {
  if (!btn) return;
  btn.classList.remove('is-popping');
  // Force reflow so rapid clicks replay the animation
  void btn.offsetWidth;
  btn.classList.add('is-popping');
}

function buildStoryShareUrl(story) {
  try {
    const url = new URL(window.location.href);
    url.hash = `story=${encodeURIComponent(story.id)}`;
    return url.toString();
  } catch {
    return window.location.href || '';
  }
}

function buildStoryExcerpt(story) {
  const author = displayAuthor(story);
  const firstCh = story.chapters && story.chapters[0];
  const snippet = firstCh
    ? String(firstCh.content || '')
        .replace(/[#>*_`~=-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 180)
    : String(story.synopsis || '').slice(0, 180);
  const parts = [`"${story.title}" — ${author} (on writingstation)`];
  if (snippet) parts.push(`${snippet}${snippet.length >= 180 ? '…' : ''}`);
  return parts.join('\n');
}

async function copyTextSafe(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function incrementShareCount(story) {
  const info = getStorySocial(story);
  socialData.shares[story.id] = info.shares + 1;
  saveSocialStore(socialData);
  renderSocialBar();
}

export function renderSocialBar() {
  const bar = $('#readerSocialBar');
  if (!bar) return;
  const story = getActiveStory();
  if (!story) {
    bar.hidden = true;
    return;
  }
  bar.hidden = false;

  const info = getStorySocial(story);

  const avatarEl = $('#socialChannelAvatar');
  const nameEl = $('#socialChannelName');
  const subCountEl = $('#socialChannelSubs');
  if (avatarEl) avatarEl.textContent = avatarInitial(info.channelName);
  if (nameEl) nameEl.textContent = info.channelName;
  if (subCountEl) subCountEl.textContent = `${formatNumber(info.channel.subscribers)} người đăng ký`;

  const likeBtn = $('#btnSocialLike');
  const likeLabel = $('#socialLikeLabel');
  if (likeBtn) {
    likeBtn.classList.toggle('is-active', info.like.liked);
    likeBtn.setAttribute('aria-pressed', String(info.like.liked));
    likeBtn.title = info.like.liked ? 'Bỏ thích câu chuyện này' : 'Thích câu chuyện này';
  }
  if (likeLabel) {
    likeLabel.textContent = info.like.liked ? 'Đã thích' : 'Thích';
  }

  const subBtn = $('#btnSocialSubscribe');
  const subLabel = $('#socialSubscribeLabel');
  if (subBtn) {
    subBtn.classList.toggle('is-subscribed', info.channel.subscribed);
    subBtn.setAttribute('aria-pressed', String(info.channel.subscribed));
    subBtn.title = info.channel.subscribed
      ? `Hủy đăng ký kênh ${info.channelName}`
      : `Đăng ký kênh ${info.channelName}`;
  }
  if (subLabel) {
    subLabel.textContent = info.channel.subscribed ? 'Đã đăng ký' : 'Đăng ký kênh';
  }

  const likeStatsEl = $('#socialLikeCountText');
  const shareStatsEl = $('#socialShareCountText');
  if (likeStatsEl) likeStatsEl.textContent = `${formatNumber(info.like.count)} lượt thích`;
  if (shareStatsEl) shareStatsEl.textContent = `${formatNumber(info.shares)} lượt chia sẻ`;
}

function toggleStoryLike() {
  const story = getActiveStory();
  if (!story) return;
  const info = getStorySocial(story);
  const nextLiked = !info.like.liked;
  info.like.liked = nextLiked;
  info.like.count = Math.max(0, info.like.count + (nextLiked ? 1 : -1));
  saveSocialStore(socialData);
  renderSocialBar();
  triggerSocialPop($('#btnSocialLike'));
  showToast(nextLiked ? 'Bạn đã thích câu chuyện này.' : 'Đã bỏ thích.');
}

function toggleChannelSubscribe(triggerBtn) {
  const story = getActiveStory();
  if (!story) return;
  const info = getStorySocial(story);
  const nextSub = !info.channel.subscribed;
  info.channel.subscribed = nextSub;
  info.channel.subscribers = Math.max(0, info.channel.subscribers + (nextSub ? 1 : -1));
  saveSocialStore(socialData);
  renderSocialBar();
  triggerSocialPop(triggerBtn || $('#btnSocialSubscribe'));
  showToast(
    nextSub
      ? `Đã đăng ký kênh "${info.channelName}".`
      : `Đã hủy đăng ký kênh "${info.channelName}".`
  );
}

export function openShareDialog() {
  const story = getActiveStory();
  const dlg = $('#dlgShare');
  if (!story || !dlg) return;

  const url = buildStoryShareUrl(story);
  const titleEl = $('#shareStoryTitle');
  const authorEl = $('#shareStoryAuthor');
  const linkInput = $('#shareLinkInput');
  const nativeBtn = $('#btnShareNative');
  if (titleEl) titleEl.textContent = story.title;
  if (authorEl) authorEl.textContent = `Kênh: ${displayAuthor(story)}`;
  if (linkInput) linkInput.value = url;
  if (nativeBtn) nativeBtn.hidden = !(navigator.share && typeof navigator.share === 'function');

  openDialogSafe(dlg);
}

export function bindSocialEvents() {
  $('#btnSocialLike')?.addEventListener('click', toggleStoryLike);
  $('#btnSocialSubscribe')?.addEventListener('click', () => toggleChannelSubscribe($('#btnSocialSubscribe')));
  $('#btnSocialComment')?.addEventListener('click', () => {
    const section = $('#readerComments');
    if (section) {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => $('#commentBodyInput')?.focus(), 350);
    }
  });
  $('#btnSocialShare')?.addEventListener('click', openShareDialog);

  $('#btnShareCopyLink')?.addEventListener('click', async () => {
    const story = getActiveStory();
    if (!story) return;
    const url = buildStoryShareUrl(story);
    const ok = await copyTextSafe(url);
    if (ok) {
      incrementShareCount(story);
      showToast('Đã sao chép liên kết câu chuyện!');
    } else {
      $('#shareLinkInput')?.select();
      showToast('Hãy nhấn Ctrl+C để sao chép liên kết.');
    }
  });

  $('#btnShareCopyExcerpt')?.addEventListener('click', async () => {
    const story = getActiveStory();
    if (!story) return;
    const ok = await copyTextSafe(buildStoryExcerpt(story));
    if (ok) {
      incrementShareCount(story);
      showToast('Đã sao chép trích đoạn để chia sẻ!');
    } else {
      showToast('Không thể sao chép tự động trên trình duyệt này.');
    }
  });

  $('#btnShareFacebook')?.addEventListener('click', () => {
    const story = getActiveStory();
    if (!story) return;
    const url = buildStoryShareUrl(story);
    const quote = buildStoryExcerpt(story);
    const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(quote)}`;
    incrementShareCount(story);
    window.open(fbUrl, '_blank', 'noopener,noreferrer,width=640,height=520');
    showToast('Đang mở cửa sổ chia sẻ Facebook.');
  });

  $('#btnShareNative')?.addEventListener('click', async () => {
    const story = getActiveStory();
    if (!story || !navigator.share) return;
    try {
      await navigator.share({
        title: `${story.title} — writingstation`,
        text: buildStoryExcerpt(story),
        url: buildStoryShareUrl(story),
      });
      incrementShareCount(story);
      showToast('Cảm ơn bạn đã chia sẻ câu chuyện!');
    } catch (err) {
      if (err && err.name !== 'AbortError') {
        showToast('Không thể mở hộp chia sẻ của thiết bị.');
      }
    }
  });
}
