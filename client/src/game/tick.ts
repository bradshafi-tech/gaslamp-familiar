/** RS-style global tick clock (~0.6s). */

export const TICK_MS = 600;

export type TickFn = (tick: number) => void;

export class TickClock {
  tick = 0;
  private acc = 0;
  private listeners = new Set<TickFn>();
  private fracListeners = new Set<(now: number) => void>();
  private running = false;

  onTick(fn: TickFn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Fires every frame with fractional tick time (for 2.5-tick waits, etc.). */
  onFrac(fn: (now: number) => void) {
    this.fracListeners.add(fn);
    return () => this.fracListeners.delete(fn);
  }

  /** Current tick + progress through the in-progress tick (e.g. 12.5). */
  now(): number {
    return this.tick + this.acc / TICK_MS;
  }

  /** Call from rAF with dt seconds. */
  update(dt: number) {
    if (!this.running) return;
    this.acc += dt * 1000;
    while (this.acc >= TICK_MS) {
      this.acc -= TICK_MS;
      this.tick += 1;
      for (const fn of this.listeners) fn(this.tick);
    }
    const now = this.now();
    for (const fn of this.fracListeners) fn(now);
  }

  start() {
    this.running = true;
  }

  stop() {
    this.running = false;
  }
}

export type ScheduledAction = {
  id: string;
  /** Absolute tick when it fires. */
  dueTick: number;
  /** Ticks this action was scheduled for. */
  span: number;
  kind: string;
  payload?: unknown;
  onFire: () => void;
};

export class ActionScheduler {
  private queue: ScheduledAction[] = [];
  private seq = 0;

  constructor(private clock: TickClock) {
    // Integer ticks cover whole-tick schedules; frac covers half-ticks (e.g. smelt 2.5).
    clock.onTick((t) => this.flush(t));
    clock.onFrac((now) => this.flush(now));
  }

  /** Schedule after N ticks from now (fractional OK). ticks <= 0 fires immediately. */
  after(ticks: number, kind: string, onFire: () => void, payload?: unknown): string {
    const id = `act_${++this.seq}`;
    if (ticks <= 0) {
      try {
        onFire();
      } catch (e) {
        console.error(e);
      }
      return id;
    }
    const span = Math.max(0.01, ticks);
    const dueTick = this.clock.now() + span;
    this.queue.push({ id, dueTick, span, kind, onFire, payload });
    return id;
  }

  /** 0 at the start of the wait, 1 as it fires. Null when nothing of that kind is queued. */
  progress(kind: string): { left: number; total: number; ratio: number } | null {
    const action = this.queue.find((a) => a.kind === kind);
    if (!action) return null;
    const left = Math.max(0, action.dueTick - this.clock.now());
    const ratio = 1 - left / action.span;
    return { left, total: action.span, ratio: Math.max(0, Math.min(1, ratio)) };
  }

  cancel(id: string) {
    this.queue = this.queue.filter((a) => a.id !== id);
  }

  cancelKind(kind: string) {
    this.queue = this.queue.filter((a) => a.kind !== kind);
  }

  /** Cancel every action whose kind starts with `prefix` (e.g. multi-combat enemy swings). */
  cancelKindPrefix(prefix: string) {
    this.queue = this.queue.filter((a) => !a.kind.startsWith(prefix));
  }

  hasKind(kind: string) {
    return this.queue.some((a) => a.kind === kind);
  }

  hasKindPrefix(prefix: string) {
    return this.queue.some((a) => a.kind.startsWith(prefix));
  }

  private flush(tick: number) {
    const due = this.queue.filter((a) => a.dueTick <= tick);
    this.queue = this.queue.filter((a) => a.dueTick > tick);
    for (const a of due) {
      try {
        a.onFire();
      } catch (e) {
        console.error(e);
      }
    }
  }
}
