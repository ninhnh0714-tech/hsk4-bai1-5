// Thanh phát audio dưới màn hình. Mỗi phần bài khóa là một file trong audio/.
import { $, el, esc, ICON } from './dom.js';

export const AUDIO_DIR = 'audio/';
let audio = null;
let currentSrc = null;

const fmt = (s) => (isFinite(s) ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '–:––');

export function stopAudio() {
  if (audio) audio.pause();
}

export function clearAudioBar() {
  stopAudio();
  const bar = $('#audioBar');
  if (bar) bar.innerHTML = '';
}

/** Dựng thanh phát cho một phần bài khóa (text.id ví dụ "01-1") */
export function mountAudio(text) {
  const bar = $('#audioBar');
  const src = AUDIO_DIR + text.id + '.mp3';

  if (!audio) {
    audio = new Audio();
    audio.preload = 'metadata';
  }
  if (currentSrc !== src) {
    currentSrc = src;
    audio.src = src;
  }

  bar.innerHTML = '';
  const wrap = el('div', 'abar');
  const inner = el('div', 'abar-in');

  const playBtn = el('button', 'play', audio.paused ? ICON.play : ICON.pause);
  playBtn.setAttribute('aria-label', 'Phát hoặc tạm dừng');

  const meta = el('div', 'meta',
    '<b>' + esc(text.heading_cn || (text.type === 'reading' ? '短文' : '对话')) + '</b>' +
    '<span>' + esc(text.id) + '.mp3</span>');

  const scrub = el('div', 'scrub');
  const cur = el('span', 'time', '0:00');
  const range = document.createElement('input');
  range.type = 'range';
  range.min = 0;
  range.max = 100;
  range.value = 0;
  range.setAttribute('aria-label', 'Tua');
  const dur = el('span', 'time', '–:––');
  scrub.append(cur, range, dur);

  const speed = el('div', 'seg');
  [0.75, 1, 1.25].forEach((rate) => {
    const b = el('button', null, rate + '×');
    b.setAttribute('aria-pressed', audio.playbackRate === rate ? 'true' : 'false');
    b.onclick = () => {
      audio.playbackRate = rate;
      [...speed.children].forEach((x) => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', 'true');
    };
    speed.appendChild(b);
  });

  const loop = el('button', 'chip', 'Lặp lại');
  loop.setAttribute('aria-pressed', audio.loop ? 'true' : 'false');
  loop.onclick = () => {
    audio.loop = !audio.loop;
    loop.setAttribute('aria-pressed', audio.loop ? 'true' : 'false');
  };

  inner.append(playBtn, meta, scrub, speed, loop);
  wrap.appendChild(inner);
  bar.appendChild(wrap);

  playBtn.onclick = () => {
    if (audio.paused) {
      audio.play().catch(() => {
        meta.innerHTML = '<b>Không mở được file</b><span>' + esc(text.id) + '.mp3</span>';
      });
    } else {
      audio.pause();
    }
  };
  audio.onplay = () => (playBtn.innerHTML = ICON.pause);
  audio.onpause = () => (playBtn.innerHTML = ICON.play);
  audio.onloadedmetadata = () => (dur.textContent = fmt(audio.duration));
  audio.ontimeupdate = () => {
    cur.textContent = fmt(audio.currentTime);
    if (audio.duration) range.value = (audio.currentTime / audio.duration) * 100;
  };
  range.oninput = () => {
    if (audio.duration) audio.currentTime = (range.value / 100) * audio.duration;
  };
  if (audio.readyState > 0) dur.textContent = fmt(audio.duration);
}
