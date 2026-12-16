import * as audio from '../audio';
import { settings } from '../settings';
import type { Item, ItemKind } from './item';
import type { Perch } from './perch';

const SECONDS = 1.5;

/** The stack itself is the queue. Only the bottom ingredient is ever in progress. */
export abstract class DrinkMachine implements Perch {
  abstract readonly depth: number;
  abstract readonly outlet: number;
  abstract seatTop(): number;
  abstract seatReach(): number;
  abstract drink(kind: ItemKind): ItemKind | null;
  readonly seatCount = 1;
  working = 0;
  protected current?: Item;
  private quiet?: () => void;

  constructor(public x: number) {}

  seatX(): number { return this.x; }

  accepts(_seat: number, bottom: Item): boolean {
    return this.drink(bottom.kind) !== null;
  }

  catches(_seat: number, x: number, bottom: number): boolean {
    return Math.abs(x - this.x) <= this.seatReach() && bottom >= this.seatTop() - 166 && bottom <= this.seatTop() + 26;
  }

  stop(): void {
    this.quiet?.();
    this.quiet = undefined;
    this.current = undefined;
    this.working = 0;
  }

  resume(item: Item, elapsed: number): void {
    this.stop();
    if (!this.drink(item.kind)) return;
    this.current = item;
    this.working = Math.min(SECONDS, Math.max(0, elapsed));
  }

  advance(item: Item | undefined, dt: number, audible: boolean): ItemKind | null {
    if (item !== this.current) {
      this.stop();
      if (!item || !this.drink(item.kind)) return null;
      this.current = item;
      if (audible) this.quiet = audio.brrr(SECONDS);
    }
    if (!item) return null;
    if (!audible && this.quiet) {
      this.quiet();
      this.quiet = undefined;
    }
    this.working += dt;
    if (this.working + 1e-9 < SECONDS) return null;
    this.stop();
    return this.drink(item.kind);
  }

  /** Visual only. The seat and touch target stay still. */
  get shake(): number {
    if (!this.working || settings.reduceMotion) return 0;
    return 1.8 * Math.sin(this.working * Math.PI * 12) * Math.sin(Math.PI * this.working / SECONDS);
  }
}
