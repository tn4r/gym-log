import { useRegisterSW } from 'virtual:pwa-register/react';

/**
 * When a new version is deployed, offer a reload instead of forcing one,
 * so an update can never interrupt a set. (Phase 1 hides this mid-workout.)
 */
export function UpdateBanner() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // Check for a new version every hour while the app is open.
      if (reg) setInterval(() => void reg.update(), 60 * 60 * 1000);
    },
  });
  if (!needRefresh) return null;
  return (
    <div className="pt-safe bg-accent text-black">
      <button className="tap flex w-full items-center justify-between px-4 py-3 text-sm font-semibold" onClick={() => void updateServiceWorker(true)}>
        <span>New version ready</span>
        <span className="rounded-full bg-black/15 px-3 py-1">Reload</span>
      </button>
    </div>
  );
}
