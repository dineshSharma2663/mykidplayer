import * as Crypto from 'expo-crypto';

import type { Hasher } from '@/domain/ports';

export class ExpoHasher implements Hasher {
  sha256(text: string): Promise<string> {
    return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text);
  }

  randomSalt(): string {
    return Array.from(Crypto.getRandomBytes(16), (b) => b.toString(16).padStart(2, '0')).join('');
  }
}
