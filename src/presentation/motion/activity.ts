import { Platform } from 'react-native';

import { Store } from '@/domain/shared/Store';

/** Seconds without a touch, scroll or key press before decorative motion rests. */
export const IDLE_AFTER_MS = 30_000;

/**
 * Tracks whether someone is using the app. After IDLE_AFTER_MS with no input,
 * `idle` turns true so decorative animations can stop; any input wakes them.
 */
class ActivityStore extends Store<{ idle: boolean }> {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private lastPing = 0;

  constructor() {
    super({ idle: false });
    this.arm();
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const opts = { passive: true, capture: true } as const;
      for (const type of ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'scroll', 'keydown']) {
        window.addEventListener(type, this.ping, opts);
      }
    }
  }

  /** Call on any user input. Cheap: re-arms the timer at most every 500 ms. */
  ping = (): void => {
    const now = Date.now();
    if (this.state.idle) this.setState({ idle: false });
    else if (now - this.lastPing < 500) return;
    this.lastPing = now;
    this.arm();
  };

  private arm(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.setState({ idle: true }), IDLE_AFTER_MS);
  }
}

export const activity = new ActivityStore();
