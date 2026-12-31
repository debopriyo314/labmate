import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { resolve, relative, sep } from "node:path";

const dist = resolve("dist");
async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => {
    const path = resolve(dir, entry.name);
    return entry.isDirectory() ? walk(path) : entry.isFile() ? [path] : [];
  }));
  return nested.flat();
}

const files = (await walk(dist))
  .filter((file) => !["sw.js"].includes(relative(dist, file)) && !file.endsWith(".map"))
  .sort();
const hash = createHash("sha256");
const paths = [];
for (const file of files) {
  const path = relative(dist, file).split(sep).map(encodeURIComponent).join("/");
  paths.push("/" + path);
  hash.update(path).update(await readFile(file));
}
if (!paths.includes("/index.html") || !paths.includes("/manifest.webmanifest")) {
  throw new Error("LabMate build is missing index.html or manifest.webmanifest");
}

const workerBody = `
const CACHE_PREFIX = "labmate-shell-";
const CACHE = CACHE_PREFIX + BUILD;
const PRECACHED = new Set(ASSETS);

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS.map((url) => new Request(url, { cache: "reload" })));
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    // Retain the immediately previous shell for tabs that still reference its hashed assets.
    const previous = (await caches.keys()).filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE);
    await Promise.all(previous.slice(0, -1).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") event.waitUntil(self.skipWaiting());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // Serve a consistent, complete build of the React app for every client route.
  if (request.mode === "navigate" && !PRECACHED.has(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      return await cache.match("/index.html") || fetch(request);
    })());
    return;
  }

  if (PRECACHED.has(url.pathname) && !url.search) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      return await cache.match(request) || fetch(request);
    })());
    return;
  }

  // Older open tabs may still need a hashed asset from the previous build.
  if (url.pathname.startsWith("/assets/") && !url.search) {
    event.respondWith((async () => {
      const keys = (await caches.keys()).filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE).reverse();
      for (const key of keys) {
        const cache = await caches.open(key);
        const response = await cache.match(request);
        if (response) return response;
      }
      return fetch(request);
    })());
  }
});
`;
hash.update(workerBody);
const version = hash.digest("hex").slice(0, 20);
const worker = "const BUILD = " + JSON.stringify(version) + ";\n" +
  "const ASSETS = " + JSON.stringify(paths) + ";\n" + workerBody;
await writeFile(resolve(dist, "sw.js"), worker);
console.log("LabMate PWA: generated service worker for " + paths.length + " files (build " + version + ")");
