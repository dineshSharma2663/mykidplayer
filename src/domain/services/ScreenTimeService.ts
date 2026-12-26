import { APP_CONFIG } from '../../config/app';
import type { Clock, KeyValueStore } from '../ports';
import { Store } from '../shared/Store';

interface Persisted {
  day: string;
  usedSec: number;
  bonusSec: number;
  limitMin: number;
}

export interface ScreenTimeState extends Persisted {
  ready: boolean;
  remainingSec: number;
  /** True when today's time is used up: playback must stop until a parent unlocks. */
  timesUp: boolean;
  /** True in the last few minutes, to show a gentle warning. */
  warning: boolean;
}

const KEY = 'screenTime';
const SAVE_EVERY_SEC = 15;

/**
 * Daily watch-time limit. Only time a video is actually playing counts (the player
 * calls tick). Resets when the local day changes. Stored on this device only.
 */
export class ScreenTimeService extends Store<ScreenTimeState> {
  private unsaved = 0;

  constructor(
    private readonly storage: KeyValueStore,
    private readonly clock: Clock,
  ) {
    super(ScreenTimeService.derive({ day: '', usedSec: 0, bonusSec: 0, limitMin: APP_CONFIG.defaultDailyLimitMinutes }, false));
  }

  async init(): Promise<void> {
    const saved = await this.storage.get<Persisted>(KEY);
    const base: Persisted = saved ?? { day: this.clock.dayKey(), usedSec: 0, bonusSec: 0, limitMin: APP_CONFIG.defaultDailyLimitMinutes };
    this.apply(this.rollover(base), true);
  }

  /** Called once per second of real playback. */
  tick(seconds = 1): void {
    if (!this.state.ready) return;
    const cur = this.rollover(this.state);
    this.unsaved += seconds;
    this.apply({ ...cur, usedSec: cur.usedSec + seconds }, true);
    if (this.unsaved >= SAVE_EVERY_SEC || this.state.timesUp) void this.flush();
  }

  /** Persist pending seconds (called on pause and when the page is hidden). */
  async flush(): Promise<void> {
    this.unsaved = 0;
    const { day, usedSec, bonusSec, limitMin } = this.state;
    await this.storage.set<Persisted>(KEY, { day, usedSec, bonusSec, limitMin });
  }

  async setLimit(minutes: number): Promise<void> {
    const limitMin = Math.min(APP_CONFIG.limitMaxMinutes, Math.max(APP_CONFIG.limitMinMinutes, Math.round(minutes)));
    this.apply({ ...this.rollover(this.state), limitMin }, true);
    await this.flush();
  }

  async addBonus(minutes: number): Promise<void> {
    const cur = this.rollover(this.state);
    this.apply({ ...cur, bonusSec: cur.bonusSec + minutes * 60 }, true);
    await this.flush();
  }

  async resetToday(): Promise<void> {
    this.apply({ ...this.state, day: this.clock.dayKey(), usedSec: 0, bonusSec: 0 }, true);
    await this.flush();
  }

  /** Re-check the day (e.g. when the app comes back after midnight). */
  refresh(): void {
    if (this.state.ready) this.apply(this.rollover(this.state), true);
  }

  private rollover(p: Persisted): Persisted {
    const today = this.clock.dayKey();
    return p.day === today ? p : { ...p, day: today, usedSec: 0, bonusSec: 0 };
  }

  private apply(p: Persisted, ready: boolean): void {
    this.setState(ScreenTimeService.derive(p, ready));
  }

  private static derive(p: Persisted, ready: boolean): ScreenTimeState {
    const remainingSec = Math.max(0, p.limitMin * 60 + p.bonusSec - p.usedSec);
    return {
      day: p.day,
      usedSec: p.usedSec,
      bonusSec: p.bonusSec,
      limitMin: p.limitMin,
      ready,
      remainingSec,
      timesUp: ready && remainingSec <= 0,
      warning: ready && remainingSec > 0 && remainingSec <= APP_CONFIG.warnWhenMinutesLeft * 60,
    };
  }
}
