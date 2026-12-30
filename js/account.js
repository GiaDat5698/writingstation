import { ACTIVE_ACCOUNT_KEY } from './constants.js';
import { renderAll } from './layout.js';
import { stopAudiobook } from './reader-audio.js';
import { activeStorageKey, getActiveAccount, initServerStorageSync, persistNow, showToast, store } from './state.js';
import { generateAnonymousHandle, loadLibrary } from './storage.js';
import { $, $$, avatarInitial, el, openDialogSafe } from './utils.js';

// ---------- Account Dialog Helpers ----------

export function switchAccountTab(tab) {
  $$('[data-atab]').forEach((btn) => {
    const active = btn.dataset.atab === tab;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  $('#accPanelCurrent').hidden = tab !== 'current';
  $('#accPanelCreate').hidden = tab !== 'create';
  $('#accPanelSwitch').hidden = tab !== 'switch';
  if (tab === 'create') {
    if (!$('#accNewHandle').value.trim()) {
      $('#accNewHandle').value = generateAnonymousHandle();
    }
    $('#accCreateStatus').textContent = '';
  }
  if (tab === 'switch') {
    renderAccountList();
  }
  if (tab === 'current') {
    renderCurrentAccountPanel();
  }
}

export function renderCurrentAccountPanel() {
  const acc = getActiveAccount();
  if (!acc) {
    $('#accCurrentAvatar').textContent = 'K';
    $('#accCurrentAvatar').style.background = 'var(--text-faint)';
    $('#accCurrentName').textContent = 'Khách (mặc định)';
    $('#accCurrentMeta').textContent = 'Chế độ nhanh trên trình duyệt này';
    $('#formAccountProfile').hidden = true;
    $('#accGuestHint').hidden = false;
    return;
  }
  const label = acc.penName || acc.handle;
  $('#accCurrentAvatar').textContent = avatarInitial(label);
  $('#accCurrentAvatar').style.background = acc.color || 'var(--accent)';
  $('#accCurrentName').textContent = label;
  $('#accCurrentMeta').textContent = `${acc.handle} · ${acc.passwordHash ? 'Có mật khẩu bảo vệ cục bộ' : 'Không đặt mật khẩu'}`;
  $('#accEditPenName').value = acc.penName || '';
  $('#accEditDefaultAnon').checked = acc.defaultAnonymous !== false;
  $('#formAccountProfile').hidden = false;
  $('#accGuestHint').hidden = true;
}

export function renderAccountList() {
  const listEl = $('#accList');
  $('#formAccountLogin').hidden = true;
  $('#accLoginError').textContent = '';
  store.pendingLoginAccountId = '';

  const items = [
    el(
      'button',
      {
        type: 'button',
        className: `acc-item-btn${!store.currentAccountId ? ' is-active' : ''}`,
        onClick: () => switchToAccount(''),
      },
      [
        el('div', { className: 'acc-item-left' }, [
          el('span', { className: 'acc-avatar', text: 'K', style: 'background:var(--text-faint)' }),
          el('div', {}, [
            el('div', { className: 'acc-name', text: 'Khách (mặc định)' }),
            el('div', { className: 'acc-sub', text: 'Thư viện mặc định trên trình duyệt' }),
          ]),
        ]),
        !store.currentAccountId ? el('span', { className: 'rec-origin-badge', text: 'Đang dùng' }) : null,
      ]
    ),
  ];

  store.accounts.forEach((acc) => {
    const isActive = acc.id === store.currentAccountId;
    const display = acc.penName || acc.handle;
    items.push(
      el(
        'button',
        {
          type: 'button',
          className: `acc-item-btn${isActive ? ' is-active' : ''}`,
          onClick: () => {
            if (isActive) {
              $('#dlgAccount').close();
              return;
            }
            if (acc.passwordHash) {
              store.pendingLoginAccountId = acc.id;
              $('#accLoginTargetLabel').textContent = `Nhập mật khẩu để mở "${display}":`;
              $('#accLoginPassword').value = '';
              $('#accLoginError').textContent = '';
              $('#formAccountLogin').hidden = false;
              $('#accLoginPassword').focus();
            } else {
              switchToAccount(acc.id);
            }
          },
        },
        [
          el('div', { className: 'acc-item-left' }, [
            el('span', { className: 'acc-avatar', text: avatarInitial(display), style: `background:${acc.color || 'var(--accent)'}` }),
            el('div', {}, [
              el('div', { className: 'acc-name', text: display }),
              el('div', { className: 'acc-sub', text: `${acc.handle} · ${acc.passwordHash ? '🔒 Có mật khẩu' : 'Không mật khẩu'}` }),
            ]),
          ]),
          isActive
            ? el('span', { className: 'rec-origin-badge', text: 'Đang dùng' })
            : acc.passwordHash
            ? el('span', { className: 'rec-reason-badge', text: 'Đăng nhập' })
            : el('span', { className: 'rec-reason-badge', text: 'Mở' }),
        ]
      )
    );
  });

  listEl.replaceChildren(...items);
}

export function switchToAccount(accountId) {
  if (store.saveTimer) persistNow(true);
  stopAudiobook(false);
  store.readerTranslationOverride = null;
  store.activeReplyCommentId = null;

  store.currentAccountId = accountId || '';
  try {
    if (store.currentAccountId) localStorage.setItem(ACTIVE_ACCOUNT_KEY, store.currentAccountId);
    else localStorage.removeItem(ACTIVE_ACCOUNT_KEY);
  } catch {
    // Ignore
  }

  store.state = loadLibrary(activeStorageKey(), !store.currentAccountId);
  renderAll();
  initServerStorageSync(() => renderAll());
  if ($('#dlgAccount').open) $('#dlgAccount').close();
  const acc = getActiveAccount();
  showToast(acc ? `Đã chuyển sang tài khoản "${acc.penName || acc.handle}".` : 'Đã chuyển về chế độ Khách.');
}

export function openAccountDialog(initialTab = 'current') {
  switchAccountTab(initialTab);
  openDialogSafe($('#dlgAccount'));
}
