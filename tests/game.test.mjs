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

test('Summer automatically blends a pear and the finished cup can feed the hen', async (t) => {
  const page = await open(t);
  const result = await page.evaluate(() => {
    enterLevel('summer');
    const m = game.blenders[0];
    const tree = game.trees.find((tree) => tree.fruit === 'pear');
    const slot = tree.slots[3];
    game.setCamera(tree.x - 180);
    const x = (world) => (world - game.camX) * game.scale;
    const y = (world) => (world - game.camY) * game.scale;
    function drag(fromX, fromY, toX, toY) {
      game.pointerDown(1, x(fromX), y(fromY));
      game.pointerMove(1, x(toX), y(toY));
      for (let i = 0; i < 20; i++) game.step();
      game.pointerUp(1);
    }
    drag(slot.x, slot.y, m.x, m.seatTop() - 70);
    for (let i = 0; i < 100; i++) game.step();
    const cup = game.stacks.find((s) => s.items[0].kind === 'pearShake');
    const outside = !game.inJug(m) && cup.x > m.x + 100 && !cup.anchor;
    const drink = cup.items[0];
    const hen = game.stacks.find((s) => s.anchor?.perch === game.coops[0]);
    const mouth = hen.shown()[0];
    drag(cup.x, cup.shown()[0].y, mouth.x, mouth.y + mouth.item.mouthY);
    return [outside, drink.kind, drink.disposable, game.stacks.includes(cup), mouth.item.chew > 0];
  });
  assert.deepEqual(result, [true, 'pearShake', true, false, true]);
});

test('Summer snaps food onto the rim and blends egg, cake and cookie in order', async (t) => {
  const page = await open(t);
  const result = await page.evaluate(async () => {
    const { settings } = await import('/src/settings.ts');
    settings.reduceMotion = true;
    enterLevel('summer');
    const m = game.blenders[0];
    const stack = game.standOnGround(['egg', 'cake', 'cookie'], m.x, m.seatTop() + 120);
    stack.state = 'held';
    game.release(stack);
    const onRim = stack.bottom === m.depth - 300;
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.translate(60 - m.x, -m.seatTop() - 55);
    function glass() {
      m.draw(ctx, false);
      return ctx.getImageData(25, 10, 70, 80).data;
    }
    function colors() {
      const pixels = glass();
      const colors = new Set();
      for (let i = 0; i < pixels.length; i += 4) {
        colors.add((pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2]);
      }
      return colors;
    }
    game.step();
    const egg = colors();
    const before = glass();
    for (let i = 0; i < 40; i++) game.step();
    const still = glass().every((value, i) => value === before[i]);
    for (let i = 0; i < 60; i++) game.step();
    const cake = colors();
    for (let i = 0; i < 180; i++) game.step();
    const cups = game.stacks.find((s) => s.x === m.x + m.outlet);
    return [onRim, still, egg.has(0xffca35) && egg.has(0xffffff),
      [0xf3c8d4, 0xfff4ef, 0xe8645f].every((c) => cake.has(c)),
      cups.items.map((i) => i.kind), cups.items.every((i) => i.food && !m.accepts(0, i))];
  });
  assert.deepEqual(result, [true, true, true, true, ['creamShake', 'orchardShake', 'biscuitShake'], true]);
});

for (const id of ['summer', 'autumn']) {
  test(id + ' processes fruit in order, resumes after reload and stops at an animal', async (t) => {
    const page = await open(t);
    const result = await page.evaluate((id) => {
      enterLevel(id);
      const machine = () => game.drinkMachines[0];
      const contents = () => game.inJug(machine()).items.map((i) => i.kind);
      const output = () => game.stacks.find((s) => s.x === machine().x + machine().outlet);
      function put(kinds) {
        const m = machine();
        const stack = game.standOnGround(kinds, m.x, m.seatTop() - 40);
        stack.state = 'held';
        game.release(stack);
      }
      put(['apple']);
      for (let i = 0; i < 48; i++) game.step();
      const shaking = Math.abs(machine().shake) > 0.1;
      put(['pear', 'bunny', 'apple']);
      const saved = game.snapshot();
      leaveLevel();
      enterLevel(id);
      game.restore(saved);
      for (let i = 0; i < 50; i++) game.step();
      const first = output().items.map((i) => i.kind);
      const waiting = contents();
      for (let i = 0; i < 240; i++) game.step();
      return [shaking, first, waiting, output().items.map((i) => i.kind), contents(), machine().shake];
    }, id);
    const drinks = id === 'summer' ? ['appleShake', 'pearShake'] : ['juice', 'juice'];
    assert.deepEqual(result, [true, [drinks[0]], ['pear', 'bunny', 'apple'], drinks, ['bunny', 'apple'], 0]);
  });

  test(id + ' lets the player take fruit back and pick up a drink while the next processes', async (t) => {
    const page = await open(t);
    const result = await page.evaluate(async (id) => {
      const { settings } = await import('/src/settings.ts');
      settings.reduceMotion = true;
      enterLevel(id);
      const m = game.drinkMachines[0];
      game.setCamera(m.x - 400);
      function take(stack, pointer) {
        const { x, y } = stack.shown()[0];
        game.pointerDown(pointer, (x - game.camX) * game.scale, (y - game.camY) * game.scale);
      }
      const stack = game.standOnGround(['pear', 'apple'], m.x, m.seatTop());
      stack.state = 'held';
      game.release(stack);
      for (let i = 0; i < 48; i++) game.step();
      const still = m.shake === 0;
      take(stack, 1);
      const cancelled = !m.working && stack.state === 'held';
      for (let i = 0; i < 100; i++) game.step();
      const output = () => game.stacks.filter((s) => s.x === m.x + m.outlet);
      const noDrink = output().length === 0;
      game.pointerUp(1);
      for (let i = 0; i < 100; i++) game.step();
      const first = output()[0];
      take(first, 2);
      for (let i = 0; i < 100; i++) game.step();
      return [still, cancelled, noDrink, first.state, first.items.length, output().length];
    }, id);
    assert.deepEqual(result, [true, true, true, 'held', 1, 2]);
  });
}

test('the previous farm layout retains its seat indices and growth', async (t) => {
  const page = await open(t);
  const result = await page.evaluate(() => {
    enterLevel('summer');
    const saved = game.snapshot();
    const old = JSON.parse(saved.layout);
    old.objects = old.objects.filter((o) => o.type !== 'smoothie');
    old.objects.find((o) => o.type === 'flowers' && o.seed === 3).x = 4600;
    saved.layout = JSON.stringify(old);
    saved.trees[0][0] = 0.3;
    game.restore(saved);
    return [game.trees[0].slots[0].growth, !!game.stacks.find((s) => s.anchor?.perch === game.coops[0])];
  });
  assert.deepEqual(result, [0.3, true]);
});

test('the left edge of the view counts as visible across the world seam', async (t) => {
  const page = await open(t);
  const visible = await page.evaluate(() => {
    enterLevel('spring');
    game.setCamera(0);
    return [game.onScreen(game.width - 30, 50), game.onScreen(game.width - 60, 50)];
  });
  assert.deepEqual(visible, [true, false]);
});

test('the cart processes fruit while rolling and leaves finished drinks on the ground', async (t) => {
  const page = await open(t);
  const result = await page.evaluate(() => {
    enterLevel('summer');
    const m = game.blenders[0];
    const start = m.x;
    game.setCamera(start - 400);
    const x = () => (m.x - game.camX) * game.scale;
    const button = (m.depth - 95 - game.camY) * game.scale;
    const stack = game.standOnGround(['apple', 'pear'], start, m.seatTop());
    stack.state = 'held';
    game.release(stack);
    game.pointerDown(1, x(), button);
    game.pointerDown(2, x(), button);
    game.pointerUp(2);
    game.pointerMove(1, x() + 120 * game.scale, button);
    game.step();
    const carried = stack.x === m.x && m.x === start + 120;
    game.pointerUp(1);
    const fruit = stack.items.map((i) => i.kind);
    for (let i = 0; i < 100; i++) game.step();
    const first = game.stacks.find((s) => s.items[0].kind === 'appleShake');
    const firstX = first.x;
    const wheel = (m.depth - 24 - game.camY) * game.scale;
    const wheelX = x() + 52 * game.scale;
    game.pointerDown(4, wheelX, wheel);
    game.pointerUp(4, wheelX - 200 * game.scale, wheel);
    const saved = game.snapshot();
    leaveLevel();
    enterLevel('summer');
    game.restore(saved);
    const cart = game.blenders[0];
    const queued = game.inJug(cart);
    for (let i = 0; i < 100; i++) game.step();
    const apple = game.stacks.find((s) => s.items[0].kind === 'appleShake');
    const pear = game.stacks.find((s) => s.items[0].kind === 'pearShake');
    return [carried, fruit, cart.x - start, queued.x === cart.x, apple.x === firstX, pear.x === cart.x + cart.outlet];
  });
  assert.deepEqual(result, [true, ['apple', 'pear'], -80, true, true, true]);
});

test('the cart handle scrolls past the farm seam and stops on release', async (t) => {
  const page = await open(t);
  const result = await page.evaluate(() => {
    enterLevel('summer');
    const m = game.blenders[0];
    game.setCamera(game.width - 900);
    m.moveTo(game.width - 500, 0);
    const y = (m.seatTop() + 78 - game.camY) * game.scale;
    game.pointerDown(1, 490 * game.scale, y);
    game.pointerMove(1, 1020, y);
    for (let i = 0; i < 100; i++) game.step();
    game.pointerUp(1);
    const x = m.x;
    for (let i = 0; i < 30; i++) game.step();
    return [x > 0 && x < 2000, m.x === x, game.vehicleHolds.size];
  });
  assert.deepEqual(result, [true, true, 0]);
});
