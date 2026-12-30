/* =====================================================================
   Notestory — Entry Point (Local-First Offline PWA · ES Modules)
   ===================================================================== */

import { bindCurrentlyReadingEvents, renderCurrentlyReadingCard } from './currently-reading.js';
import { initI18n } from './i18n.js';
import { initServerStorageSync, serverSync, setSaveStatus, showToast } from './state.js';
import { renderAll } from './layout.js';
import { bindSocialEvents } from './social.js';
import { setupDialogFallbacks } from './story-dialogs.js';
import { bindEvents } from './events.js';

setupDialogFallbacks();
bindEvents();
bindSocialEvents();
bindCurrentlyReadingEvents();
renderAll();
renderCurrentlyReadingCard();
setSaveStatus('saved', 'Đã lưu');
initI18n(() => {
  renderAll();
  setSaveStatus('saved', serverSync.available ? 'Đã lưu (Local)' : 'Đã lưu');
});
initServerStorageSync(() => {
  renderAll();
  setSaveStatus('saved', 'Đã lưu (Local)');
});

// Register Service Worker for offline-first Local App (PWA)
if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.protocol === 'http:')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden) reg.update().catch(() => {});
        });
      })
      .catch((err) => {
        console.warn('Service worker registration skipped:', err);
      });
  });
}

// Install prompt support (Android Chrome / Desktop Edge/Chrome)
let deferredInstallPrompt = null;
const installBtn = document.getElementById('btnInstallPwa');
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (installBtn) installBtn.hidden = false;
});
installBtn?.addEventListener('click', async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  const choice = await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installBtn.hidden = true;
  if (choice && choice.outcome === 'accepted') {
    showToast('Đã cài đặt writingstation lên thiết bị!');
  }
});
window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  if (installBtn) installBtn.hidden = true;
  showToast('writingstation đã sẵn sàng như ứng dụng cục bộ!');
});
