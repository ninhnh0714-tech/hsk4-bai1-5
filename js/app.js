// Điểm khởi động: nạp dữ liệu, dựng thanh điều hướng, chuyển màn hình.
import { $, el, esc, ICON } from './dom.js';
import { loadData, LESSONS } from './data.js';
import { S, store } from './store.js';
import { closePop } from './popup.js';
import { clearAudioBar } from './audio.js';
import { viewText } from './views/text.js';
import { viewVocab, resetVocabView } from './views/vocab.js';
import { viewGrammar } from './views/grammar.js';
import { viewListen, resetListenView } from './views/listen.js';
import { viewQuiz, resetQuizView } from './views/quiz.js';

const MODES = [
  ['text', 'Bài học & hội thoại', ICON.book, viewText],
  ['vocab', 'Từ vựng · Flashcard', ICON.cards, viewVocab],
  ['gram', 'Ngữ pháp', ICON.gram, viewGrammar],
  ['listen', 'Luyện nghe', ICON.ear, viewListen],
  ['quiz', 'Kiểm tra', ICON.quiz, viewQuiz]
];

function resetViews() {
  resetVocabView();
  resetListenView();
  resetQuizView();
}

function buildNav() {
  const ln = $('#lessonNav');
  ln.innerHTML = '';
  LESSONS.forEach((l, i) => {
    const b = el('button', 'lsn');
    b.setAttribute('aria-current', i === S.lesson ? 'true' : 'false');
    b.innerHTML =
      '<span class="n">' + (i + 1) + '</span>' +
      '<span class="t"><b>' + esc(l.title_cn) + '</b><i>' + esc(l.title_vi) + '</i></span>';
    b.onclick = () => {
      S.lesson = i;
      S.track = 0;
      store.set('lesson', i);
      resetViews();
      render();
    };
    ln.appendChild(b);
  });

  const mn = $('#modeNav');
  mn.innerHTML = '';
  MODES.forEach(([key, label, icon]) => {
    const b = el('button', 'navbtn', icon + '<span>' + label + '</span>');
    b.setAttribute('aria-current', key === S.mode ? 'true' : 'false');
    b.onclick = () => {
      S.mode = key;
      resetViews();
      render();
    };
    mn.appendChild(b);
  });
}

export function render() {
  closePop();
  buildNav();
  // Chỉ hai màn hình có audio; các màn khác dọn thanh phát đi.
  if (S.mode !== 'text' && S.mode !== 'listen') clearAudioBar();
  const mode = MODES.find((m) => m[0] === S.mode);
  mode[3](render);
  scrollTo({ top: 0, behavior: 'instant' });
}

function initTheme() {
  const saved = store.get('theme', null);
  if (saved) document.documentElement.setAttribute('data-theme', saved);
  $('#themeBtn').onclick = () => {
    const cur = document.documentElement.getAttribute('data-theme');
    const next = cur === 'dark' ? 'light'
      : cur === 'light' ? 'dark'
      : matchMedia('(prefers-color-scheme: dark)').matches ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    store.set('theme', next);
  };
}

async function boot() {
  try {
    await loadData();
  } catch (e) {
    $('#main').innerHTML =
      '<p class="empty">Không nạp được dữ liệu bài học.<br>' +
      'Nếu đang mở file trực tiếp từ ổ đĩa, hãy chạy qua một web server (xem README).</p>';
    return;
  }
  if (S.lesson >= LESSONS.length) S.lesson = 0;
  initTheme();
  render();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

boot();
