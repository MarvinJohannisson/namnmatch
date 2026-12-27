/**
 * Registers the auto-versioned Service Worker (`./sw.js`), checks for updates
 * whenever the installed app returns to the foreground (visibilitychange), and
 * invokes `onUpdateAvailable` when a new version takes over.
 */
export function registerPwaUpdates(onUpdateAvailable: () => void): () => void {
  if (
    typeof window === 'undefined' ||
    !('serviceWorker' in navigator) ||
    window.location.protocol === 'file:' ||
    window.location.search.includes('nosw') ||
    import.meta.env.DEV
  ) {
    return () => {};
  }

  const hadController = Boolean(navigator.serviceWorker.controller);
  let registration: ServiceWorkerRegistration | null = null;
  let notified = false;

  const notifyOnce = () => {
    if (notified) return;
    notified = true;
    onUpdateAvailable();
  };

  const handleControllerChange = () => {
    if (hadController) {
      notifyOnce();
    }
  };

  const checkForUpdate = () => {
    registration?.update().catch(() => {
      // Ignore offline/network update check failures
    });
  };

  const handleVisibilityChange = () => {
    if (!document.hidden) {
      checkForUpdate();
    }
  };

  navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  const intervalId = window.setInterval(checkForUpdate, 30 * 60 * 1000);

  navigator.serviceWorker
    .register('./sw.js', { updateViaCache: 'none' })
    .then((reg) => {
      registration = reg;
      if (hadController && reg.waiting) {
        notifyOnce();
      }
      // Run an immediate check in case the page was restored from mobile bfcache
      reg.update().catch(() => {});
    })
    .catch(() => {
      // Ignore SW registration errors on unsupported contexts
    });

  return () => {
    navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.clearInterval(intervalId);
  };
}
