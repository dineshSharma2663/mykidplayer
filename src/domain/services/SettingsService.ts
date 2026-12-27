import { DEFAULT_SETTINGS, type AppSettings } from '../entities/Settings';
import type { KeyValueStore } from '../ports';
import { Store } from '../shared/Store';

const KEY = 'settings';

export class SettingsService extends Store<AppSettings & { ready: boolean }> {
  constructor(private readonly storage: KeyValueStore) {
    super({ ...DEFAULT_SETTINGS, ready: false });
  }

  async init(): Promise<void> {
    const saved = await this.storage.get<Partial<AppSettings>>(KEY);
    this.setState({ ...DEFAULT_SETTINGS, ...saved, ready: true });
  }

  async update(patch: Partial<AppSettings>): Promise<void> {
    this.setState(patch);
    const { themeId, darkMode, calmMode, voiceAccent } = this.state;
    await this.storage.set<AppSettings>(KEY, { themeId, darkMode, calmMode, voiceAccent });
  }
}
