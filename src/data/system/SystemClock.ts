import type { Clock } from '@/domain/ports';

export class SystemClock implements Clock {
  now(): number {
    return Date.now();
  }

  dayKey(): string {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
}
