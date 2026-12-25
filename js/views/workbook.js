// Màn hình "Bài tập": 50 câu mỗi bài lấy từ sách bài tập (nghe, đọc, viết).
import { $, el, esc, isHan } from '../dom.js';
import { LESSONS, KEYWORDS, loadWorkbook, lookup } from '../data.js';
import { S, store } from '../store.js';
import { pageHead } from '../render.js';
import { showPop } from '../popup.js';
import { mountAudio, clearAudioBar } from '../audio.js';

const LETTERS = 'ABCDE';
const IMAGE_DIR = 'images/wb/';

// Mỗi phần: [khóa, nhãn, câu, hướng dẫn, số thứ tự file nghe (nếu có)]
const PARTS = [
  ['tf', 'Nghe 1', '1–5', 'Nghe đoạn văn rồi xét câu ★ đúng (√) hay sai (×).', 1],
  ['dialogs', 'Nghe 2', '6–12', 'Nghe hội thoại ngắn rồi chọn đáp án đúng.', 2],
  ['passages', 'Nghe 3', '13–22', 'Nghe hội thoại dài và đoạn văn rồi chọn đáp án đúng.', 3],
  ['banks', 'Đọc 1', '23–30', 'Chọn từ trong khung điền vào chỗ trống. Mỗi từ dùng tối đa một lần.'],
  ['order', 'Đọc 2', '31–34', 'Bấm các vế câu theo đúng thứ tự. Bấm lại để bỏ chọn.'],
  ['reading', 'Đọc 3', '35–43', 'Đọc đoạn văn rồi chọn đáp án đúng.'],
  ['build', 'Viết 1', '44–48', 'Bấm các từ để ghép thành câu hoàn chỉnh. Bấm lại để bỏ chọn.'],
  ['picture', 'Viết 2', '49–50', 'Nhìn tranh, dùng từ cho sẵn viết một câu rồi so với câu mẫu.']
];

let part = 0;
let request = 0; // bỏ qua kết quả nạp dữ liệu của lần mở màn hình trước

// Bài làm: { "<số bài>-<phần>": { ans: { <số câu>: … }, done: true/false } }
const work = store.get('workbook', {});

export function resetWorkbookView() {
  part = 0;
}

export async function viewWorkbook() {
  const m = $('#main');
  const id = ++request;
  m.innerHTML = '';
  m.appendChild(pageHead('Bài tập'));

  let book;
  try {
    book = await loadWorkbook();
  } catch (e) {
    if (id === request) m.appendChild(el('p', 'empty', 'Không nạp được phần bài tập. Kiểm tra kết nối mạng rồi mở lại.'));
    return;
  }
  // Người dùng đã chuyển màn hình trong lúc chờ nạp.
  if (id !== request || S.mode !== 'work') return;

  const lesson = book[S.lesson];
  if (!lesson) {
    clearAudioBar();
    m.appendChild(el('p', 'empty', 'Bài này chưa có phần bài tập.'));
    return;
  }
  m.appendChild(partChips(lesson));
  const [key, , , hint, track] = PARTS[part];
  m.appendChild(el('p', 'note wb-hint', esc(hint)));

  if (track) {
    const no = String(lesson.lesson_no).padStart(2, '0');
    mountAudio({ id: 'wb/' + no + '-' + track, heading_cn: '听力 · 第' + '一二三'[track - 1] + '部分' });
  } else {
    clearAudioBar();
  }

  renderPart(m, lesson, key);
}

/* ---------- Trạng thái bài làm ---------- */

const workKey = (lesson, key) => lesson.lesson_no + '-' + key;

function getWork(lesson, key) {
  return work[workKey(lesson, key)] || { ans: {}, done: false };
}

function saveWork(lesson, key, w) {
  work[workKey(lesson, key)] = w;
  store.set('workbook', work);
}

/** Danh sách câu của một phần, dạng phẳng */
function itemsOf(lesson, key) {
  if (key === 'banks') return lesson.banks.flatMap((b) => b.items);
  if (key === 'reading') return lesson.reading.flatMap((r) => r.items);
  return lesson[key];
}

// So câu ghép với đáp án: bỏ qua dấu câu và khoảng trắng.
const plain = (s) => s.replace(/[\s，。？！、；：,.?!]/g, '');

function isRight(key, item, ans) {
  if (ans === undefined || ans === null) return false;
  if (key === 'order') return ans.join() === item.a.join();
  if (key === 'build') return plain(ans.map((i) => item.words[i]).join('')) === plain(item.a);
  return ans === item.a;
}

function isAnswered(key, item, ans) {
  if (key === 'order') return !!ans && ans.length === item.parts.length;
  if (key === 'build') return !!ans && ans.length === item.words.length;
  if (key === 'picture') return !!ans && ans.trim() !== '';
  return ans !== undefined && ans !== null;
}

/* ---------- Khung chung ---------- */

function partChips(lesson) {
  const wrap = el('div', 'tracks');
  PARTS.forEach(([key, label, range], i) => {
    const w = getWork(lesson, key);
    const items = itemsOf(lesson, key);
    const status = !w.done ? 'Câu ' + range
      : key === 'picture' ? 'Đã làm'
      : 'Đúng ' + items.filter((it) => isRight(key, it, w.ans[it.n])).length + '/' + items.length;
    const b = el('button', 'trk part' + (w.done ? ' done' : ''),
      '<span class="lbl"><b>' + esc(label) + '</b><i>' + esc(status) + '</i></span>');
    b.setAttribute('aria-current', i === part ? 'true' : 'false');
    b.onclick = () => { part = i; viewWorkbook(); };
    wrap.appendChild(b);
  });
  return wrap;
}

function renderPart(m, lesson, key) {
  const w = getWork(lesson, key);
  const items = itemsOf(lesson, key);
  const list = el('div', 'wb-list');

  const footer = el('div', 'wb-foot');
  const check = el('button', 'btn', key === 'picture' ? 'Xem câu mẫu' : 'Chấm điểm');
  const count = el('span', 'note');
  const refresh = () => {
    const n = items.filter((it) => isAnswered(key, it, w.ans[it.n])).length;
    count.textContent = 'Đã làm ' + n + '/' + items.length + ' câu';
    check.disabled = n === 0;
  };
  const setAnswer = (item, value) => {
    w.ans[item.n] = value;
    saveWork(lesson, key, w);
    refresh();
  };

  const ctx = { key, lesson, done: w.done, ans: w.ans, setAnswer };
  if (key === 'banks') lesson.banks.forEach((b) => list.appendChild(bankBlock(b, ctx)));
  else if (key === 'reading') lesson.reading.forEach((r) => list.appendChild(readingBlock(r, ctx)));
  else items.forEach((it) => list.appendChild(itemCard(it, ctx)));
  m.appendChild(list);

  if (w.done) {
    if (key !== 'picture') {
      const right = items.filter((it) => isRight(key, it, w.ans[it.n])).length;
      footer.appendChild(el('span', 'wb-score', right + '/' + items.length));
    }
    const again = el('button', 'btn ghost', 'Làm lại');
    again.onclick = () => { saveWork(lesson, key, { ans: {}, done: false }); redraw(); };
    footer.appendChild(again);
    if (part < PARTS.length - 1) {
      const next = el('button', 'btn', 'Phần tiếp theo');
      next.onclick = () => { part++; redraw(); };
      footer.appendChild(next);
    }
  } else {
    check.onclick = () => { w.done = true; saveWork(lesson, key, w); redraw(); };
    footer.append(check, count);
    refresh();
  }
  m.appendChild(footer);
}

function redraw() {
  viewWorkbook();
  scrollTo({ top: 0, behavior: 'instant' });
}

/* ---------- Các dạng câu ---------- */

function itemCard(item, ctx) {
  const c = el('div', 'card pad wb-item');
  c.appendChild(itemHead(item, ctx));

  if (ctx.key === 'tf') {
    c.appendChild(el('p', 'wb-q', '★ ' + esc(item.q)));
    c.appendChild(choices(item, [['√', true], ['×', false]], ctx, 'row'));
  } else if (ctx.key === 'dialogs' || ctx.key === 'passages') {
    // Câu hỏi chỉ có trong file nghe, nên chỉ hiện sau khi chấm.
    if (ctx.done) c.appendChild(el('p', 'wb-q', esc(item.q)));
    c.appendChild(choices(item, item.opts.map((o, i) => [o, i]), ctx, 'grid'));
  } else if (ctx.key === 'order') {
    c.appendChild(orderList(item, ctx));
  } else if (ctx.key === 'build') {
    c.appendChild(buildSentence(item, ctx));
  } else {
    c.appendChild(pictureTask(item, ctx));
  }

  if (ctx.done && item.text) {
    const s = el('div', 'wb-script');
    s.appendChild(el('p', 'eyebrow', 'Lời thoại'));
    item.text.forEach((line) => s.appendChild(hanText(line)));
    c.appendChild(s);
  }
  return c;
}

function itemHead(item, ctx) {
  const right = isRight(ctx.key, item, ctx.ans[item.n]);
  const mark = !ctx.done || ctx.key === 'picture' ? ''
    : '<span class="' + (right ? 'ok' : 'no') + '">' + (right ? 'Đúng' : 'Sai') + '</span>';
  return el('div', 'qmeta', '<span>Câu ' + item.n + '</span>' + mark);
}

/** Các nút chọn một đáp án. options: [[nhãn, giá trị], …] */
function choices(item, options, ctx, layout) {
  const wrap = el('div', 'wb-opts ' + layout);
  const buttons = options.map(([label, value], i) => {
    const letter = layout === 'row' ? '' : '<span class="k">' + LETTERS[i] + '</span>';
    const b = el('button', 'opt', letter + '<span class="hz">' + esc(label) + '</span>');
    b.dataset.value = String(value);
    b.disabled = ctx.done;
    b.setAttribute('aria-pressed', ctx.ans[item.n] === value ? 'true' : 'false');
    if (ctx.done && value === item.a) b.classList.add('right');
    else if (ctx.done && value === ctx.ans[item.n]) b.classList.add('wrong');
    b.onclick = () => {
      ctx.setAnswer(item, value);
      buttons.forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    };
    wrap.appendChild(b);
    return b;
  });
  return wrap;
}

function readingBlock(group, ctx) {
  const c = el('div', 'card pad wb-item');
  c.appendChild(hanText(group.text));
  group.items.forEach((item) => {
    const q = el('div', 'wb-sub');
    q.appendChild(itemHead(item, ctx));
    q.appendChild(el('p', 'wb-q', '★ ' + esc(item.q)));
    q.appendChild(choices(item, item.opts.map((o, i) => [o, i]), ctx, 'grid'));
    c.appendChild(q);
  });
  return c;
}

/** Nhóm câu dùng chung một khung từ A–E */
function bankBlock(group, ctx) {
  const c = el('div', 'card pad wb-item');
  c.appendChild(el('p', 'wb-bank', group.bank.map((w, i) =>
    '<span><b>' + LETTERS[i] + '</b> ' + esc(w) + '</span>').join('')));
  group.items.forEach((item) => {
    const q = el('div', 'wb-sub');
    q.appendChild(itemHead(item, ctx));
    const blanks = [];
    const fill = () => blanks.forEach((b) => {
      const i = ctx.ans[item.n];
      b.textContent = i === undefined ? '　　' : group.bank[i];
    });
    item.lines.forEach((line) => {
      const p = el('p', 'wb-q');
      const [before, after] = line.split('（）');
      p.append(before);
      if (after !== undefined) {
        const blank = el('span', 'wb-blank');
        blanks.push(blank);
        p.append(blank, after);
      }
      q.appendChild(p);
    });
    fill();
    const opts = choices(item, group.bank.map((w, i) => [w, i]), ctx, 'row');
    opts.addEventListener('click', fill);
    q.appendChild(opts);
    c.appendChild(q);
  });
  return c;
}

/** Sắp xếp 3 vế câu: bấm lần lượt theo thứ tự */
function orderList(item, ctx) {
  const wrap = el('div', 'wb-opts');
  const draw = () => {
    const picked = ctx.ans[item.n] || [];
    wrap.innerHTML = '';
    item.parts.forEach((p, i) => {
      const at = picked.indexOf(i);
      const b = el('button', 'opt',
        '<span class="k">' + (at < 0 ? '·' : at + 1) + '</span>' +
        '<span class="hz">' + LETTERS[i] + '　' + esc(p) + '</span>');
      b.disabled = ctx.done;
      b.setAttribute('aria-pressed', at < 0 ? 'false' : 'true');
      b.onclick = () => {
        ctx.setAnswer(item, at < 0 ? [...picked, i] : picked.filter((x) => x !== i));
        draw();
      };
      wrap.appendChild(b);
    });
  };
  draw();
  if (ctx.done) {
    wrap.appendChild(el('p', 'wb-answer',
      '<b>Đáp án ' + item.a.map((i) => LETTERS[i]).join('') + '</b>' +
      esc(item.a.map((i) => item.parts[i]).join('，'))));
  }
  return wrap;
}

/** Ghép từ thành câu */
function buildSentence(item, ctx) {
  const wrap = el('div');
  const draw = () => {
    const picked = ctx.ans[item.n] || [];
    wrap.innerHTML = '';
    const chip = (i, onPick) => {
      const b = el('button', 'wb-word', esc(item.words[i]));
      b.disabled = ctx.done;
      b.onclick = () => { ctx.setAnswer(item, onPick); draw(); };
      return b;
    };
    const line = el('div', 'wb-line');
    picked.forEach((i) => line.appendChild(chip(i, picked.filter((x) => x !== i))));
    if (!picked.length) line.appendChild(el('span', 'note', ctx.done ? 'Chưa trả lời' : 'Câu của bạn'));
    wrap.appendChild(line);

    const rest = el('div', 'wb-words');
    item.words.forEach((_, i) => {
      if (!picked.includes(i)) rest.appendChild(chip(i, [...picked, i]));
    });
    if (rest.children.length) wrap.appendChild(rest);
  };
  draw();
  if (ctx.done) wrap.appendChild(el('p', 'wb-answer', '<b>Đáp án</b>' + esc(item.a)));
  return wrap;
}

/** Nhìn tranh viết câu: không chấm điểm, chỉ đối chiếu câu mẫu */
function pictureTask(item, ctx) {
  const wrap = el('div', 'wb-pic');
  const img = document.createElement('img');
  img.src = IMAGE_DIR + String(ctx.lesson.lesson_no).padStart(2, '0') + '-' + item.n + '.jpg';
  img.alt = 'Tranh câu ' + item.n;
  wrap.appendChild(img);

  const side = el('div', 'body');
  side.appendChild(el('p', 'wb-word-given', 'Từ: <b>' + esc(item.word) + '</b>'));
  const input = document.createElement('textarea');
  input.rows = 2;
  input.lang = 'zh';
  input.placeholder = 'Viết câu của bạn';
  input.setAttribute('aria-label', 'Câu ' + item.n);
  input.value = ctx.ans[item.n] || '';
  input.readOnly = ctx.done;
  input.oninput = () => ctx.setAnswer(item, input.value);
  side.appendChild(input);
  if (ctx.done) side.appendChild(el('p', 'wb-answer', '<b>Câu mẫu</b>' + esc(item.a)));
  wrap.appendChild(side);
  return wrap;
}

/** Đoạn chữ Hán đã tách từ bằng dấu "|", chạm vào từ để tra nghĩa */
function hanText(text) {
  const p = el('p', 'wb-text');
  text.split('|').forEach((word) => {
    if (!isHan(word) || !lookup(word)) {
      p.append(word);
      return;
    }
    const b = el('button', 'tk' + (KEYWORDS.has(word) ? ' key' : ''), esc(word));
    b.onclick = (e) => { e.stopPropagation(); showPop(b, word); };
    p.appendChild(b);
  });
  return p;
}
