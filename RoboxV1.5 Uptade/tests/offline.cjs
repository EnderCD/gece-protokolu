const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."), events = {}, assets = new Map(), deleted = [];
const base = "https://robox.test/RoboxV1/", resolved = p => new URL(p, base).href;
const cache = {
  async addAll(paths) {
    for (const p of paths) {
      const file = path.join(root, p === "./" ? "index.html" : p);
      assets.set(resolved(p), fs.readFileSync(file));
    }
  },
  async match(r) {
    return assets.get(resolved(r.url || r));
  }
};
const self = {
  location: new URL(base + "sw.js"),
  addEventListener: (type, fn) => events[type] = fn,
  skipWaiting() {
  },
  clients: {
    claim() {
    }
  }
};
const caches = {
  open: async () => cache,
  keys: async () => [
    "robox:/RoboxV1/:old",
    "another-app"
  ],
  delete: async key => deleted.push(key)
};
vm.runInNewContext(fs.readFileSync(path.join(root, "sw.js"), "utf8"), {
  self,
  caches,
  location: self.location,
  URL,
  Promise,
  fetch: async () => {
    throw Error("Offline");
  }
});
async function test() {
  let p;
  events.install({ waitUntil: x => p = x });
  await p;
  events.activate({ waitUntil: x => p = x });
  await p;
  assert.deepEqual(deleted, ["robox:/RoboxV1/:old"]);
  for (const [url, mode] of [
      [
        "./?resume",
        "navigate"
      ],
      [
        "engine.js",
        "cors"
      ],
      [
        "icon-512.png",
        "cors"
      ]
    ]) {
    events.fetch({
      request: {
        method: "GET",
        url: resolved(url),
        mode
      },
      respondWith: x => p = x
    });
    assert((await p).length > 0);
  }
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g))
    assert(assets.has(resolved(url)), url);
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  for (const [, url] of css.matchAll(/url\("([^"]+)"\)/g))
    assert(assets.has(resolved(url)), url);
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest")));
  for (const icon of manifest.icons) {
    let data = assets.get(resolved(icon.src));
    assert.equal(data.readUInt32BE(16), parseInt(icon.sizes));
  }
  console.log("PASS complete cache list, scoped cleanup, offline navigation fallback and asset responses (simulated network)");
}
test().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
