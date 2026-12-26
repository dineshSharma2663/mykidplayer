import AsyncStorage from '@react-native-async-storage/async-storage';

import type { KeyValueStore } from '@/domain/ports';

/** Device storage (localStorage on the web, native storage in the apps). */
export class AsyncStorageKeyValueStore implements KeyValueStore {
  constructor(private readonly prefix: string) {}

  async get<T>(key: string): Promise<T | null> {
    try {
      const raw = await AsyncStorage.getItem(this.prefix + key);
      return raw == null ? null : (JSON.parse(raw) as T);
    } catch {
      return null;
    }
  }

  async set<T>(key: string, value: T): Promise<void> {
    await AsyncStorage.setItem(this.prefix + key, JSON.stringify(value));
  }

  async remove(key: string): Promise<void> {
    await AsyncStorage.removeItem(this.prefix + key);
  }
}
