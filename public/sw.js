// Keeps a copy of the app so it opens without a network. When online, each
// launch fetches the newest version (falling back to the copy if that is slow)
// and refreshes the copy, dropping files the new version no longer uses.

const CACHE = 'stackle';
const SHELL = ['./', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
const NETWORK_WAIT_MS = 3000;

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(update(true));
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(launch(event));
    return;
  }
  event.respondWith(
    caches.match(request, { ignoreSearch: true, ignoreVary: true }).then((hit) => hit ?? fetch(request)),
  );
});

// Share one refresh across concurrent launches. A slow update can finish for next time.
let pending;
function update(install = false) {
  pending ??= refresh(install).finally(() => {
    pending = undefined;
  });
  return pending;
}

async function launch(event) {
  const ready = update();
  event.waitUntil(ready.catch(() => {}));
  const cache = await caches.open(CACHE);
  const copy = await cache.match('./', { ignoreVary: true });
  if (!copy) return ready.then((page) => page.clone(), () => fetch(event.request));
  const slow = new Promise((resolve) => setTimeout(() => resolve(copy), NETWORK_WAIT_MS));
  return Promise.race([ready.then((page) => page.clone(), () => copy), slow]);
}

async function assets(page) {
  const html = await page.clone().text();
  const scope = self.registration.scope;
  const used = new Set(SHELL.map((path) => new URL(path, scope).href));
  for (const [, path] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const url = new URL(path, scope);
    if (url.origin === location.origin) used.add(url.href);
  }
  return used;
}

// Vite gives changed bundles new URLs. Publish the HTML last so a failed
// download leaves the previous page and all its dependencies usable.
async function refresh(install) {
  const scope = self.registration.scope;
  const page = await fetch(scope, { cache: 'no-store' });
  if (!page.ok) throw new Error('Page unavailable');
  const used = await assets(page);
  if (![...used].some((url) => url.endsWith('.js'))) throw new Error('Missing app script');
  const cache = await caches.open(CACHE);
  const previous = await cache.match(scope, { ignoreVary: true });
  const have = new Set((await cache.keys()).map((r) => r.url));
  await Promise.all([...used].map(async (url) => {
    // A worker upgrade also refreshes the manifest and icons at their stable URLs.
    if (url === scope || (!install && have.has(url))) return;
    const asset = await fetch(url, { cache: 'no-store' });
    if (!asset.ok || (url.endsWith('.js') && !/javascript|ecmascript/i.test(asset.headers.get('content-type')))) {
      throw new Error('App asset unavailable');
    }
    await cache.put(url, asset);
  }));
  await cache.put(scope, page.clone());
  // A launch that timed out may still be loading the previous script.
  const keep = previous ? await assets(previous) : new Set();
  await Promise.all([...have].filter((url) => !used.has(url) && !keep.has(url)).map((url) => cache.delete(url)));
  return page;
}
