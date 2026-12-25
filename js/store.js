// Lưu tiến độ học vào localStorage. Bọc try/catch để không vỡ app
// khi trình duyệt chặn lưu trữ (chế độ ẩn danh, thiết lập riêng tư…).
const PREFIX = 'hsk4.';

export const store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(PREFIX + key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch (e) {
      /* bỏ qua: chỉ mất tiến độ, app vẫn chạy */
    }
  }
};

/** Trạng thái hiện tại của app */
export const S = {
  lesson: store.get('lesson', 0),   // chỉ số bài đang xem (0-19)
  mode: 'text',                     // màn hình đang mở
  track: 0,                         // phần bài khóa đang chọn (0-4)
  showPinyin: store.get('showPinyin', true),
  showVi: store.get('showVi', true),
  known: new Set(store.get('known', [])), // các từ đã đánh dấu "đã thuộc"
  scores: store.get('scores', {})         // điểm quiz cao nhất theo bài
};

export function saveKnown() {
  store.set('known', [...S.known]);
}
