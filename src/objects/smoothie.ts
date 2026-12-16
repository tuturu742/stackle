import { GROUND_Y } from '../config';
import { settings } from '../settings';
import { drawFruit } from './fruit';
import type { Item } from './item';
import type { Perch } from './perch';

// A recipe depends only on the kinds of fruit, never their order or number.
// Each drink is an ordinary food item, so it travels and saves like a pie.
const recipes = {
  appleShake: '#ef867d',
  pearShake: '#c4ce63',
  plumShake: '#ac88ce',
  applePearShake: '#f5ad60',
  applePlumShake: '#dc749e',
  pearPlumShake: '#8e9ddd',
  orchardShake: '#ed91b8',
};
export type SmoothieKind = keyof typeof recipes;

export function isSmoothieFruit(kind: string): kind is 'apple' | 'pear' | 'plum' {
  return kind === 'apple' || kind === 'pear' || kind === 'plum';
}

function recipe(fruits: Set<string>): SmoothieKind {
  if (fruits.has('apple')) {
    if (fruits.has('pear')) return fruits.has('plum') ? 'orchardShake' : 'applePearShake';
    return fruits.has('plum') ? 'applePlumShake' : 'appleShake';
  }
  if (fruits.has('pear')) return fruits.has('plum') ? 'pearPlumShake' : 'pearShake';
  return 'plumShake';
}

function box(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number, r: number): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function dot(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, r: number): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** A lidded tumbler. The straw sits to the side of the stacking surface. */
export function drawSmoothie(ctx: CanvasRenderingContext2D, kind: SmoothieKind): void {
  ctx.strokeStyle = '#438f89';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(15, -29);
  ctx.lineTo(22, -43);
  ctx.lineTo(32, -46);
  ctx.stroke();
  box(ctx, '#fff6db', -28, -32, 56, 68, 11);
  box(ctx, recipes[kind], -24, -23, 48, 55, 8);
  box(ctx, '#fffbef', -31, -36, 62, 10, 5);
  box(ctx, '#ffffff70', -19, -17, 5, 22, 3);
  dot(ctx, '#fffbef', 1, 6, 13);
  ctx.fillStyle = recipes[kind];
  ctx.beginPath();
  ctx.moveTo(1, -3);
  ctx.bezierCurveTo(-20, 20, 22, 20, 1, -3);
  ctx.fill();
}

/** Fruit waits in the open jug until the button is tapped. No automatic cycle. */
export class SmoothieMachine implements Perch {
  readonly kind = 'smoothie';
  readonly depth = GROUND_Y + 67;
  readonly wheels = [{ dx: -52, r: 24 }, { dx: 52, r: 24 }];
  private turn = 0;
  readonly seatCount = 1;
  private press = 0;
  private fizz = 0;
  private color = '';

  constructor(public x: number) {}

  moveTo(x: number, moved: number): void {
    this.x = x;
    this.turn += moved / this.wheels[0].r;
  }

  seatX(): number { return this.x; }
  seatTop(): number { return this.depth - 142; }
  seatReach(): number { return 68; }

  accepts(_seat: number, bottom: Item): boolean {
    return isSmoothieFruit(bottom.kind);
  }

  catches(_seat: number, x: number, bottom: number): boolean {
    return Math.abs(x - this.x) <= this.seatReach() && bottom >= this.seatTop() - 166 && bottom <= this.seatTop() + 26;
  }

  hits(x: number, y: number): boolean {
    const dx = x - this.x;
    const dy = y - this.seatTop();
    if (dy >= 0) return Math.abs(dx) <= 86 && y <= this.depth + 8;
    return dy >= -166 && dx >= -74 && dx <= 104;
  }

  buttonAt(x: number, y: number): boolean {
    return Math.abs(x - this.x) <= 52 && Math.abs(y - this.seatTop() - 47) <= 47;
  }

  /** Only the consecutive fruit at the bottom goes into the drink. */
  blend(items: Item[]): { count: number; kind: SmoothieKind } | null {
    this.press = 1;
    const fruits = new Set<string>();
    let count = 0;
    for (const item of items) {
      if (!isSmoothieFruit(item.kind)) break;
      fruits.add(item.kind);
      count++;
    }
    if (!count) return null;
    const kind = recipe(fruits);
    this.color = recipes[kind];
    this.fizz = 1;
    return { count, kind };
  }

  update(dt: number): void {
    this.press = Math.max(0, this.press - dt * 4);
    this.fizz = Math.max(0, this.fizz - dt * 1.3);
  }

  draw(ctx: CanvasRenderingContext2D, empty: boolean): void {
    ctx.save();
    ctx.translate(this.x, this.seatTop());
    // Handle, glass, spout and a broad open rim.
    ctx.strokeStyle = '#77b9b1';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.roundRect(34, -122, 57, 84, 20);
    ctx.stroke();
    box(ctx, '#a3d8d6', -58, -150, 116, 154, 19);
    box(ctx, '#e1f4ef', -51, -148, 102, 144, 15);
    box(ctx, '#ffffff', -44, -128, 7, 74, 4);
    for (let i = 0; i < 4; i++) box(ctx, '#acd6d7', 32, -119 + i * 27, 14, 4, 2);
    ctx.fillStyle = '#a3d8d6';
    ctx.beginPath();
    ctx.moveTo(-78, -153);
    ctx.lineTo(-54, -124);
    ctx.lineTo(-54, -153);
    ctx.fill();
    box(ctx, '#85c5c6', -78, -158, 143, 13, 6);
    box(ctx, '#f4fffa', -54, -157, 110, 5, 3);
    if (empty) {
      // A printed fruit picture suggests what fits without adding instructions.
      drawFruit(ctx, 'pear', 0, -72, 0, 0.82, 0.82, 0.48);
    }
    // The hubs turn only while the cart is being pulled.
    box(ctx, '#367e79', -79, 86, 158, 19, 9);
    for (const { dx, r } of this.wheels) {
      ctx.save();
      ctx.translate(dx, this.depth - this.seatTop() - r);
      if (!settings.reduceMotion) ctx.rotate(this.turn);
      dot(ctx, '#405965', 0, 0, r);
      dot(ctx, '#ffdda1', 0, 0, r - 7);
      dot(ctx, '#d88559', 0, 0, 7);
      dot(ctx, '#fff8dc', 0, -12, 3);
      ctx.restore();
    }
    box(ctx, '#4ba69b', -78, 3, 156, 92, 26);
    box(ctx, '#387f7e', -64, -4, 128, 14, 7);
    const y = 47 + (settings.reduceMotion ? 0 : 5 * Math.sin(this.press * Math.PI));
    dot(ctx, '#367e79', 0, 52, 36);
    dot(ctx, '#fff2ce', 0, y, 34);
    dot(ctx, '#ef8568', 0, y, 27);
    ctx.fillStyle = '#fff7de';
    ctx.beginPath();
    ctx.moveTo(-7, y - 14);
    ctx.lineTo(14, y);
    ctx.lineTo(-7, y + 14);
    ctx.fill();
    if (this.fizz > 0 && !settings.reduceMotion && !empty) {
      ctx.globalAlpha = Math.sin(this.fizz * Math.PI) * 0.8;
      for (let i = 0; i < 5; i++) {
        dot(ctx, this.color, (i % 2 ? -1 : 1) * (33 + i * 2), -80 + 60 * this.fizz - i * 11, 4 + i % 3);
      }
    }
    ctx.restore();
  }
}
