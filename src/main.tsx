import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register Service Worker with aggressive auto-update on every new deploy
if (typeof window !== 'undefined') {
  const updateSW = registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      // Check immediately and every 5 minutes for a newly deployed version
      const checkUpdate = () => {
        registration.update().catch(() => {});
      };
      setInterval(checkUpdate, 5 * 60 * 1000);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') checkUpdate();
      });
    },
    onNeedRefresh() {
      updateSW(true);
    }
  });

  // Reload automatically once the newly installed SW takes control
  let refreshing = false;
  navigator.serviceWorker?.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  // Fallback version polling against /api/app-version so even non-SW tabs refresh cleanly on new deploys
  let knownVersion: string | null = null;
  const checkServerVersion = async () => {
    try {
      const res = await fetch('/api/app-version', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      const v = String(data?.version || '');
      if (!v) return;
      if (knownVersion && knownVersion !== v) {
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
        window.location.reload();
        return;
      }
      knownVersion = v;
    } catch {}
  };
  checkServerVersion();
  setInterval(checkServerVersion, 5 * 60 * 1000);
}

createRoot(document.getElementById('root')!).render(<App />);
