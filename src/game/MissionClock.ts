export interface ClockState {
  readonly remainingMs: number;
  readonly elapsedMs: number;
}

export class MissionClock {
  public remainingMs: number;
  public elapsedMs = 0;

  public constructor(startingMs: number, state?: ClockState) {
    if (!Number.isFinite(startingMs) || startingMs <= 0) throw new Error('Invalid mission starting time');
    this.remainingMs = state?.remainingMs ?? startingMs;
    this.elapsedMs = state?.elapsedMs ?? 0;
    if (!Number.isFinite(this.remainingMs) || this.remainingMs < 0
      || !Number.isFinite(this.elapsedMs) || this.elapsedMs < 0) throw new Error('Invalid clock state');
  }

  public get isCritical(): boolean {
    return this.remainingMs <= 15000;
  }

  public get isExpired(): boolean {
    return this.remainingMs === 0;
  }

  public update(delta: number, active: boolean): void {
    if (!Number.isFinite(delta) || delta < 0) throw new Error('Invalid clock delta');
    if (!active) return;
    const elapsed = Math.min(delta, this.remainingMs);
    this.remainingMs -= elapsed;
    this.elapsedMs += elapsed;
  }

  public addBonus(milliseconds: number): void {
    if (!Number.isFinite(milliseconds) || milliseconds <= 0 || this.isExpired) {
      throw new Error('Invalid time bonus or expired mission');
    }
    this.remainingMs += milliseconds;
  }

  public snapshot(): ClockState {
    return { remainingMs: this.remainingMs, elapsedMs: this.elapsedMs };
  }
}
