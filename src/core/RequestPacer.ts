export class RequestPacer {
  private nextRequestAt = 0;

  async wait(gapMs: number): Promise<void> {
    if (gapMs <= 0) {
      return;
    }
    const now = Date.now();
    const slot = Math.max(now, this.nextRequestAt);
    this.nextRequestAt = slot + gapMs;
    if (slot > now) {
      await new Promise((resolve) => setTimeout(resolve, slot - now));
    }
  }
}
