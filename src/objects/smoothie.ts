import { GROUND_Y } from '../config';
import { settings } from '../settings';
import type { FoodKind, ItemKind } from './item';
import { drawFruit, FRUIT } from './fruit';
import { DrinkMachine } from './drink';

// Keep the mixed colours for cups already in saved farms.
const recipes = {
  appleShake: '#ef867d',
  pearShake: '#c4ce63',
  plumShake: '#ac88ce',
  creamShake: '#f6d984',
  biscuitShake: '#dca46c',
  greenShake: '#97cc78',
  applePearShake: '#f5ad60',
  applePlumShake: '#dc749e',
  pearPlumShake: '#8e9ddd',
  orchardShake: '#ed91b8',
};
export type SmoothieKind = keyof typeof recipes;

// Summer foods only. A finished cup can't feed back into the blender.
interface Blend {
  cup: SmoothieKind;
  bits: string[];
}

const blends: Partial<Record<FoodKind, Blend>> = {
  apple: { cup: 'appleShake', bits: [FRUIT.apple.color, '#fff0bd'] },
  pear: { cup: 'pearShake', bits: [FRUIT.pear.color, '#fff5cb'] },
  plum: { cup: 'plumShake', bits: [FRUIT.plum.color, FRUIT.plum.shine] },
  egg: { cup: 'creamShake', bits: ['#ffca35', '#ffffff'] },
  cake: { cup: 'orchardShake', bits: ['#f3c8d4', '#fff4ef', '#e8645f'] },
  cookie: { cup: 'biscuitShake', bits: ['#d9a066', '#7a4a35'] },
  sandwich: { cup: 'greenShake', bits: ['#f0d9a7', '#86c26a', '#e8665c'] },
  corndog: { cup: 'biscuitShake', bits: ['#e3a54b', '#f2d06b'] },
  carrot: { cup: 'applePearShake', bits: ['#f58a39', '#ffbc68'] },
  tomato: { cup: 'appleShake', bits: ['#e75446', '#ffad87'] },
  cabbage: { cup: 'greenShake', bits: ['#66ad52', '#d2ee9c'] },
  corn: { cup: 'creamShake', bits: ['#ffbf35', '#fff195'] },
  popcorn: { cup: 'creamShake', bits: ['#fff8dd', '#efbe53'] },
  flour: { cup: 'creamShake', bits: ['#fffdf3', '#f4e4c6'] },
  tortilla: { cup: 'biscuitShake', bits: ['#ffe2a0', '#c1864d'] },
  pie: { cup: 'biscuitShake', bits: ['#efb65c', '#ce695e'] },
  hay: { cup: 'creamShake', bits: ['#e5b348', '#ffe28b'] },
};

function blend(kind: ItemKind): Blend | undefined {
  return kind in blends ? blends[kind as FoodKind] : undefined;
}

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
  ctx.save();
  ctx.lineCap = 'round';
  // Clear, tapered walls with a little air above the drink.
  ctx.beginPath();
  ctx.moveTo(-27, -29);
  ctx.lineTo(-21, 29);
  ctx.quadraticCurveTo(-20, 35, -15, 35);
  ctx.lineTo(15, 35);
  ctx.quadraticCurveTo(20, 35, 21, 29);
  ctx.lineTo(27, -29);
  ctx.closePath();
  ctx.fillStyle = '#e6ffff66';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#f1ffff';
  ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = recipes[kind] + 'eb';
  ctx.fillRect(-27, -18, 54, 51);
  box(ctx, '#ffffff70', -26, -20, 52, 5, 2);
  dot(ctx, '#ffffff80', 8, 9, 3);
  dot(ctx, '#ffffff80', 13, 2, 2);
  ctx.restore();

  ctx.strokeStyle = '#438f89';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(12, -18);
  ctx.lineTo(23, -43);
  ctx.lineTo(32, -46);
  ctx.stroke();
  box(ctx, '#e1faf9dc', -27, -36, 54, 9, 4);
  box(ctx, '#a4cece', -31, -31, 62, 6, 3);
  box(ctx, '#ffffff', -30, -32, 60, 4, 2);
  ctx.strokeStyle = '#ffffffab';
  ctx.beginPath();
  ctx.moveTo(-18, -12);
  ctx.lineTo(-15, 14);
  ctx.stroke();
  ctx.restore();
}

/** The wheeled blender works through food as it rolls. */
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

  private get jugBase(): number { return this.depth - 142; }
  seatTop(): number { return this.jugBase - 158; }
  seatReach(): number { return 68; }

  // A drop anywhere over the glass still snaps up onto the rim.
  catches(_seat: number, x: number, bottom: number): boolean {
    return Math.abs(x - this.x) <= this.seatReach() && bottom >= this.seatTop() - 90 && bottom <= this.jugBase + 26;
  }

  drink(kind: ItemKind): SmoothieKind | null {
    return blend(kind)?.cup ?? null;
  }

  private drawBlend(ctx: CanvasRenderingContext2D, { cup, bits }: Blend): void {
    box(ctx, recipes[cup] + 'ad', -51, -105, 102, 101, 14);
    // Two small rings of pieces turn together, keeping clear of the glass.
    const turn = settings.reduceMotion ? 0 : this.working * 4;
    for (let i = 0; i < 9; i++) {
      const outer = i < 6;
      const angle = turn + (outer ? i / 6 : i / 3) * Math.PI * 2;
      ctx.save();
      ctx.translate(Math.cos(angle) * (outer ? 34 : 14), -55 + Math.sin(angle) * (outer ? 36 : 15));
      ctx.rotate(angle + i);
      box(ctx, bits[i % bits.length], -6, -5, 12, 10, 4);
      ctx.restore();
    }
  }

  hits(x: number, y: number): boolean {
    const dx = x - this.x;
    const dy = y - this.jugBase;
    if (dy >= 0) return Math.abs(dx) <= 86 && y <= this.depth + 8;
    return dy >= -166 && dx >= -74 && dx <= 104;
  }

  draw(ctx: CanvasRenderingContext2D, empty: boolean): void {
    ctx.save();
    ctx.translate(this.x + this.shake, this.jugBase);
    // Handle, glass, spout and a broad open rim.
    ctx.strokeStyle = '#77b9b1';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.roundRect(34, -122, 57, 84, 20);
    ctx.stroke();
    box(ctx, '#a3d8d6', -58, -150, 116, 154, 19);
    box(ctx, '#e1f4ef', -51, -148, 102, 144, 15);
    const active = this.current && blend(this.current.kind);
    if (active) this.drawBlend(ctx, active);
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
      ctx.translate(dx, this.depth - this.jugBase - r);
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
    ctx.restore();
  }
}
