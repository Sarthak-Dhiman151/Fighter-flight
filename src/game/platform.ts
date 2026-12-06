import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Preferences } from '@capacitor/preferences';
import { StatusBar, Style } from '@capacitor/status-bar';

export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export async function initNativeShell(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await StatusBar.setStyle({ style: Style.Dark });
  } catch {
    // Supported subset varies across Android versions.
  }
  try {
    await StatusBar.setOverlaysWebView({ overlay: true });
  } catch {
    // Android 15+ enforces edge-to-edge automatically.
  }
  try {
    await StatusBar.hide();
  } catch {
    // Ignore if already hidden.
  }
}

export const nativeStorage = {
  async read(key: string): Promise<string | null> {
    if (!isNativeApp()) return null;
    try {
      const { value } = await Preferences.get({ key });
      return value;
    } catch {
      return null;
    }
  },
  async write(key: string, value: string): Promise<void> {
    if (!isNativeApp()) return;
    try {
      await Preferences.set({ key, value });
    } catch {
      // Fallback remains in localStorage.
    }
  },
};

export interface LifecycleHandlers {
  onBack: () => boolean; // return true if consumed, false to exit app
  onBackground: () => void;
  onForeground: () => void;
}

export function registerNativeLifecycle(handlers: LifecycleHandlers): () => void {
  if (!isNativeApp()) return () => undefined;

  let disposed = false;
  const cleanups: Array<() => void> = [];

  void CapApp.addListener('backButton', () => {
    const handled = handlers.onBack();
    if (!handled) {
      void CapApp.exitApp().catch(() => undefined);
    }
  })
    .then((handle) => {
      if (disposed) void handle.remove();
      else cleanups.push(() => void handle.remove());
    })
    .catch(() => undefined);

  void CapApp.addListener('appStateChange', ({ isActive }) => {
    if (isActive) {
      void StatusBar.hide().catch(() => undefined);
      handlers.onForeground();
    } else {
      handlers.onBackground();
    }
  })
    .then((handle) => {
      if (disposed) void handle.remove();
      else cleanups.push(() => void handle.remove());
    })
    .catch(() => undefined);

  return () => {
    disposed = true;
    for (const fn of cleanups) fn();
  };
}

class HapticsController {
  enabled = true;
  private lastPulse = new Map<string, number>();

  private allow(key: string, cooldownMs: number): boolean {
    if (!this.enabled) return false;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.lastPulse.get(key) ?? -Infinity;
    if (now - prev < cooldownMs) return false;
    this.lastPulse.set(key, now);
    return true;
  }

  private webVibrate(ms: number | number[]) {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(ms);
      } catch {
        // Ignore blocked vibration before user gesture.
      }
    }
  }

  ui() {
    if (!this.allow('ui', 45)) return;
    if (isNativeApp()) {
      void Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
    } else {
      this.webVibrate(8);
    }
  }

  coin() {
    if (!this.allow('coin', 90)) return;
    if (isNativeApp()) {
      void Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
    } else {
      this.webVibrate(10);
    }
  }

  nearMiss() {
    if (!this.allow('nearMiss', 280)) return;
    if (isNativeApp()) {
      void Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
    } else {
      this.webVibrate(12);
    }
  }

  flare() {
    if (!this.allow('flare', 180)) return;
    if (isNativeApp()) {
      void Haptics.impact({ style: ImpactStyle.Medium }).catch(() => undefined);
    } else {
      this.webVibrate(20);
    }
  }

  ability() {
    if (!this.allow('ability', 180)) return;
    if (isNativeApp()) {
      void Haptics.impact({ style: ImpactStyle.Medium }).catch(() => undefined);
    } else {
      this.webVibrate([18, 30, 24]);
    }
  }

  chain() {
    if (!this.allow('chain', 260)) return;
    if (isNativeApp()) {
      void Haptics.notification({ type: NotificationType.Success }).catch(() => undefined);
    } else {
      this.webVibrate([14, 24, 20]);
    }
  }

  hit() {
    if (!this.allow('hit', 160)) return;
    if (isNativeApp()) {
      void Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => undefined);
    } else {
      this.webVibrate(45);
    }
  }

  explosion() {
    if (!this.allow('explosion', 400)) return;
    if (isNativeApp()) {
      void Haptics.notification({ type: NotificationType.Error }).catch(() => undefined);
    } else {
      this.webVibrate([50, 40, 80]);
    }
  }
}

export const haptics = new HapticsController();
