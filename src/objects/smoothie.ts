import { GROUND_Y } from '../config';
import { settings } from '../settings';
import { drawFruit } from './fruit';
import { DrinkMachine } from './drink';

// Keep the mixed colours for cups already in saved farms.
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

export function isSmoothie(kind: string): kind is SmoothieKind {
  return kind in recipes;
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

/** The wheeled blender works through fruit as it rolls. */
export class SmoothieMachine extends DrinkMachine {
  readonly outlet = 144;
  readonly kind = 'smoothie';
  readonly depth = GROUND_Y + 67;
  readonly wheels = [{ dx: -52, r: 24 }, { dx: 52, r: 24 }];
  private turn = 0;
  moveTo(x: number, moved: number): void {
    this.x = x;
    this.turn += moved / this.wheels[0].r;
  }

  seatTop(): number { return this.depth - 142; }
  seatReach(): number { return 68; }

  drink(kind: string): SmoothieKind | null {
    if (kind === 'apple') return 'appleShake';
    if (kind === 'pear') return 'pearShake';
    if (kind === 'plum') return 'plumShake';
    return null;
  }

  hits(x: number, y: number): boolean {
    const dx = x - this.x;
    const dy = y - this.seatTop();
    if (dy >= 0) return Math.abs(dx) <= 86 && y <= this.depth + 8;
    return dy >= -166 && dx >= -74 && dx <= 104;
  }

  draw(ctx: CanvasRenderingContext2D, empty: boolean): void {
    ctx.save();
    ctx.translate(this.x + this.shake, this.seatTop());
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
    // A smiling badge where the manual start button used to be.
    dot(ctx, '#fff2ce', 0, 48, 32);
    for (const dx of [-11, 11]) dot(ctx, '#405965', dx, 43, 3.5);
    ctx.strokeStyle = '#405965';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 50, 10, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
    if (this.working && !settings.reduceMotion) {
      for (let i = 0; i < 5; i++) {
        const rise = (this.working * 0.8 + i / 5) % 1;
        ctx.globalAlpha = Math.sin(rise * Math.PI) * 0.75;
        dot(ctx, '#69bdb9', i % 2 ? -38 : 38, -12 - 108 * rise, 3 + i % 3);
      }
    }
    ctx.restore();
  }
}
