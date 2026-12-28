const CACHE_NAME = "nepali-patro-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./css/themes.css",
  "./css/styles.css",
  "./data/calendar-data.js",
  "./data/festivals.js",
  "./data/rashifal.js",
  "./data/themes.js",
  "./js/bs-converter.js",
  "./js/app.js"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)));
});

self.addEventListener("fetch", (e) => {
  e.respondWith(caches.match(e.request).then((res) => res || fetch(e.request)));
});
