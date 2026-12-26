import type { FileGateway } from '@/domain/ports';

/** Browser file picker and download. */
export class PlatformFileGateway implements FileGateway {
  pick(accept: string[]): Promise<ArrayBuffer | null> {
    return new Promise((resolve, reject) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = accept.join(',');
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) return resolve(null);
        file.arrayBuffer().then(resolve, reject);
      };
      // "cancel" fires in modern browsers when the picker is closed without a file.
      input.addEventListener('cancel', () => resolve(null));
      input.click();
    });
  }

  async save(data: Blob | ArrayBuffer, fileName: string, mimeType: string): Promise<void> {
    const blob = data instanceof Blob ? data : new Blob([data], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
}
