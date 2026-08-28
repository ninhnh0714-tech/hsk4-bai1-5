// Màn hình "Từ vựng": danh sách hoặc flashcard.
import { $, el, shuffle } from '../dom.js';
import { lessonVocab } from '../data.js';
import { S, saveKnown } from '../store.js';
import { vocabRow, pageHead } from '../render.js';
import { say } from '../speech.js';

let fc = null; // trạng thái flashcard: {i, cards, flipped} — null = đang xem danh sách

export function resetVocabView() {
  fc = null;
}

export function viewVocab() {
  const list = lessonVocab(S.lesson);
  const m = $('#main');
  m.innerHTML = '';
  m.appendChild(pageHead('Từ vựng'));

  const known = list.filter((v) => S.known.has(v.hanzi)).length;
  const tb = el('div', 'toolbar');
  const seg = el('div', 'seg');
  ['Danh sách', 'Flashcard'].forEach((label, i) => {
    const b = el('button', null, label);
    b.setAttribute('aria-current', (fc ? 1 : 0) === i ? 'true' : 'false');
    b.onclick = () => {
      fc = i === 1 ? { i: 0, cards: shuffle(list), flipped: false } : null;
      viewVocab();
    };
    seg.appendChild(b);
  });
  tb.appendChild(seg);
  tb.appendChild(el('span', 'note', known + '/' + list.length + ' từ đã thuộc'));
  m.appendChild(tb);

  if (!fc) {
    const g = el('div', 'vgrid');
    list.forEach((v) => g.appendChild(vocabRow(v, viewVocab)));
    m.appendChild(g);
    return;
  }

  if (fc.i >= fc.cards.length) {
    const done = el('div', 'card pad');
    done.style.textAlign = 'center';
    done.innerHTML = '<div class="score">' + fc.cards.length + '</div><p>Đã xem hết thẻ của bài này.</p>';
    const again = el('button', 'btn', 'Học lại (xáo thẻ)');
    again.onclick = () => { fc = { i: 0, cards: shuffle(list), flipped: false }; viewVocab(); };
    done.appendChild(again);
    m.appendChild(done);
    return;
  }

  const v = fc.cards[fc.i];
  const wrap = el('div', 'fc-wrap');
  wrap.appendChild(el('div', 'progress', '<i style="width:' + (fc.i / fc.cards.length) * 100 + '%"></i>'));

  const card = el('div', 'fc');
  card.innerHTML = fc.flipped
    ? '<div><div class="big">' + v.hanzi + '</div><div class="pyv">' + v.pinyin + '</div>' +
      '<div class="mn">' + v.vi + '</div><div class="hint">Chạm để lật lại</div></div>'
    : '<div><div class="big">' + v.hanzi + '</div><div class="hint">Chạm để xem pinyin &amp; nghĩa</div></div>';
  card.onclick = () => { fc.flipped = !fc.flipped; viewVocab(); };
  wrap.appendChild(card);

  const row = el('div', 'toolbar');
  row.style.justifyContent = 'center';
  const sayBtn = el('button', 'btn ghost', 'Nghe từ');
  sayBtn.onclick = () => say(v.hanzi);
  const again = el('button', 'btn ghost', 'Cần ôn lại');
  again.onclick = () => { S.known.delete(v.hanzi); saveKnown(); fc.i++; fc.flipped = false; viewVocab(); };
  const ok = el('button', 'btn', 'Đã thuộc');
  ok.onclick = () => { S.known.add(v.hanzi); saveKnown(); fc.i++; fc.flipped = false; viewVocab(); };
  row.append(sayBtn, again, ok);
  wrap.appendChild(row);
  wrap.appendChild(el('span', 'note', 'Thẻ ' + (fc.i + 1) + ' / ' + fc.cards.length));
  m.appendChild(wrap);
}
