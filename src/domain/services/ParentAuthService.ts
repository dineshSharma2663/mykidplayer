import { APP_CONFIG } from '../../config/app';
import type { Clock, Hasher, KeyValueStore } from '../ports';
import { Store } from '../shared/Store';

interface StoredPin {
  salt: string;
  hash: string;
}

export interface ParentAuthState {
  unlocked: boolean;
  /** True while the default PIN is in use: the parent must choose their own. */
  mustChangePin: boolean;
  failedAttempts: number;
  lockedUntil: number;
}

export type VerifyResult = 'ok' | 'wrong' | 'locked';

const PIN_KEY = 'parent.pin';

/**
 * Parent PIN. Only a salted hash is stored. This protects settings on this device
 * from young children; it is not a security boundary against a determined user.
 */
export class ParentAuthService extends Store<ParentAuthState> {
  constructor(
    private readonly storage: KeyValueStore,
    private readonly hasher: Hasher,
    private readonly clock: Clock,
  ) {
    super({ unlocked: false, mustChangePin: false, failedAttempts: 0, lockedUntil: 0 });
  }

  secondsLocked(): number {
    return Math.max(0, Math.ceil((this.state.lockedUntil - this.clock.now()) / 1000));
  }

  /** Checks a PIN without unlocking the Parent Zone (used by the "time's up" screen too). */
  async verify(pin: string): Promise<VerifyResult> {
    if (this.secondsLocked() > 0) return 'locked';
    const stored = await this.storage.get<StoredPin>(PIN_KEY);
    const ok = stored ? (await this.hasher.sha256(stored.salt + pin)) === stored.hash : pin === APP_CONFIG.defaultPin;
    if (ok) {
      this.setState({ failedAttempts: 0, lockedUntil: 0, mustChangePin: !stored });
      return 'ok';
    }
    const failed = this.state.failedAttempts + 1;
    const lock = failed >= APP_CONFIG.maxPinAttempts;
    this.setState({
      failedAttempts: lock ? 0 : failed,
      lockedUntil: lock ? this.clock.now() + APP_CONFIG.pinLockoutSeconds * 1000 : 0,
    });
    return lock ? 'locked' : 'wrong';
  }

  async unlock(pin: string): Promise<VerifyResult> {
    const r = await this.verify(pin);
    if (r === 'ok') this.setState({ unlocked: true });
    return r;
  }

  lock(): void {
    this.setState({ unlocked: false });
  }

  async changePin(newPin: string): Promise<void> {
    const salt = this.hasher.randomSalt();
    await this.storage.set<StoredPin>(PIN_KEY, { salt, hash: await this.hasher.sha256(salt + newPin) });
    this.setState({ mustChangePin: false });
  }

  /** "Forgot PIN": go back to the default PIN; the parent must set a new one after entering it. */
  async resetToDefault(): Promise<void> {
    await this.storage.remove(PIN_KEY);
    this.setState({ unlocked: false, mustChangePin: true, failedAttempts: 0, lockedUntil: 0 });
  }
}
