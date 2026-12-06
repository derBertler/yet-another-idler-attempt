export class Action {
  private startTime = 0;
  private isRunning = false;
  private progress = 0;

  readonly duration: number;
  readonly id?: string;
  private readonly onComplete: () => void;

  constructor(duration: number, onComplete: () => void, id?: string) {
    this.duration = duration;
    this.onComplete = onComplete;
    this.id = id;
  }

  start(now: number) {
    this.startTime = now;
    this.progress = 0;
    this.isRunning = true;
  }

  update(currentTime: number) {
    if (!this.isRunning) return;

    const elapsed = currentTime - this.startTime;
    this.progress = Math.min(elapsed / this.duration, 1);

    if (this.progress >= 1) {
      this.isRunning = false;
      this.onComplete();
    }
  }

  isActive() {
    return this.isRunning;
  }

  getProgress() {
    return this.progress;
  }
}
