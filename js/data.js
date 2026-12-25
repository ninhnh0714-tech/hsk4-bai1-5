// Nạp dữ liệu bài học và từ điển từ thư mục data/.
export let LESSONS = [];
export let DICT = {};
export let KEYWORDS = new Set(); // các từ mới in trong sách (để tô màu trong bài khóa)

export async function loadData() {
  const [lessons, dict] = await Promise.all([
    fetch('data/lessons.json').then((r) => r.json()),
    fetch('data/dict.json').then((r) => r.json())
  ]);
  LESSONS = lessons;
  DICT = dict;
  KEYWORDS = new Set();
  LESSONS.forEach((l) => l.texts.forEach((t) => (t.vocab || []).forEach((v) => KEYWORDS.add(v.hanzi))));
  return { LESSONS, DICT, KEYWORDS };
}

let workbook = null;

/** Bài tập trong sách bài tập, chỉ nạp khi mở màn hình "Bài tập" */
export async function loadWorkbook() {
  if (!workbook) {
    const r = await fetch('data/workbook.json');
    if (!r.ok) throw new Error('workbook.json: ' + r.status);
    workbook = await r.json();
  }
  return workbook;
}

/** Toàn bộ từ mới của một bài (gộp 5 phần bài khóa, bỏ trùng) */
export function lessonVocab(index) {
  const out = [];
  const seen = new Set();
  LESSONS[index].texts.forEach((t) =>
    (t.vocab || []).forEach((v) => {
      if (!seen.has(v.hanzi)) {
        seen.add(v.hanzi);
        out.push(v);
      }
    })
  );
  return out;
}

/** Tra một từ trong từ điển: {hanzi, pinyin, vi, key} hoặc null */
export function lookup(word) {
  const d = DICT[word];
  if (!d) return null;
  return { hanzi: word, pinyin: d[0], vi: d[1], key: KEYWORDS.has(word) };
}
