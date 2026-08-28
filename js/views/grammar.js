// Màn hình "Ngữ pháp": các điểm 注释 và mục 比一比 của bài.
import { $, el, esc, toggle } from '../dom.js';
import { LESSONS } from '../data.js';
import { S, store } from '../store.js';
import { renderLine, pageHead } from '../render.js';

export function viewGrammar() {
  const l = LESSONS[S.lesson];
  const m = $('#main');
  m.innerHTML = '';
  m.appendChild(pageHead('Ngữ pháp'));

  const tb = el('div', 'toolbar');
  tb.appendChild(toggle('Pinyin', S.showPinyin, (v) => { S.showPinyin = v; store.set('showPinyin', v); viewGrammar(); }));
  tb.appendChild(toggle('Dịch nghĩa', S.showVi, (v) => { S.showVi = v; store.set('showVi', v); viewGrammar(); }));
  m.appendChild(tb);

  (l.grammar || []).forEach((g, i) => {
    const d = el('details', 'gpoint');
    if (i === 0) d.open = true;
    const s = el('summary');
    s.innerHTML = '<span class="gn">' + (i + 1) + '</span><b>' + esc(g.point) + '</b>';
    d.appendChild(s);

    const body = el('div', 'gbody');
    if (g.explain_vi) body.appendChild(el('p', null, esc(g.explain_vi)));
    (g.examples || []).forEach((e) => {
      const ex = el('div', 'ex');
      ex.appendChild(renderLine({ speaker: '', cn: e.cn, pinyin: e.pinyin, vi: e.vi, seg: e.seg }, true));
      body.appendChild(ex);
    });
    d.appendChild(body);
    m.appendChild(d);
  });
}
