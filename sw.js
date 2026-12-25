// Service worker: cho phép mở app khi mất mạng và không tải lại audio đã nghe.
// Đổi CACHE_VERSION mỗi khi sửa code để trình duyệt lấy bản mới.
const CACHE_VERSION = 'hsk4-v3';
const SHELL = 'shell-' + CACHE_VERSION;
const MEDIA = 'media-' + CACHE_VERSION;

const SHELL_FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/tokens.css', 'css/base.css', 'css/layout.css', 'css/components.css', 'css/views.css',
  'js/app.js', 'js/dom.js', 'js/data.js', 'js/store.js', 'js/speech.js', 'js/popup.js', 'js/audio.js', 'js/render.js',
  'js/views/text.js', 'js/views/vocab.js', 'js/views/grammar.js', 'js/views/listen.js', 'js/views/quiz.js', 'js/views/workbook.js',
  'data/lessons.json', 'data/dict.json', 'data/workbook.json',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(SHELL).then((c) => c.addAll(SHELL_FILES)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.endsWith(CACHE_VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // font Google: để trình duyệt tự lo

  // Audio: lưu lại sau lần nghe đầu tiên (file lớn, không tải sẵn).
  if (url.pathname.endsWith('.mp3')) {
    e.respondWith(
      caches.open(MEDIA).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok && res.status === 200) cache.put(req, res.clone());
        return res;
      })
    );
    return;
  }

  // Phần còn lại: lấy cache trước, đồng thời cập nhật ngầm.
  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res.ok) caches.open(SHELL).then((c) => c.put(req, res.clone()));
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
