import { useSyncExternalStore } from 'react';

interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

let pending: InstallEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

// Registered before React starts: Chrome fires this once, early.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => { event.preventDefault(); pending = event as InstallEvent; notify(); });
  window.addEventListener('appinstalled', () => { pending = null; notify(); });
}

const subscribe = (listener: () => void) => { listeners.add(listener); return () => listeners.delete(listener); };
const state = () => (matchMedia('(display-mode: standalone)').matches ? 'installed' : pending ? 'ready' : 'manual');

export function useInstall() {
  const status = useSyncExternalStore(subscribe, state);
  return {
    status: status as 'installed' | 'ready' | 'manual',
    install: async () => {
      const event = pending;
      if (!event) return;
      await event.prompt();
      if ((await event.userChoice).outcome === 'accepted') pending = null;
      notify();
    },
  };
}
