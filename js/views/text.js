// Màn hình "Bài học & hội thoại".
import { $, el, esc, toggle } from '../dom.js';
import { LESSONS } from '../data.js';
import { S, store } from '../store.js';
import { renderLine, vocabRow, pageHead, trackChips } from '../render.js';
import { mountAudio } from '../audio.js';

export function viewText(rerender) {
  const l = LESSONS[S.lesson];
  const t = l.texts[S.track] || l.texts[0];
  const m = $('#main');
  m.innerHTML = '';

  m.appendChild(pageHead('Bài học'));
  m.appendChild(trackChips((i) => { S.track = i; viewText(rerender); }));

  const tb = el('div', 'toolbar');
  tb.appendChild(toggle('Pinyin', S.showPinyin, (v) => { S.showPinyin = v; store.set('showPinyin', v); viewText(rerender); }));
  tb.appendChild(toggle('Dịch nghĩa', S.showVi, (v) => { S.showVi = v; store.set('showVi', v); viewText(rerender); }));
  tb.appendChild(el('span', 'note', 'Chạm vào từ để tra nghĩa'));
  m.appendChild(tb);

  const card = el('div', 'card pad');
  if (t.heading_vi) card.appendChild(el('p', 'qsub', esc(t.heading_vi)));
  const grid = el('div', 'linegrid');
  t.lines.forEach((line) => grid.appendChild(renderLine(line, t.type === 'reading')));
  card.appendChild(grid);
  m.appendChild(card);

  const vsec = el('div');
  vsec.style.marginTop = '22px';
  vsec.appendChild(el('p', 'eyebrow', 'Từ mới của phần này'));
  const vg = el('div', 'vgrid');
  (t.vocab || [])
    .concat((t.proper_nouns || []).map((p) => ({ ...p, pos: 'riêng' })))
    .forEach((v) => vg.appendChild(vocabRow(v, () => viewText(rerender))));
  vsec.appendChild(vg);
  m.appendChild(vsec);

  mountAudio(t);
}
