import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { LOCALE_COOKIE, LOCALES } from "../../i18n/locales.ts";
import { localizedPath, ROUTES } from "../../i18n/routing.ts";
import { syncServiceWorker } from "./service-worker.ts";
import { subscriptionBody as clientSubscriptionBody } from "../../features/reminders/push.ts";

const ORIGIN = "https://nexus.test";
const SOURCE = readFileSync(new URL("../../../public/sw.js", import.meta.url), "utf8");

type Handler = (event: unknown) => void;
type FetchFake = (input: string | Request, init?: RequestInit) => Promise<Response>;

function fakeCaches() {
  const store = new Map<string, Map<string, Response>>();
  const href = (key: string | Request) => new URL(typeof key === "string" ? key : key.url, ORIGIN);
  const strip = (url: URL) => url.origin + url.pathname;
  const open = async (name: string) => {
    if (!store.has(name)) store.set(name, new Map());
    const entries = store.get(name)!;
    return {
      put: async (key: string | Request, response: Response) => void entries.set(href(key).href, response),
      match: async (key: string | Request, options?: { ignoreSearch?: boolean }) => {
        const target = href(key);
        for (const [stored, response] of entries) {
          const url = new URL(stored);
          if (options?.ignoreSearch ? strip(url) === strip(target) : url.href === target.href) return response.clone();
        }
        return undefined;
      },
      keys: async () => [...entries.keys()].map((url) => new Request(url)),
      delete: async (key: string | Request) => entries.delete(href(key).href),
    };
  };
  return {
    store,
    api: {
      open,
      keys: async () => [...store.keys()],
      delete: async (name: string) => store.delete(name),
    },
  };
}

const unrefTimeout = (fn: (...args: unknown[]) => void, ms?: number, ...args: unknown[]) => {
  const timer = setTimeout(fn, ms, ...args);
  timer.unref();
  return timer;
};

const instantTimeout = (fn: (...args: unknown[]) => void, _ms?: number, ...args: unknown[]) => {
  fn(...args);
  return 0;
};

type WorkerOptions = {
  fetch?: FetchFake;
  windows?: unknown[];
  release?: string;
  cookie?: string;
  setTimeout?: typeof instantTimeout;
  pushManager?: { subscribe: (options: unknown) => Promise<unknown> };
};

function loadWorker(options: WorkerOptions = {}) {
  const handlers = new Map<string, Handler>();
  const caches = fakeCaches();
  const calls = { notifications: [] as unknown[], opened: [] as string[], claimed: 0, skipped: 0, fetches: [] as { url: string; init?: RequestInit }[], timers: new Set<unknown>() };
  const baseTimeout = options.setTimeout ?? unrefTimeout;
  const trackedTimeout = (fn: (...args: unknown[]) => void, ms?: number, ...args: unknown[]) => {
    const state = { id: undefined as unknown, fired: false };
    state.id = baseTimeout(
      (...rest: unknown[]) => {
        state.fired = true;
        calls.timers.delete(state.id);
        fn(...rest);
      },
      ms,
      ...args,
    );
    if (!state.fired) calls.timers.add(state.id);
    return state.id;
  };
  const trackedClear = (id: unknown) => {
    calls.timers.delete(id);
    clearTimeout(id as NodeJS.Timeout);
  };
  const location = new URL(`${ORIGIN}/sw.js`);
  if (options.release !== undefined) location.searchParams.set("v", options.release);
  const context: Record<string, unknown> = {
    URL,
    Request,
    Response,
    Headers,
    Promise,
    Set,
    Map,
    Intl,
    AbortController,
    DOMException,
    setTimeout: trackedTimeout,
    clearTimeout: trackedClear,
    console,
    location,
    caches: caches.api,
    cookieStore: options.cookie === undefined ? undefined : { get: async (name: string) => (name === LOCALE_COOKIE ? { name, value: options.cookie } : null) },
    fetch: async (input: string | Request, init?: RequestInit) => {
      calls.fetches.push({ url: typeof input === "string" ? input : input.url, init });
      if (!options.fetch) throw new TypeError("offline");
      return options.fetch(input, init);
    },
    addEventListener: (type: string, handler: Handler) => handlers.set(type, handler),
    skipWaiting: async () => void calls.skipped++,
    registration: {
      showNotification: async (title: string, opts: unknown) => void calls.notifications.push({ title, opts }),
      pushManager: options.pushManager,
    },
    clients: {
      claim: async () => void calls.claimed++,
      matchAll: async () => options.windows ?? [],
      openWindow: async (url: string) => void calls.opened.push(url),
    },
  };
  context.self = context;
  vm.createContext(context);
  vm.runInContext(SOURCE, context);
  const get = <T>(name: string) => vm.runInContext(name, context) as T;
  const names = get<Record<string, string>>("CACHE_NAMES");

  const dispatch = async (type: string, fields: Record<string, unknown>) => {
    const waits: Promise<unknown>[] = [];
    let response: Promise<Response> | undefined;
    const event = {
      ...fields,
      waitUntil: (p: Promise<unknown>) => void waits.push(p),
      respondWith: (p: Promise<Response>) => void (response = p),
    };
    handlers.get(type)?.(event);
    const result = response ? await response : undefined;
    for (let done = 0; done < waits.length; done = waits.length) await Promise.all(waits);
    return result;
  };

  const entries = (name: string) => caches.store.get(name) ?? new Map<string, Response>();

  return { get, dispatch, calls, caches, handlers, names, entries };
}

const request = (path: string, init: { method?: string; mode?: string; headers?: Record<string, string> } = {}) => ({
  url: new URL(path, ORIGIN).href,
  method: init.method ?? "GET",
  mode: init.mode ?? "cors",
  headers: new Headers(init.headers),
});

const navigation = (path: string) => request(path, { mode: "navigate" });

const html = (body: string, status = 200) => new Response(body, { status, headers: { "Content-Type": "text/html" } });

const page = (lang: string, body = "") => html(`<!DOCTYPE html><html lang="${lang}" class="x"><body>${body}</body></html>`);

const pathOf = (input: string | Request) => new URL(typeof input === "string" ? input : input.url, ORIGIN).pathname;

test("strategyFor never intercepts API, RSC, other origins or write methods", () => {
  const { get } = loadWorker();
  const strategyFor = get<(r: unknown, origin: string) => string>("strategyFor");
  const cases: [unknown, string][] = [
    [request("/api/state"), "network"],
    [request("/api/push/subscribe"), "network"],
    [navigation("/api/auth/callback/google"), "network"],
    [request("/api/auth/session"), "network"],
    [request("/", { method: "POST", mode: "navigate" }), "network"],
    [request("https://outro.test/_next/static/a.js"), "network"],
    [request("/configuracoes", { headers: { RSC: "1" } }), "network"],
    [request("/configuracoes?_rsc=abc"), "network"],
    [navigation("/"), "page"],
    [navigation("/entrar?error=x"), "page"],
    [navigation("/robots.txt"), "network"],
    [navigation("/og/pt"), "network"],
    [request("/_next/static/chunks/app.js"), "static"],
    [request("/_next/static/media/font.woff2"), "static"],
    [request("/icon/192"), "asset"],
    [request("/apple-icon?abc"), "asset"],
    [request("/manifest.webmanifest"), "asset"],
    [request("/favicon.ico"), "asset"],
    [request("/sw.js"), "network"],
    [request("/_next/image?url=x"), "network"],
  ];
  for (const [req, expected] of cases) assert.equal(strategyFor(req, ORIGIN), expected, (req as { url: string }).url);
});

test("the service worker routes match the app's localized routes", () => {
  const { get } = loadWorker();
  const paths = get<Record<string, Record<string, string>>>("ROUTE_PATHS");
  assert.deepEqual([...get<string[]>("LOCALES")], [...LOCALES]);
  assert.equal(get<string>("LOCALE_COOKIE"), LOCALE_COOKIE);
  assert.deepEqual(Object.keys(paths).sort(), [...ROUTES].sort());
  for (const route of ROUTES) {
    for (const locale of LOCALES) assert.equal(paths[route][locale], localizedPath(route, locale), `${route}/${locale}`);
  }
});

test("cache names carry the deploy version from the worker URL", () => {
  assert.equal(loadWorker({ release: "dpl_abc123" }).names.pages, "nexus-pages-dpl_abc123");
  assert.equal(loadWorker({ release: "dpl_abc123" }).names.shell, "nexus-shell-dpl_abc123");
  assert.equal(loadWorker({ release: "a/b c<d>" }).names.pages, "nexus-pages-abcd");
  assert.equal(loadWorker().names.pages, "nexus-pages-dev");
  assert.equal(loadWorker({ release: "" }).names.pages, "nexus-pages-dev");
  assert.equal(loadWorker({ release: "x".repeat(200) }).names.pages, `nexus-pages-${"x".repeat(64)}`);
  assert.equal(loadWorker({ release: "a" }).names.static, loadWorker({ release: "b" }).names.static);
});

test("localeFromPath recognizes the language only for unambiguous paths", () => {
  const { get } = loadWorker();
  const localeFromPath = get<(p: string) => string | null>("localeFromPath");
  const cases: [string, string | null][] = [
    ["/entrar", "pt"],
    ["/acceder", "es"],
    ["/login", "en"],
    ["/estado", "es"],
    ["/Configuracoes", "pt"],
    ["/", null],
    ["/status", null],
    ["/pt", "pt"],
    ["/es/algo", "es"],
    ["/qualquer", null],
  ];
  for (const [path, expected] of cases) assert.equal(localeFromPath(path), expected, path);
});

test("localeFromHtml reads the language from the page's lang attribute", () => {
  const { get } = loadWorker();
  const localeFromHtml = get<(h: string) => string | null>("localeFromHtml");
  assert.equal(localeFromHtml(`<!DOCTYPE html><html lang="pt-BR" data-theme="light">`), "pt");
  assert.equal(localeFromHtml(`<html class="a" lang="es">`), "es");
  assert.equal(localeFromHtml(`<html lang="fr">`), null);
  assert.equal(localeFromHtml(`<p lang="en">`), null);
  assert.equal(localeFromHtml(""), null);
});

test("navigationKeys prefers the page language's shell, then the user's", () => {
  const { get } = loadWorker();
  const navigationKeys = get<(url: string, locale: string | null) => string[]>("navigationKeys");
  assert.deepEqual([...navigationKeys(`${ORIGIN}/entrar?error=x`, "es")], ["/entrar", "/pt", "/es", "/", "/en"]);
  assert.deepEqual([...navigationKeys(`${ORIGIN}/qualquer`, "pt")], ["/qualquer", "/pt", "/", "/en", "/es"]);
  assert.deepEqual([...navigationKeys(`${ORIGIN}/`, "es")], ["/", "/es", "/en", "/pt"]);
  assert.deepEqual([...navigationKeys(`${ORIGIN}/status/`, null)], ["/status", "/", "/en", "/pt", "/es"]);
});

test("precachePlan lists only the user language's pages, without the home page", () => {
  const { get } = loadWorker();
  const plan = get<(locale: string) => string[]>("precachePlan");
  assert.deepEqual([...plan("pt")].sort(), ["/apoiar", "/configuracoes", "/entrar", "/novidades", "/privacidade", "/status", "/termos"]);
  assert.deepEqual([...plan("es")].sort(), ["/acceder", "/apoyar", "/configuracion", "/estado", "/novedades", "/privacidad", "/terminos"]);
});

test("assetUrls extracts /_next/static files from the HTML, including the escaped payload", () => {
  const { get } = loadWorker();
  const assetUrls = get<(html: string) => string[]>("assetUrls");
  const doc = [
    `<link rel="stylesheet" href="/_next/static/css/app.css"/>`,
    `<link rel="preload" href="/_next/static/media/font.woff2" as="font"/>`,
    `<script src="/_next/static/chunks/main.js?dpl=1" async></script>`,
    `<script>self.__next_f.push([1,"0:[\\"/_next/static/chunks/page.js\\",\\"/_next/static/chunks/main.js?dpl=1\\"]"])</script>`,
    `<a href="/apoiar">x</a><img src="https://cdn.test/_next/static/x.png">`,
  ].join("");
  assert.deepEqual([...assetUrls(doc)].sort(), [
    "/_next/static/chunks/main.js?dpl=1",
    "/_next/static/chunks/page.js",
    "/_next/static/css/app.css",
    "/_next/static/media/font.woff2",
  ]);
});

test("staleCaches removes only the app's own old caches", () => {
  const { get, names } = loadWorker({ release: "b" });
  const staleCaches = get<(n: string[]) => string[]>("staleCaches");
  const old = ["nexus-pages-a", "nexus-shell-a", "nexus-assets-a", "nexus-static-v0"];
  assert.deepEqual([...staleCaches([...Object.values(names), ...old, "outra-lib"])], old);
});

test("cacheable accepts only same-origin 200 responses", () => {
  const { get } = loadWorker();
  const cacheable = get<(r: unknown) => boolean>("cacheable");
  assert.equal(cacheable({ status: 200, type: "basic" }), true);
  assert.equal(cacheable({ status: 200, type: "default" }), true);
  assert.equal(cacheable({ status: 404, type: "basic" }), false);
  assert.equal(cacheable({ status: 206, type: "basic" }), false);
  assert.equal(cacheable({ status: 0, type: "opaque" }), false);
  assert.equal(cacheable({ status: 0, type: "opaqueredirect" }), false);
  assert.equal(cacheable(undefined), false);
});

test("pushNotification builds the notification with safe values", () => {
  const { get } = loadWorker();
  const pushNotification = get<(p: unknown) => { title: string; options: Record<string, unknown> }>("pushNotification");
  const full = pushNotification({ title: "Reminder", body: "Drink water", tag: "t1:08:00", url: "/configuracoes" });
  assert.equal(full.title, "Reminder");
  assert.deepEqual({ ...full.options, data: { ...(full.options.data as object) } }, {
    body: "Drink water",
    icon: "/icon/192",
    tag: "t1:08:00",
    data: { url: "/configuracoes" },
  });
  assert.equal("renotify" in full.options, false);
  const empty = pushNotification(null);
  assert.equal(empty.title, "Nexus");
  assert.equal(empty.options.body, "");
  assert.equal(empty.options.tag, undefined);
  assert.equal((empty.options.data as { url: string }).url, "/");
  assert.equal(pushNotification({ title: 42, body: ["x"] }).title, "Nexus");
});

test("notificationTarget only opens the app's own paths", () => {
  const { get } = loadWorker();
  const notificationTarget = get<(d: unknown, origin: string) => string>("notificationTarget");
  assert.equal(notificationTarget({ url: "/configuracoes?x=1#a" }, ORIGIN), "/configuracoes?x=1#a");
  assert.equal(notificationTarget({ url: `${ORIGIN}/apoiar` }, ORIGIN), "/apoiar");
  assert.equal(notificationTarget({ url: "https://malicioso.test/" }, ORIGIN), "/");
  assert.equal(notificationTarget({ url: "javascript:alert(1)" }, ORIGIN), "/");
  assert.equal(notificationTarget({ url: "//malicioso.test" }, ORIGIN), "/");
  assert.equal(notificationTarget(undefined, ORIGIN), "/");
});

test("subscriptionBody builds the subscribe POST body without extra fields", () => {
  const { get } = loadWorker();
  const subscriptionBody = get<(json: unknown, tz: string) => unknown>("subscriptionBody");
  const keys = { p256dh: "p", auth: "a" };
  assert.deepEqual(JSON.parse(JSON.stringify(subscriptionBody({ endpoint: "https://push.test/1", expirationTime: null, keys }, "America/Sao_Paulo"))), {
    endpoint: "https://push.test/1",
    keys,
    timeZone: "America/Sao_Paulo",
  });
  assert.equal("expirationTime" in JSON.parse(JSON.stringify(subscriptionBody({ endpoint: "e", expirationTime: 5, keys }, "UTC"))), false);
  assert.equal(subscriptionBody({ endpoint: "e", keys: { p256dh: "p" } }, "UTC"), null);
  assert.equal(subscriptionBody(null, "UTC"), null);
});

test("the worker's and the app's subscriptionBody produce the same body", () => {
  const { get } = loadWorker();
  const workerBody = get<(json: unknown, tz: string) => unknown>("subscriptionBody");
  const keys = { p256dh: "p", auth: "a" };
  const inputs = [
    { endpoint: "https://push.test/1", keys },
    { endpoint: "https://push.test/2", expirationTime: 99, keys: { ...keys, extra: "x" }, locale: "pt" },
    { endpoint: "https://push.test/3", keys: { p256dh: "p" } },
    { endpoint: 3, keys },
    { keys },
    { endpoint: "https://push.test/4" },
    {},
    null,
  ];
  for (const input of inputs) {
    assert.equal(JSON.stringify(workerBody(input, "UTC")), JSON.stringify(clientSubscriptionBody(input as never, "UTC")), JSON.stringify(input));
  }
});

test("API requests go straight to the network", async () => {
  const { dispatch } = loadWorker({ fetch: async () => html("ok") });
  assert.equal(await dispatch("fetch", { request: request("/api/state") }), undefined);
});

test("online navigation answers from the network, caches the page and remembers the language", async () => {
  const worker = loadWorker({ fetch: async () => page("pt-BR", "online") });
  const response = await worker.dispatch("fetch", { request: navigation("/configuracoes") });
  assert.match(await response!.text(), /online/);
  assert.ok(worker.entries(worker.names.pages).has(`${ORIGIN}/configuracoes`));
  assert.equal(await worker.get<() => Promise<string | null>>("preferredLocale")(), "pt");
});

test("a visited home page also becomes its language's shell", async () => {
  const worker = loadWorker({ fetch: async () => page("es", "inicio") });
  await worker.dispatch("fetch", { request: navigation("/") });
  const pages = worker.entries(worker.names.pages);
  assert.ok(pages.has(`${ORIGIN}/`));
  assert.ok(pages.has(`${ORIGIN}/es`));
});

test("navigation with query parameters adds no cache entries", async () => {
  const worker = loadWorker({ fetch: async () => page("pt-BR") });
  await worker.dispatch("fetch", { request: navigation("/entrar?callbackUrl=/x") });
  assert.equal(worker.entries(worker.names.pages).size, 0);
});

const tick = () => new Promise((resolve) => setImmediate(resolve));

test("a network answering within 8 s beats the cache", async () => {
  const worker = loadWorker({ fetch: () => new Promise((resolve) => setTimeout(resolve, 30, page("pt-BR", "new"))) });
  assert.equal(worker.get<number>("NAVIGATION_TIMEOUT_MS"), 8000);
  const pages = await worker.caches.api.open(worker.names.pages);
  await pages.put("/configuracoes", html("old"));
  const response = await worker.dispatch("fetch", { request: navigation("/configuracoes") });
  assert.match(await response!.text(), /new/);
  assert.equal(worker.calls.timers.size, 0);
});

test("with no answer in 8 s it serves the cached copy and updates the cache later", async () => {
  let release: (r: Response) => void = () => {};
  const worker = loadWorker({ setTimeout: instantTimeout, fetch: () => new Promise((resolve) => (release = resolve)) });
  const pages = await worker.caches.api.open(worker.names.pages);
  await pages.put("/configuracoes", html("old"));
  let served: Response | undefined;
  const handler = worker.handlers.get("fetch")!;
  const waits: Promise<unknown>[] = [];
  handler({ request: navigation("/configuracoes"), waitUntil: (p: Promise<unknown>) => void waits.push(p), respondWith: (p: Promise<Response>) => void p.then((r) => (served = r)) });
  for (let i = 0; i < 20 && !served; i++) await tick();
  assert.equal(await served!.text(), "old");
  release(page("pt-BR", "new"));
  await Promise.all(waits);
  assert.match(await (await pages.match("/configuracoes"))!.text(), /new/);
});

test("copyKeys uses only the page itself and the language shells", () => {
  const { get } = loadWorker();
  const copyKeys = get<(url: string, locale: string | null) => string[]>("copyKeys");
  assert.deepEqual([...copyKeys(`${ORIGIN}/entrar`, "es")], ["/entrar", "/pt", "/es"]);
  assert.deepEqual([...copyKeys(`${ORIGIN}/qualquer`, null)], ["/qualquer"]);
});

test("with no answer in 8 s an unknown page is not replaced by the home page", async () => {
  let release: (r: Response) => void = () => {};
  const worker = loadWorker({ setTimeout: instantTimeout, fetch: () => new Promise((resolve) => (release = resolve)) });
  const pages = await worker.caches.api.open(worker.names.pages);
  await pages.put("/", html("inicial"));
  const pending = worker.dispatch("fetch", { request: navigation("/qualquer") });
  for (let i = 0; i < 5; i++) await tick();
  release(page("pt-BR", "rede"));
  assert.match(await (await pending)!.text(), /rede/);
});

test("with no answer in 8 s and no copy it keeps waiting for the network", async () => {
  let release: (r: Response) => void = () => {};
  const worker = loadWorker({ setTimeout: instantTimeout, fetch: () => new Promise((resolve) => (release = resolve)) });
  const pending = worker.dispatch("fetch", { request: navigation("/configuracoes") });
  for (let i = 0; i < 5; i++) await tick();
  release(page("pt-BR", "rede"));
  assert.match(await (await pending)!.text(), /rede/);
});

test("navigation with a server error returns the server's response, not the cache", async () => {
  const worker = loadWorker({ fetch: async () => html("falhou", 500) });
  const pages = await worker.caches.api.open(worker.names.pages);
  await pages.put("/configuracoes", html("old"));
  const response = await worker.dispatch("fetch", { request: navigation("/configuracoes") });
  assert.equal(response!.status, 500);
  assert.equal(await (await pages.match("/configuracoes"))!.text(), "old");
});

test("offline navigation falls back to the cached page or the language shell", async () => {
  const worker = loadWorker();
  const pages = await worker.caches.api.open(worker.names.pages);
  await pages.put("/pt", html("shell pt"));
  await pages.put("/en", html("shell en"));
  await pages.put("/configuracoes", html("config"));
  assert.equal(await (await worker.dispatch("fetch", { request: navigation("/configuracoes") }))!.text(), "config");
  assert.equal(await (await worker.dispatch("fetch", { request: navigation("/apoiar") }))!.text(), "shell pt");
});

test("offline navigation uses the cookie's language before other shells", async () => {
  const worker = loadWorker({ cookie: "pt" });
  const pages = await worker.caches.api.open(worker.names.pages);
  await pages.put("/en", html("shell en"));
  await pages.put("/pt", html("shell pt"));
  assert.equal(await (await worker.dispatch("fetch", { request: navigation("/qualquer") }))!.text(), "shell pt");
});

test("offline navigation uses the last visited language when no cookie is available", async () => {
  const worker = loadWorker({ fetch: async () => page("es") });
  await worker.dispatch("fetch", { request: navigation("/apoyar") });
  const offline = loadWorker();
  for (const [name, entries] of worker.caches.store) {
    const cache = await offline.caches.api.open(name);
    for (const [key, value] of entries) await cache.put(key, value);
  }
  const pages = await offline.caches.api.open(offline.names.pages);
  await pages.put("/en", html("shell en"));
  await pages.put("/es", html("shell es"));
  assert.equal(await (await offline.dispatch("fetch", { request: navigation("/qualquer") }))!.text(), "shell es");
});

test("offline navigation with nothing cached returns a network error", async () => {
  const worker = loadWorker();
  const response = await worker.dispatch("fetch", { request: navigation("/") });
  assert.equal(response!.type, "error");
});

test("static files use the cache before the network, including the current shell's", async () => {
  let hits = 0;
  const worker = loadWorker({ fetch: async () => (hits++, new Response("js", { status: 200 })) });
  const shell = await worker.caches.api.open(worker.names.shell);
  await shell.put("/_next/static/chunks/shell.js", new Response("shell", { status: 200 }));
  assert.equal(await (await worker.dispatch("fetch", { request: request("/_next/static/chunks/shell.js") }))!.text(), "shell");
  const req = request("/_next/static/chunks/a.js");
  assert.equal(await (await worker.dispatch("fetch", { request: req }))!.text(), "js");
  assert.equal(await (await worker.dispatch("fetch", { request: req }))!.text(), "js");
  assert.equal(hits, 1);
  assert.ok(worker.entries(worker.names.static).has(`${ORIGIN}/_next/static/chunks/a.js`));
  assert.equal(worker.entries(worker.names.shell).size, 1);
});

test("the static cache limit drops only the oldest runtime files", async () => {
  const worker = loadWorker({ fetch: async () => new Response("js", { status: 200 }) });
  const limit = worker.get<number>("STATIC_LIMIT");
  const shell = await worker.caches.api.open(worker.names.shell);
  await shell.put("/_next/static/chunks/shell.js", new Response("shell", { status: 200 }));
  for (let i = 0; i <= limit; i++) await worker.dispatch("fetch", { request: request(`/_next/static/chunks/${i}.js`) });
  const statics = worker.entries(worker.names.static);
  assert.equal(statics.size, limit);
  assert.equal(statics.has(`${ORIGIN}/_next/static/chunks/0.js`), false);
  assert.ok(statics.has(`${ORIGIN}/_next/static/chunks/${limit}.js`));
  assert.ok(worker.entries(worker.names.shell).has(`${ORIGIN}/_next/static/chunks/shell.js`));
});

test("icons and the manifest are cached without the query string", async () => {
  const worker = loadWorker({ fetch: async () => new Response("png", { status: 200 }) });
  await worker.dispatch("fetch", { request: request("/apple-icon?abc123") });
  assert.deepEqual([...worker.entries(worker.names.assets).keys()], [`${ORIGIN}/apple-icon`]);
  const offline = loadWorker();
  const assets = await offline.caches.api.open(offline.names.assets);
  await assets.put("/apple-icon", new Response("guardado", { status: 200 }));
  assert.equal(await (await offline.dispatch("fetch", { request: request("/apple-icon?outro") }))!.text(), "guardado");
});

function precacheServer(lang: string) {
  return async (input: string | Request, init?: RequestInit) => {
    const path = pathOf(input);
    if (path.startsWith("/_next/static/")) return new Response("asset", { status: 200 });
    if (path.startsWith("/icon/") || path === "/manifest.webmanifest" || path === "/apple-icon" || path === "/favicon.ico") return new Response("bin", { status: 200 });
    const locale = new Headers(init?.headers).get("Accept-Language") ?? lang;
    return page(locale, `<script src="/_next/static/chunks/${path.slice(1) || "home"}.js"></script>`);
  };
}

test("install caches the home page with the user's cookie and the other pages of its language", async () => {
  const worker = loadWorker({ release: "r1", fetch: precacheServer("pt-BR") });
  await worker.dispatch("install", {});
  const pages = worker.entries(worker.names.pages);
  for (const key of ["/", "/pt", "/entrar", "/configuracoes", "/status", "/apoiar", "/privacidade", "/termos"]) assert.ok(pages.has(`${ORIGIN}${key}`), key);
  for (const key of ["/en", "/es", "/login", "/acceder"]) assert.equal(pages.has(`${ORIGIN}${key}`), false, key);
  const home = worker.calls.fetches.find((f) => f.url === "/")!;
  assert.equal(home.init?.credentials, undefined);
  const localized = worker.calls.fetches.find((f) => f.url === "/entrar")!;
  assert.equal(localized.init?.credentials, "omit");
  assert.equal(new Headers(localized.init?.headers).get("Accept-Language"), "pt");
  assert.ok(worker.calls.fetches.every((f) => f.init?.signal instanceof AbortSignal), "every install fetch has a timeout");
  assert.ok(worker.entries(worker.names.shell).has(`${ORIGIN}/_next/static/chunks/entrar.js`));
  assert.ok(worker.entries(worker.names.shell).has(`${ORIGIN}/_next/static/chunks/home.js`));
  assert.ok(worker.entries(worker.names.assets).has(`${ORIGIN}/icon/192`));
  assert.equal(await worker.get<() => Promise<string | null>>("preferredLocale")(), "pt");
  assert.equal(worker.calls.skipped, 1);
});

test("install fails without caching the home page and keeps the previous worker", async () => {
  const hang = (_input: string | Request, init?: RequestInit) =>
    new Promise<Response>((_, reject) => {
      const abort = () => reject(new DOMException("aborted", "AbortError"));
      if (init?.signal?.aborted) abort();
      init?.signal?.addEventListener("abort", abort);
    });
  const worker = loadWorker({ release: "new", setTimeout: instantTimeout, fetch: hang });
  await assert.rejects(worker.dispatch("install", {}));
  assert.equal(worker.calls.skipped, 0);
  assert.deepEqual(await worker.caches.api.keys(), []);
});

test("install fails when the server errors on the home page", async () => {
  const old = loadWorker({ release: "velho", fetch: precacheServer("pt-BR") });
  await old.dispatch("install", {});
  const worker = loadWorker({ release: "new", fetch: async () => html("", 500) });
  for (const [name, entries] of old.caches.store) {
    const cache = await worker.caches.api.open(name);
    for (const [key, value] of entries) await cache.put(key, value);
  }
  await assert.rejects(worker.dispatch("install", {}));
  assert.equal(worker.calls.skipped, 0);
  assert.ok(worker.entries(old.names.pages).has(`${ORIGIN}/`));
  assert.equal(worker.caches.store.has(worker.names.pages), false);
});

test("install continues when only the other pages fail", async () => {
  const server = precacheServer("pt-BR");
  const worker = loadWorker({ fetch: async (input, init) => (pathOf(input) === "/" ? server(input, init) : html("", 500)) });
  await worker.dispatch("install", {});
  assert.equal(worker.calls.skipped, 1);
  assert.ok(worker.entries(worker.names.pages).has(`${ORIGIN}/`));
});

test("install clears the fetch timers", async () => {
  const worker = loadWorker({ fetch: precacheServer("pt-BR") });
  await worker.dispatch("install", {});
  assert.ok(worker.calls.fetches.length > 0);
  assert.equal(worker.calls.timers.size, 0);
});

test("unredirect drops the redirect flag without losing the content", async () => {
  const { get } = loadWorker();
  const unredirect = get<(r: Response) => Promise<Response>>("unredirect");
  const redirected = html("final");
  Object.defineProperty(redirected, "redirected", { value: true });
  const clean = await unredirect(redirected);
  assert.equal(clean.redirected, false);
  assert.equal(clean.headers.get("Content-Type"), "text/html");
  assert.equal(await clean.text(), "final");
});

test("activate deletes old caches, keeps the previous shell's files and claims the tabs", async () => {
  const worker = loadWorker({ release: "new" });
  const oldShell = await worker.caches.api.open("nexus-shell-velho");
  await oldShell.put("/_next/static/chunks/velho.js", new Response("velho", { status: 200 }));
  await worker.caches.api.open("nexus-pages-velho");
  await worker.caches.api.open("outra-lib");
  await worker.dispatch("activate", {});
  assert.deepEqual((await worker.caches.api.keys()).sort(), [worker.names.static, "outra-lib"].sort());
  assert.ok(worker.entries(worker.names.static).has(`${ORIGIN}/_next/static/chunks/velho.js`));
  assert.equal(worker.calls.claimed, 1);
});

test("push shows the payload's notification", async () => {
  const worker = loadWorker();
  await worker.dispatch("push", { data: { json: () => ({ title: "Oi", body: "Corpo", tag: "x:08:00", url: "/" }) } });
  const [shown] = worker.calls.notifications as { title: string; opts: { icon: string; tag: string; data: { url: string } } }[];
  assert.equal(shown.title, "Oi");
  assert.equal(shown.opts.icon, "/icon/192");
  assert.equal(shown.opts.tag, "x:08:00");
  assert.equal(shown.opts.data.url, "/");
});

test("push with an invalid payload still shows a notification", async () => {
  const worker = loadWorker();
  await worker.dispatch("push", { data: { json: () => { throw new SyntaxError("x"); } } });
  await worker.dispatch("push", {});
  assert.equal(worker.calls.notifications.length, 2);
});

const subscription = (endpoint: string) => ({
  endpoint,
  options: { applicationServerKey: new Uint8Array([1, 2, 3]).buffer },
  toJSON: () => ({ endpoint, expirationTime: null, keys: { p256dh: "p", auth: "a" } }),
});

test("pushsubscriptionchange sends the new subscription and removes the old one", async () => {
  const worker = loadWorker({ fetch: async () => new Response(null, { status: 204 }) });
  await worker.dispatch("pushsubscriptionchange", { oldSubscription: subscription("https://push.test/old"), newSubscription: subscription("https://push.test/new") });
  const sent = worker.calls.fetches.map((f) => ({ url: f.url, method: f.init?.method, body: JSON.parse(String(f.init?.body)) }));
  assert.deepEqual(sent[0].url, "/api/push/subscribe");
  assert.equal(sent[0].method, "POST");
  assert.equal(sent[0].body.endpoint, "https://push.test/new");
  assert.equal(typeof sent[0].body.timeZone, "string");
  assert.equal("locale" in sent[0].body, false);
  assert.deepEqual(sent[1], { url: "/api/push/subscribe", method: "DELETE", body: { endpoint: "https://push.test/old" } });
});

test("pushsubscriptionchange without a new subscription subscribes again with the same key", async () => {
  const options: unknown[] = [];
  const worker = loadWorker({
    fetch: async () => new Response(null, { status: 204 }),
    pushManager: { subscribe: async (o) => (options.push(o), subscription("https://push.test/renewed")) },
  });
  await worker.dispatch("pushsubscriptionchange", { oldSubscription: subscription("https://push.test/old") });
  assert.equal((options[0] as { userVisibleOnly: boolean }).userVisibleOnly, true);
  assert.equal(JSON.parse(String(worker.calls.fetches[0].init?.body)).endpoint, "https://push.test/renewed");
});

test("pushsubscriptionchange without enough data does not break the worker", async () => {
  const worker = loadWorker();
  await worker.dispatch("pushsubscriptionchange", {});
  assert.equal(worker.calls.fetches.length, 0);
});

test("notificationclick opens the notification URL when there is no window", async () => {
  const worker = loadWorker();
  let closed = false;
  await worker.dispatch("notificationclick", { notification: { close: () => (closed = true), data: { url: "/apoiar" } } });
  assert.equal(closed, true);
  assert.deepEqual(worker.calls.opened, ["/apoiar"]);
});

test("notificationclick focuses the open window and navigates to the target", async () => {
  const visits: string[] = [];
  let focused = 0;
  const win = { url: `${ORIGIN}/`, focus: async () => (focused++, win), navigate: async (url: string) => void visits.push(url) };
  const worker = loadWorker({ windows: [win] });
  await worker.dispatch("notificationclick", { notification: { close: () => {}, data: { url: "/apoiar" } } });
  await worker.dispatch("notificationclick", { notification: { close: () => {} } });
  assert.equal(focused, 2);
  assert.deepEqual(visits, ["/apoiar"]);
  assert.deepEqual(worker.calls.opened, []);
});

function fakeContainer(registrations: { unregister: () => Promise<boolean> }[] = []) {
  const registered: unknown[] = [];
  return {
    registered,
    container: {
      register: async (...args: unknown[]) => void registered.push(args),
      getRegistrations: async () => registrations,
    },
  };
}

test("syncServiceWorker registers the worker with the deploy version in production", async () => {
  const { container, registered } = fakeContainer();
  await syncServiceWorker(container, { production: true, release: "dpl 1/2" });
  assert.deepEqual(registered, [["/sw.js?v=dpl%201%2F2", { scope: "/", updateViaCache: "none" }]]);
});

test("syncServiceWorker removes old workers in development so stale code is not served", async () => {
  let removed = 0;
  const { container, registered } = fakeContainer([{ unregister: async () => (removed++, true) }]);
  await syncServiceWorker(container, { production: false, release: "x" });
  assert.equal(removed, 1);
  assert.deepEqual(registered, []);
});

test("syncServiceWorker ignores unsupported browsers and registration failures", async () => {
  await syncServiceWorker(undefined, { production: true, release: "x" });
  await syncServiceWorker({ register: async () => Promise.reject(new Error("x")), getRegistrations: async () => [] }, { production: true, release: "x" });
});
