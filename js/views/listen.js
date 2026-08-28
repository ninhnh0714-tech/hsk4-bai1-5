// Màn hình "Luyện nghe": chữ Hán bị làm mờ, mở dần từng câu để đối chiếu.
import { $, el } from '../dom.js';
import { LESSONS } from '../data.js';
import { S } from '../store.js';
import { renderLine, pageHead, trackChips } from '../render.js';
import { mountAudio } from '../audio.js';

let revealed = 0;

export function resetListenView() {
  revealed = 0;
}

export function viewListen() {
  const l = LESSONS[S.lesson];
  const t = l.texts[S.track] || l.texts[0];
  const m = $('#main');
  m.innerHTML = '';

  m.appendChild(pageHead('Luyện nghe'));
  m.appendChild(trackChips((i) => { S.track = i; revealed = 0; viewListen(); }, true));

  const tb = el('div', 'toolbar');
  const next = el('button', 'btn', 'Hiện câu tiếp theo');
  next.onclick = () => { revealed = Math.min(t.lines.length, revealed + 1); viewListen(); };
  const all = el('button', 'btn ghost', 'Hiện tất cả');
  all.onclick = () => { revealed = t.lines.length; viewListen(); };
  const hide = el('button', 'btn ghost', 'Ẩn lại');
  hide.onclick = () => { revealed = 0; viewListen(); };
  tb.append(next, all, hide);
  tb.appendChild(el('span', 'note', 'Nghe trước, rồi mở dần từng câu để đối chiếu'));
  m.appendChild(tb);

  const card = el('div', 'card pad hidden-han');
  const grid = el('div', 'linegrid');
  t.lines.forEach((line, i) => {
    const open = i < revealed;
    const row = renderLine(line, t.type === 'reading', { pinyin: open, vi: open });
    if (open) row.classList.add('revealed');
    grid.appendChild(row);
  });
  card.appendChild(grid);
  m.appendChild(card);

  mountAudio(t);
}
