// Các khối giao diện dùng lại ở nhiều màn hình.
import { el, esc, isHan, ICON } from './dom.js';
import { KEYWORDS, LESSONS } from './data.js';
import { S, saveKnown } from './store.js';
import { showPop } from './popup.js';
import { say } from './speech.js';

/**
 * Một dòng hội thoại / một câu trong bài đọc.
 * opts: {pinyin, vi} — ép hiển thị pinyin/dịch bất kể thiết lập chung (dùng cho luyện nghe).
 */
export function renderLine(line, isReading, opts = {}) {
  const showPinyin = opts.pinyin !== undefined ? opts.pinyin : S.showPinyin;
  const showVi = opts.vi !== undefined ? opts.vi : S.showVi;

  const row = el('div', 'line' + (isReading ? ' reading' : ''));
  row.appendChild(el('div', 'spk', esc(line.speaker || '')));

  const body = el('div');
  if (showPinyin && line.pinyin) body.appendChild(el('div', 'py', esc(line.pinyin)));

  const han = el('div', 'han');
  (line.seg || [line.cn]).forEach((word) => {
    if (isHan(word)) {
      const b = el('button', 'tk' + (KEYWORDS.has(word) ? ' key' : ''), esc(word));
      b.onclick = (e) => {
        e.stopPropagation();
        showPop(b, word);
      };
      han.appendChild(b);
    } else {
      han.appendChild(el('span', 'pu', esc(word)));
    }
  });
  body.appendChild(han);

  if (showVi && line.vi) body.appendChild(el('div', 'vi', esc(line.vi)));
  row.appendChild(body);
  return row;
}

/** Một thẻ từ vựng (có nút nghe và nút đánh dấu đã thuộc) */
export function vocabRow(v, onChange) {
  const row = el('div', 'vrow' + (S.known.has(v.hanzi) ? ' known' : ''));
  const body = el('div', 'body');
  body.innerHTML =
    '<div class="hz">' + esc(v.hanzi) + '</div>' +
    '<div class="pyv">' + esc(v.pinyin) + '</div>' +
    '<div class="mn">' + (v.pos ? '<span class="pos">' + esc(v.pos) + '</span>' : '') + esc(v.vi) + '</div>';
  row.appendChild(body);

  const acts = el('div', 'acts');
  const sayBtn = el('button', 'iconbtn', ICON.sound);
  sayBtn.title = 'Nghe';
  sayBtn.onclick = () => say(v.hanzi);

  const knownBtn = el('button', 'iconbtn' + (S.known.has(v.hanzi) ? ' on' : ''), ICON.check);
  knownBtn.title = 'Đánh dấu đã thuộc';
  knownBtn.onclick = () => {
    if (S.known.has(v.hanzi)) S.known.delete(v.hanzi);
    else S.known.add(v.hanzi);
    saveKnown();
    if (onChange) onChange();
  };

  acts.append(sayBtn, knownBtn);
  row.appendChild(acts);
  return row;
}

/** Tiêu đề trang: 第N课 · <chế độ> + tên bài */
export function pageHead(modeLabel) {
  const l = LESSONS[S.lesson];
  const h = el('div', 'page-head');
  h.innerHTML =
    '<p class="eyebrow">第' + (S.lesson + 1) + '课 · ' + esc(modeLabel) + '</p>' +
    '<h1>' + esc(l.title_cn) + '</h1>' +
    '<p>' + esc(l.title_vi) + '</p>';
  return h;
}

/** Hàng chọn 5 phần bài khóa của bài hiện tại */
export function trackChips(onPick, shortLabel = false) {
  const l = LESSONS[S.lesson];
  const wrap = el('div', 'tracks');
  l.texts.forEach((tx, i) => {
    const b = el('button', 'trk');
    b.setAttribute('aria-current', i === S.track ? 'true' : 'false');
    const title = shortLabel
      ? (tx.type === 'reading' ? '短文' : '对话') + ' ' + (i + 1)
      : tx.heading_cn || (tx.type === 'reading' ? '短文' : '对话');
    b.innerHTML =
      '<span class="k">' + esc(tx.id) + '</span>' +
      '<span class="lbl"><b>' + esc(title) + '</b><i>' +
      (tx.type === 'reading' ? 'Bài đọc' : 'Hội thoại') + '</i></span>';
    b.onclick = () => onPick(i);
    wrap.appendChild(b);
  });
  return wrap;
}
