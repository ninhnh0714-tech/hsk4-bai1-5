// Màn hình "Kiểm tra": 3 dạng bài, chấm điểm ngay sau mỗi câu.
import { $, el, esc, shuffle } from '../dom.js';
import { LESSONS, lessonVocab } from '../data.js';
import { S, store } from '../store.js';
import { pageHead } from '../render.js';

const KINDS = [
  ['cn2vi', 'Hán → Việt'],
  ['vi2cn', 'Việt → Hán'],
  ['fill', 'Điền từ (bài tập sách)']
];
const MAX_Q = 12;

let quiz = null;

export function resetQuizView() {
  quiz = null;
}

function build(kind) {
  const l = LESSONS[S.lesson];
  const list = lessonVocab(S.lesson);
  const qs = [];

  if (kind === 'fill') {
    (l.exercises || []).forEach((ex) => {
      const pool = (ex.options_pool || []).filter((o) => o !== ex.answer);
      qs.push({
        type: 'fill',
        stem: (ex.sentence_cn || '').replace(/^[①-⑩\s]+/, ''),
        answer: ex.answer,
        options: shuffle([ex.answer, ...shuffle(pool).slice(0, 3)])
      });
    });
  } else {
    shuffle(list).slice(0, MAX_Q).forEach((v) => {
      const others = shuffle(list.filter((x) => x.hanzi !== v.hanzi)).slice(0, 3);
      if (kind === 'cn2vi') {
        qs.push({ type: 'cn2vi', stem: v.hanzi, sub: v.pinyin, answer: v.vi, options: shuffle([v.vi, ...others.map((o) => o.vi)]) });
      } else {
        qs.push({ type: 'vi2cn', stem: v.vi, sub: '', answer: v.hanzi, options: shuffle([v.hanzi, ...others.map((o) => o.hanzi)]) });
      }
    });
  }
  return { kind, qs: shuffle(qs), i: 0, right: 0, picked: null, wrong: [] };
}

export function viewQuiz() {
  const m = $('#main');
  m.innerHTML = '';
  m.appendChild(pageHead('Kiểm tra'));

  if (!quiz) return renderStart(m);
  if (quiz.i >= quiz.qs.length) return renderResult(m);
  renderQuestion(m);
}

function renderStart(m) {
  const tb = el('div', 'toolbar');
  KINDS.forEach(([kind, label], i) => {
    const b = el('button', 'btn' + (i === 0 ? '' : ' ghost'), label);
    b.onclick = () => { quiz = build(kind); viewQuiz(); };
    tb.appendChild(b);
  });
  m.appendChild(tb);

  const best = S.scores[S.lesson];
  const c = el('div', 'card pad');
  c.innerHTML =
    '<p style="margin:0 0 6px">Chọn một dạng bài để bắt đầu. Mỗi lượt tối đa ' + MAX_Q +
    ' câu, chấm điểm ngay sau mỗi câu.</p>' +
    (best
      ? '<p class="note" style="margin:0">Điểm cao nhất bài này: <b>' + best.right + '/' + best.total + '</b></p>'
      : '<p class="note" style="margin:0">Chưa có kết quả nào cho bài này.</p>');
  m.appendChild(c);
}

function renderQuestion(m) {
  const q = quiz.qs[quiz.i];
  const c = el('div', 'card pad q');

  c.appendChild(el('div', 'qmeta',
    '<span>Câu ' + (quiz.i + 1) + ' / ' + quiz.qs.length + '</span><span>' + quiz.right + ' đúng</span>'));
  c.appendChild(el('div', 'qstem' + (q.type === 'cn2vi' ? '' : ' small'), esc(q.stem)));
  c.appendChild(el('p', 'qsub', esc(q.sub ||
    (q.type === 'vi2cn' ? 'Chọn chữ Hán đúng' : q.type === 'fill' ? 'Chọn từ điền vào chỗ trống' : 'Chọn nghĩa tiếng Việt đúng'))));

  const opts = el('div', 'opts');
  const next = el('button', 'btn', 'Câu tiếp theo');
  next.disabled = true;
  next.style.marginTop = '16px';
  next.onclick = () => { quiz.i++; quiz.picked = null; viewQuiz(); };

  q.options.forEach((o) => {
    const b = el('button', 'opt', q.type === 'cn2vi' ? esc(o) : '<span class="hz">' + esc(o) + '</span>');
    b.onclick = () => {
      if (quiz.picked !== null) return;
      quiz.picked = o;
      [...opts.children].forEach((x) => (x.disabled = true));
      if (o === q.answer) {
        b.classList.add('right');
        quiz.right++;
      } else {
        b.classList.add('wrong');
        quiz.wrong.push(q);
        [...opts.children].forEach((x) => { if (x.textContent === q.answer) x.classList.add('right'); });
      }
      next.disabled = false;
      next.focus();
    };
    opts.appendChild(b);
  });

  c.append(opts, next);
  m.appendChild(c);
}

function renderResult(m) {
  const total = quiz.qs.length;
  const pct = total ? Math.round((quiz.right / total) * 100) : 0;
  const c = el('div', 'card pad q');
  c.style.textAlign = 'center';
  c.innerHTML =
    '<div class="score">' + quiz.right + '/' + total + '</div><p>' +
    (pct >= 80 ? 'Rất tốt!' : pct >= 50 ? 'Khá ổn, ôn lại vài từ nữa nhé.' : 'Cần ôn lại phần từ vựng bài này.') +
    '</p>';

  if (quiz.wrong.length) {
    const w = el('div');
    w.style.textAlign = 'left';
    w.style.marginTop = '14px';
    w.appendChild(el('p', 'eyebrow', 'Câu sai'));
    quiz.wrong.forEach((q) =>
      w.appendChild(el('p', null, '<span style="font-family:var(--han)">' + esc(q.stem) + '</span> — <b>' + esc(q.answer) + '</b>')));
    c.appendChild(w);
  }

  const again = el('button', 'btn', 'Làm lại');
  again.onclick = () => { quiz = null; viewQuiz(); };
  c.appendChild(again);

  const prev = S.scores[S.lesson];
  if (!prev || quiz.right / total > prev.right / prev.total) {
    S.scores[S.lesson] = { right: quiz.right, total };
    store.set('scores', S.scores);
  }
  m.appendChild(c);
}
