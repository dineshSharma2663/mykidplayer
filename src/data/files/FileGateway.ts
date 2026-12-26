import type { FileGateway } from '@/domain/ports';

/**
 * Android/iOS version. To be built with expo-document-picker (pick) and
 * expo-sharing / expo-file-system (save) when the apps are made.
 */
export class PlatformFileGateway implements FileGateway {
  async pick(): Promise<ArrayBuffer | null> {
    throw new Error('Importing a sheet is available on the website for now.');
  }

  async save(): Promise<void> {
    throw new Error('Downloading the sheet is available on the website for now.');
  }
}
