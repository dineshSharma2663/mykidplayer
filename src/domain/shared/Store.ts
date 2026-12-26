/**
 * Minimal observable state holder. Services extend it; React reads it through
 * useSyncExternalStore (see presentation/hooks/useStore). No framework dependency.
 */
export class Store<S extends object> {
  private listeners = new Set<() => void>();

  constructor(protected state: S) {}

  getSnapshot = (): S => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  protected setState(patch: Partial<S>): void {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l());
  }
}
