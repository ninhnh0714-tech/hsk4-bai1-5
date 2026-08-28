// Popup tra nghĩa khi chạm vào một từ trong bài khóa.
import { $, el, esc, ICON } from './dom.js';
import { lookup } from './data.js';
import { say } from './speech.js';

export function closePop() {
  const root = $('#popRoot');
  if (root) root.innerHTML = '';
}

export function showPop(anchor, word) {
  const info = lookup(word);
  closePop();
  const root = $('#popRoot');

  const backdrop = el('div', 'backdrop');
  backdrop.onclick = closePop;
  root.appendChild(backdrop);

  const p = el('div', 'pop');
  p.innerHTML =
    '<div class="hz">' + esc(word) + '</div>' +
    (info
      ? '<div class="pyv">' + esc(info.pinyin) + '</div><div class="mn">' + esc(info.vi) + '</div>' +
        (info.key ? '<span class="tag">Từ mới trong sách</span>' : '')
      : '<div class="mn" style="color:var(--muted)">Chưa có trong từ điển của app.</div>') +
    '<div class="say"><button class="iconbtn" title="Nghe">' + ICON.sound + '</button></div>';
  root.appendChild(p);

  $('.say button', p).onclick = (e) => {
    e.stopPropagation();
    say(word);
  };

  // Đặt popup ngay dưới từ được chạm, lật lên trên nếu không đủ chỗ.
  const r = anchor.getBoundingClientRect();
  const pw = p.offsetWidth;
  const ph = p.offsetHeight;
  const left = Math.min(Math.max(8, r.left + r.width / 2 - pw / 2), innerWidth - pw - 8);
  let top = r.bottom + 8;
  if (top + ph > innerHeight - 8) top = Math.max(8, r.top - ph - 8);
  p.style.left = left + 'px';
  p.style.top = top + 'px';
}

addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closePop();
});
