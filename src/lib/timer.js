/** Pausable stopwatch. `onTick(ms)` fires a few times per second while running. */
export class Timer {
  #startedAt = 0;
  #base = 0;
  #interval = 0;

  constructor(onTick) {
    this.onTick = onTick;
  }

  get running() {
    return this.#interval !== 0;
  }

  get elapsed() {
    return this.#base + (this.running ? performance.now() - this.#startedAt : 0);
  }

  start() {
    if (this.running) return;
    this.#startedAt = performance.now();
    this.#interval = setInterval(() => this.onTick?.(this.elapsed), 250);
    this.onTick?.(this.elapsed);
  }

  stop() {
    if (!this.running) return;
    this.#base = this.elapsed;
    clearInterval(this.#interval);
    this.#interval = 0;
    this.onTick?.(this.#base);
  }

  reset(ms = 0) {
    this.stop();
    this.#base = ms;
    this.onTick?.(ms);
  }
}

/** 83000 -> "1:23", 3723000 -> "1:02:03" */
export function formatTime(ms) {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}
