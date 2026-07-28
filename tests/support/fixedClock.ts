import type { Clock } from "../../src/domain/shared/clock.js";

export class FixedClock implements Clock {
  private current: Date;

  public constructor(initial: Date) {
    this.current = initial;
  }

  public now(): Date {
    return new Date(this.current);
  }

  public advanceSeconds(seconds: number): void {
    this.current = new Date(this.current.getTime() + seconds * 1000);
  }
}
