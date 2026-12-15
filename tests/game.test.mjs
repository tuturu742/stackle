import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm, copyFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { before, after, test } from 'node:test';
import { chromium } from 'playwright';
import { build, createServer, preview } from 'vite';

const host = '127.0.0.1';
let browser, server;
before(async () => {
  browser = await chromium.launch();
  server = await createServer({ server: { host, hmr: false }, logLevel: 'error' });
  await server.listen();
});
after(async () => {
  await browser?.close();
  await server?.close();
});

async function open(t, site = server) {
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  t.after(() => page.close());
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  t.after(() => assert.deepEqual(errors, []));
  await page.goto(site.resolvedUrls.local[0]);
  if (site === server) await page.waitForFunction(() => window.enterLevel);
  return page;
}

test('two fingers cannot drag the same candle, but can split a carried tower', async (t) => {
  const page = await open(t);
  const result = await page.evaluate(() => {
    enterLevel('winter');
    game.setCamera(3500);
    const tower = game.standOnGround(['candleRed', 'icecube'], 3900, 690);
    const x = 400 * game.scale;
    const y = (tower.shown()[0].y - game.camY) * game.scale;
    game.pointerDown(1, x, y);
    game.pointerDown(2, x, y);
    game.pointerMove(1, x - 100, y);
    game.pointerMove(2, x + 100, y);
    game.step();
    const count = game.holds.size;
    game.pointerUp(2);
    const state = tower.state;
    const top = tower.shown()[1];
    game.pointerDown(3, (top.x - game.camX) * game.scale, (top.y - game.camY) * game.scale);
    return [count, state, tower.items.length, game.holds.get(3)?.stack.items[0].kind];
  });
  assert.deepEqual(result, [1, 'held', 1, 'icecube']);
});

test('release uses the last move or the lift coordinates between frames', async (t) => {
  const page = await open(t);
  for (const move of [true, false]) {
    const distance = await page.evaluate((move) => {
      enterLevel('autumn');
      const stack = game.stacks.find((s) => s.items[0].kind === 'squirrel');
      const start = stack.x;
      const x = (start - game.camX) * game.scale;
      const y = (stack.shown()[0].y - game.camY) * game.scale;
      game.pointerDown(1, x, y);
      if (move) {
        game.pointerMove(1, x + 160, y);
        game.pointerUp(1);
      } else game.pointerUp(1, x + 160, y);
      const dx = (stack.x - start) * game.scale;
      leaveLevel();
      return dx;
    }, move);
    assert.ok(Math.abs(distance - 160) < 0.01);
  }
});

test('a tower makes a bigger splash and stops sinking at the animal', async (t) => {
  const page = await open(t);
  const result = await page.evaluate(() => {
    enterLevel('summer');
    const pond = game.puddles[0];
    const stack = game.standOnGround(['apple', 'pear', 'hen', 'apple'], pond.x, pond.surfaceY);
    game.intoSink(stack, pond);
    for (let i = 0; i < 65; i++) game.step();
    return [pond.ripples.map((r) => r.size), stack.floatingIn === pond, stack.items.map((i) => i.kind)];
  });
  assert.deepEqual(result, [[1.25, 1, 1], true, ['hen', 'apple']]);
});

test('changed scenes round-trip, legacy saves load, leaving resets the season', async (t) => {
  const page = await open(t);
  for (const id of ['winter', 'spring', 'summer', 'autumn']) {
    const [saved, restored, fresh, initial] = await page.evaluate((id) => {
      enterLevel(id);
      const initial = game.snapshot();
      for (const fire of game.fires) fire.toggle();
      for (const tent of game.tents) tent.toggle();
      for (const house of game.houses) {
        house.toggleLamp(0);
        house.toggleSmoke();
        house.toggleBulb(1);
      }
      for (const p of game.picnics) p.toggle(0);
      for (const s of game.lightStrings) s.on[1] = false;
      for (const l of game.lamps) l.toggle();
      for (const p of game.pines) p.toggleLights();
      for (const s of game.stalls) s.toggleLights();
      for (const supply of game.supplies) supply.up = 0.4;
      for (const field of game.cornfields) field.pick(field.cobs[0]);
      for (const barn of game.barns) barn.takeHay(barn.hay[0]);
      for (const hunt of game.eggHunts) {
        hunt.take(0);
        hunt.update(9, true, () => true);
        hunt.take(1);
        hunt.update(3, true, () => true);
      }
      const stack = game.standOnGround(['hen', 'candleBlue'], 600, 690);
      stack.items[0].muddy = 0.7;
      stack.items[0].meals = 2;
      stack.items[1].lit = false;
      const saved = game.snapshot();
      leaveLevel();
      enterLevel(id);
      game.restore(JSON.parse(JSON.stringify(saved)));
      const restored = game.snapshot();
      const legacy = structuredClone(initial);
      for (const key of ['switches', 'supplies', 'hunts', 'corn', 'hay']) delete legacy[key];
      leaveLevel();
      enterLevel(id);
      game.restore(legacy);
      game.step();
      leaveLevel();
      enterLevel(id);
      return [saved, restored, game.snapshot(), initial];
    }, id);
    assert.deepEqual(restored, saved, id);
    assert.deepEqual(fresh, initial, id);
  }
});

test('painted eggs and gifts respect their shared limits and replenish after use', async (t) => {
  const page = await open(t);
  const result = await page.evaluate(() => {
    enterLevel('spring');
    const hunt = game.eggHunts[0];
    const eggs = [];
    for (let n = 0; n < 14; n++) {
      const i = hunt.spots.findIndex((s) => s.present);
      if (i < 0) break;
      game.setCamera(hunt.spots[i].x + 2000);
      eggs.push(game.pickFrom(hunt.take(i), hunt.spots[i]));
      game.seasons(9);
    }
    game.removeStack(eggs[0]);
    game.seasons(9);
    const refilled = hunt.spots.filter((s) => s.present).length;
    leaveLevel();
    enterLevel('winter');
    const vehicles = game.vehicles.filter((v) => v.offer);
    const gifts = [];
    for (let n = 0; n < 5; n++) {
      for (const v of vehicles) if (v.offered()) gifts.push(game.pickFrom(v.take(), v));
      game.winter(1);
    }
    game.removeStack(gifts[0]);
    game.winter(1);
    return [eggs.length, refilled, gifts.length, vehicles.filter((v) => v.offered()).length];
  });
  // Winter starts with three gifts beside the chair.
  assert.deepEqual(result, [12, 1, 3, 1]);
});

test('a two-finger tap cannot leave a reset timer running', async (t) => {
  const page = await open(t);
  await page.clock.install();
  await page.evaluate(() => {
    localStorage.setItem('stackle.hub', 'winter');
    const button = document.querySelector('#reset');
    for (const type of ['pointerdown', 'pointerup']) {
      for (const pointerId of [1, 2]) button.dispatchEvent(new PointerEvent(type, { pointerId }));
    }
  });
  await page.clock.fastForward(2500);
  assert.equal(await page.evaluate(() => localStorage.getItem('stackle.hub')), 'winter');
});

test('interrupted updates keep the playable build and a successful update works offline', async (t) => {
  const outDir = await mkdtemp(join(tmpdir(), 'stackle-test-'));
  t.after(() => rm(outDir, { recursive: true, force: true }));
  // Vite's dev server sets NODE_ENV in this process. Build with production flags
  // so the app actually registers its service worker.
  const env = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    await build({ build: { outDir, emptyOutDir: false }, logLevel: 'error' });
  } finally {
    if (env === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = env;
  }
  const site = await preview({ build: { outDir }, preview: { host }, logLevel: 'error' });
  t.after(() => site.close());
  const page = await open(t, site);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  const index = join(outDir, 'index.html');
  const html = await readFile(index, 'utf8');
  const script = html.match(/src="(.+?\.js)"/)[1];
  const next = './assets/next.js';
  await writeFile(index, html.replace(script, next));
  async function check(expected) {
    const response = await page.reload();
    assert.ok(response.fromServiceWorker());
    assert.equal(await page.locator('script[src]').getAttribute('src'), expected);
    await page.click('#start');
    await page.waitForSelector('#start', { state: 'hidden' });
  }
  await check(script);
  await copyFile(join(outDir, script), join(outDir, next));
  await check(next);
  await page.context().setOffline(true);
  await check(next);
  await page.mouse.click(500, 400);
  await page.waitForSelector('#home');
});

test('a mid-play reload preserves the campfire, tent, meal count and unlit lantern', async (t) => {
  const page = await open(t);
  await page.evaluate(() => {
    enterLevel('autumn');
    game.fires[0].toggle();
    game.tents[0].toggle();
    game.picnics[0].toggle(0);
    const animal = game.stacks.find((s) => s.items[0].kind === 'squirrel');
    animal.items[0].meals = 2;
    window.dispatchEvent(new Event('pagehide'));
  });
  await page.reload();
  await page.waitForFunction(() => window.game);
  const state = await page.evaluate(() => [
    game.fires[0].lit, game.tents[0].open, game.picnics[0].lanterns[0].lit,
    game.stacks.find((s) => s.items[0].kind === 'squirrel').items[0].meals,
  ]);
  assert.deepEqual(state, [false, false, false, 2]);
});

test('winter reserves the last snowball and decoration across competing sources', async (t) => {
  const page = await open(t);
  const result = await page.evaluate(() => {
    enterLevel('winter');
    const box = game.boxes[0];
    const stall = game.stalls.find((s) => s.look === 'ornaments');
    game.standOnGround(Array(29).fill('bauble'), 400, 690);
    box.take();
    stall.take();
    game.winter(1);
    const waiting = [box.offered(), stall.offered()].filter(Boolean).length;
    game.standOnGround(Array(11 - game.snowballsInUse()).fill('snowball1'), 400, 690);
    const plough = game.vehicles.find((v) => v.kind === 'plough');
    plough.gather(200);
    const cannon = game.cannons[0];
    game.setCamera(cannon.x - 400);
    const y = (cannon.depth - 80 - game.camY) * game.scale;
    game.pointerDown(1, 400 * game.scale, y);
    const blocked = !cannon.holding;
    game.pointerUp(1);
    plough.dropBall();
    game.pointerDown(2, 400 * game.scale, y);
    return [waiting, blocked, cannon.holding, game.snowballsInUse()];
  });
  assert.deepEqual(result, [1, true, true, 12]);
});
