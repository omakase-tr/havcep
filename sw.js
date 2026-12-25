// havcep: önce ağ, ağ yoksa son kaydedilen kopya. Böylece her güncelleme hemen gelir, internet yokken de açılır.
const C = "havcep-v2";
// İlk açılışta hepsi kaydedilir; ikinci açılış internetsiz de çalışır.
const FILES = ["./", "index.html", "styles.css", "data.js", "breeds.js", "app.js", "manifest.webmanifest", "icon.svg", "icon-180.png", "icon-512.png"];
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(C).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "no-cache" }))))); });
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("havcep-") && k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: "no-cache" })
      .then((r) => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(C).then((x) => x.put(e.request, c))); } return r; }) // hata sayfası kaydedilmez
      .catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || Response.error())
  );
});
