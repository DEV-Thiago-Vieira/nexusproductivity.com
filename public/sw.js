function releaseFrom(href) {
  const raw = new URL(href).searchParams.get("v") ?? "";
  return raw.replace(/[^\w.-]/g, "").slice(0, 64) || "dev";
}

const RELEASE = releaseFrom(self.location.href);

const CACHE_NAMES = {
  pages: `nexus-pages-${RELEASE}`,
  shell: `nexus-shell-${RELEASE}`,
  assets: `nexus-assets-${RELEASE}`,
  static: "nexus-static-v1",
  meta: "nexus-meta-v1",
};

const PRECACHE_TIMEOUT_MS = 10000;

const NAVIGATION_TIMEOUT_MS = 8000;

const STATIC_LIMIT = 300;

const LOCALES = ["en", "pt", "es"];

const DEFAULT_LOCALE = "en";

const LOCALE_COOKIE = "NEXUS_LOCALE";

const LOCALE_KEY = "/__nexus/locale";

const ROUTE_PATHS = {
  home: { en: "/", pt: "/", es: "/" },
  login: { en: "/login", pt: "/entrar", es: "/acceder" },
  settings: { en: "/settings", pt: "/configuracoes", es: "/configuracion" },
  privacy: { en: "/privacy", pt: "/privacidade", es: "/privacidad" },
  terms: { en: "/terms", pt: "/termos", es: "/terminos" },
  status: { en: "/status", pt: "/status", es: "/estado" },
  support: { en: "/support", pt: "/apoiar", es: "/apoyar" },
  changelog: { en: "/changelog", pt: "/novidades", es: "/novedades" },
};

const APP_ASSETS = ["/manifest.webmanifest", "/icon/32", "/icon/192", "/icon/512", "/apple-icon", "/favicon.ico"];

const ASSET_PREFIXES = ["/icon/", "/apple-icon"];

const ASSET_FILES = ["/manifest.webmanifest", "/favicon.ico"];

const NOTIFICATION_ICON = "/icon/192";

const SUBSCRIBE_URL = "/api/push/subscribe";

const pathOwners = () => {
  const owners = new Map();
  for (const route of Object.keys(ROUTE_PATHS)) {
    for (const locale of LOCALES) {
      const path = ROUTE_PATHS[route][locale];
      owners.set(path, owners.has(path) && owners.get(path) !== locale ? null : locale);
    }
  }
  return owners;
};

const PATH_LOCALES = pathOwners();

const isLocale = (value) => LOCALES.includes(value);

function normalizePath(pathname) {
  const trimmed = pathname.replace(/\/{2,}/g, "/").replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

function localeFromPath(pathname) {
  const path = normalizePath(pathname).toLowerCase();
  const first = path.split("/")[1];
  if (isLocale(first)) return first;
  return PATH_LOCALES.get(path) ?? null;
}

function localeFromHtml(html) {
  const match = /<html\b[^>]*\blang="([^"]+)"/i.exec(String(html));
  const primary = match ? match[1].split("-")[0].toLowerCase() : null;
  return isLocale(primary) ? primary : null;
}

function copyKeys(href, userLocale) {
  const path = normalizePath(new URL(href).pathname);
  const shells = [localeFromPath(path), userLocale].filter(isLocale).map((l) => `/${l}`);
  return [...new Set([path, ...shells])];
}

function navigationKeys(href, userLocale) {
  return [...new Set([...copyKeys(href, userLocale), "/", ...LOCALES.map((l) => `/${l}`)])];
}

function precachePlan(locale) {
  return Object.keys(ROUTE_PATHS)
    .filter((route) => route !== "home")
    .map((route) => ROUTE_PATHS[route][locale]);
}

function assetUrls(html) {
  const found = String(html).match(/(?<![\w/.:-])\/_next\/static\/[^"'\s\\)<>]+/g) ?? [];
  return [...new Set(found)];
}

function staleCaches(names) {
  const current = Object.values(CACHE_NAMES);
  return names.filter((name) => name.startsWith("nexus-") && !current.includes(name));
}

function cacheable(response) {
  return Boolean(response) && response.status === 200 && (response.type === "basic" || response.type === "default");
}

function strategyFor(request, origin) {
  if (request.method !== "GET") return "network";
  const url = new URL(request.url);
  if (url.origin !== origin) return "network";
  const path = url.pathname;
  if (path === "/api" || path.startsWith("/api/")) return "network";
  if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) return "network";
  if (path.startsWith("/_next/static/")) return "static";
  if (ASSET_FILES.includes(path) || ASSET_PREFIXES.some((prefix) => path.startsWith(prefix))) return "asset";
  if (request.mode === "navigate" && !path.includes(".") && !path.startsWith("/_next/") && !path.startsWith("/og/")) return "page";
  return "network";
}

const text = (value, fallback) => (typeof value === "string" && value.trim() !== "" ? value : fallback);

function notificationTarget(data, origin) {
  const raw = data && typeof data === "object" ? data.url : undefined;
  if (typeof raw !== "string") return "/";
  try {
    const url = new URL(raw, origin);
    if (url.origin !== origin) return "/";
    return url.pathname + url.search + url.hash;
  } catch {
    return "/";
  }
}

function pushNotification(payload) {
  const data = payload && typeof payload === "object" ? payload : {};
  return {
    title: text(data.title, "Nexus"),
    options: {
      body: text(data.body, ""),
      icon: NOTIFICATION_ICON,
      tag: text(data.tag, undefined),
      data: { url: notificationTarget(data, self.location.origin) },
    },
  };
}

function subscriptionBody(json, timeZone) {
  const keys = json && json.keys;
  if (!json || typeof json.endpoint !== "string" || !keys || typeof keys.p256dh !== "string" || typeof keys.auth !== "string") return null;
  return { endpoint: json.endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth }, timeZone };
}

async function unredirect(response) {
  if (!response.redirected) return response;
  const body = await response.blob();
  return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
}

async function fetchWithin(input, init, consume) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PRECACHE_TIMEOUT_MS);
  try {
    return await consume(await fetch(input, { ...init, signal: controller.signal }));
  } finally {
    clearTimeout(timer);
  }
}

async function trim(cache, limit) {
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - limit)).map((key) => cache.delete(key)));
}

async function rememberLocale(locale) {
  const meta = await caches.open(CACHE_NAMES.meta);
  await meta.put(LOCALE_KEY, new Response(locale));
}

async function cookieLocale() {
  try {
    const cookie = self.cookieStore ? await self.cookieStore.get(LOCALE_COOKIE) : null;
    return cookie && isLocale(cookie.value) ? cookie.value : null;
  } catch {
    return null;
  }
}

async function preferredLocale() {
  const cookie = await cookieLocale();
  if (cookie) return cookie;
  const hit = await (await caches.open(CACHE_NAMES.meta)).match(LOCALE_KEY);
  const value = hit ? await hit.text() : null;
  return isLocale(value) ? value : null;
}

async function storeAll(name, urls) {
  const cache = await caches.open(name);
  await Promise.all(
    urls.map(async (url) => {
      try {
        await fetchWithin(url, undefined, async (response) => {
          if (cacheable(response)) await cache.put(url, await unredirect(response));
        });
      } catch {
        return;
      }
    }),
  );
}

async function storePage(cache, path, response) {
  if (!cacheable(response)) return "";
  const clean = await unredirect(response);
  const html = await clean.clone().text();
  const keys = new Set([path]);
  if (response.redirected && response.url) keys.add(normalizePath(new URL(response.url).pathname));
  await Promise.all([...keys].map((key) => cache.put(key, clean.clone())));
  return html;
}

async function precachePage(cache, path, init) {
  try {
    return await fetchWithin(path, init, (response) => storePage(cache, path, response));
  } catch {
    return "";
  }
}

const RELEASE_CACHES = [CACHE_NAMES.pages, CACHE_NAMES.shell, CACHE_NAMES.assets];

async function precache() {
  const pages = await caches.open(CACHE_NAMES.pages);
  const home = await precachePage(pages, "/");
  const stored = await pages.match("/");
  if (!stored) throw new Error("shell not cached");
  const locale = localeFromHtml(home) ?? (await preferredLocale()) ?? DEFAULT_LOCALE;
  await pages.put(`/${locale}`, stored);
  await rememberLocale(locale);
  const init = { credentials: "omit", headers: { "Accept-Language": locale } };
  const others = await Promise.all(precachePlan(locale).map((path) => precachePage(pages, path, init)));
  const statics = [...new Set([home, ...others].flatMap(assetUrls))];
  await Promise.all([storeAll(CACHE_NAMES.shell, statics), storeAll(CACHE_NAMES.assets, APP_ASSETS)]);
}

async function rememberPage(path, response) {
  const cache = await caches.open(CACHE_NAMES.pages);
  const copy = response.clone();
  const locale = localeFromHtml(await response.text());
  await cache.put(path, copy);
  if (!locale) return;
  await rememberLocale(locale);
  if (path === "/") await cache.put(`/${locale}`, await cache.match("/"));
}

async function firstMatch(name, keys) {
  const cache = await caches.open(name);
  for (const key of keys) {
    const hit = await cache.match(key, { ignoreVary: true });
    if (hit) return hit;
  }
  return undefined;
}

const SLOW = Symbol("slow");

async function handleNavigation(event) {
  const url = new URL(event.request.url);
  const network = fetch(event.request);
  const saved = network.then((response) => {
    if (url.search !== "" || !cacheable(response)) return undefined;
    return rememberPage(normalizePath(url.pathname), response.clone());
  });
  event.waitUntil(saved.catch(() => undefined));
  const lookup = async (keys) => firstMatch(CACHE_NAMES.pages, keys(url.href, await preferredLocale()));
  let timer;
  const slow = new Promise((resolve) => {
    timer = setTimeout(resolve, NAVIGATION_TIMEOUT_MS, SLOW);
  });
  try {
    const first = await Promise.race([network, slow]);
    if (first !== SLOW) return first;
    return (await lookup(copyKeys)) ?? (await network);
  } catch {
    return (await lookup(navigationKeys)) ?? Response.error();
  } finally {
    clearTimeout(timer);
  }
}

async function cacheFirst(request) {
  const shell = await caches.open(CACHE_NAMES.shell);
  const runtime = await caches.open(CACHE_NAMES.static);
  const hit = (await shell.match(request.url)) ?? (await runtime.match(request.url));
  if (hit) return hit;
  const response = await fetch(request);
  if (cacheable(response)) {
    await runtime.put(request.url, response.clone());
    await trim(runtime, STATIC_LIMIT);
  }
  return response;
}

function staleWhileRevalidate(event) {
  const request = event.request;
  const url = new URL(request.url);
  const key = url.origin + url.pathname;
  const update = caches.open(CACHE_NAMES.assets).then(async (cache) => {
    const response = await fetch(request);
    if (cacheable(response)) await cache.put(key, response.clone());
    return response;
  });
  event.waitUntil(update.catch(() => undefined));
  return caches
    .open(CACHE_NAMES.assets)
    .then((cache) => cache.match(key, { ignoreSearch: true }))
    .then((hit) => hit ?? update);
}

async function retire(name) {
  if (name.startsWith("nexus-shell-")) {
    const from = await caches.open(name);
    const to = await caches.open(CACHE_NAMES.static);
    for (const key of await from.keys()) {
      const hit = await from.match(key);
      if (hit) await to.put(key, hit);
    }
    await trim(to, STATIC_LIMIT);
  }
  await caches.delete(name);
}

async function install() {
  try {
    await precache();
  } catch (error) {
    await Promise.all(RELEASE_CACHES.map((name) => caches.delete(name)));
    throw error;
  }
  await self.skipWaiting();
}

self.addEventListener("install", (event) => {
  event.waitUntil(install());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(staleCaches(names).map(retire)))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const strategy = strategyFor(event.request, self.location.origin);
  if (strategy === "page") event.respondWith(handleNavigation(event));
  else if (strategy === "static") event.respondWith(cacheFirst(event.request));
  else if (strategy === "asset") event.respondWith(staleWhileRevalidate(event));
});

self.addEventListener("push", (event) => {
  let payload = null;
  try {
    payload = event.data ? event.data.json() : null;
  } catch {
    payload = null;
  }
  const { title, options } = pushNotification(payload);
  event.waitUntil(self.registration.showNotification(title, options));
});

const sendJson = (method, body) =>
  fetch(SUBSCRIBE_URL, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

async function renewSubscription(previous, next) {
  const key = previous && previous.options ? previous.options.applicationServerKey : null;
  const current = next ?? (key && self.registration.pushManager ? await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }) : null);
  const body = current ? subscriptionBody(current.toJSON(), Intl.DateTimeFormat().resolvedOptions().timeZone) : null;
  if (!body) return;
  await sendJson("POST", body);
  if (previous && previous.endpoint && previous.endpoint !== body.endpoint) await sendJson("DELETE", { endpoint: previous.endpoint });
}

self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(renewSubscription(event.oldSubscription, event.newSubscription).catch(() => undefined));
});

async function openTarget(target) {
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const origin = self.location.origin;
  const exact = windows.find((w) => "focus" in w && notificationTarget({ url: w.url }, origin) === target);
  if (exact) return exact.focus();
  const open = windows.find((w) => "focus" in w);
  if (!open) return self.clients.openWindow(target);
  const focused = await open.focus();
  if (target === "/" || !("navigate" in open)) return focused;
  return open.navigate(target).catch(() => self.clients.openWindow(target));
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(openTarget(notificationTarget(event.notification.data, self.location.origin)));
});
