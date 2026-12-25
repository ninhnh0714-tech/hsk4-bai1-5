# HSK 4 · Bài 1–20

Web app học tiếng Trung theo giáo trình **《HSK标准教程 4上》** và **《4下》** (bản chú giải
tiếng Việt), bài 1 đến bài 20, kèm bài tập trong sách bài tập. Không dùng framework, không cần bước build — chỉ HTML + CSS + JavaScript
thuần (ES modules) và dữ liệu JSON.

## Tính năng

| Màn hình | Nội dung |
|---|---|
| Bài học & hội thoại | 5 phần bài khóa mỗi bài, có audio gốc. Bật/tắt pinyin và bản dịch. Chạm vào bất kỳ từ nào để tra nghĩa. |
| Từ vựng · Flashcard | Toàn bộ từ mới của bài, đánh dấu "đã thuộc", chế độ lật thẻ. |
| Ngữ pháp | Các điểm 注释 và mục 比一比, kèm ví dụ có pinyin và bản dịch. |
| Luyện nghe | Làm mờ chữ Hán, nghe trước rồi mở dần từng câu. Tốc độ 0.75× / 1× / 1.25×, lặp lại. |
| Kiểm tra | Hán → Việt, Việt → Hán, và bài tập điền từ lấy từ phần 练习 của sách. |
| Bài tập | 50 câu mỗi bài từ sách bài tập 练习册: nghe (có audio), đọc, viết. Chấm điểm từng phần, xem lại lời thoại và đáp án. |

Tiến độ học (từ đã thuộc, điểm quiz, bài tập đã làm, giao diện sáng/tối) lưu trong `localStorage` của
từng thiết bị — không đồng bộ giữa máy tính và điện thoại.

App là PWA: mở trên điện thoại rồi chọn "Thêm vào màn hình chính" là dùng được như một
ứng dụng, và chạy được cả khi mất mạng (audio nào đã nghe sẽ được lưu lại).

## Chạy ở máy mình

Vì dùng ES modules và `fetch`, **không mở trực tiếp `index.html` bằng cách nhấp đúp** —
trình duyệt sẽ chặn. Chạy qua một web server:

```bash
# cách 1 — Python
python -m http.server 8080

# cách 2 — Node
npx --yes serve -l 8080 .
```

Rồi mở http://localhost:8080. Trên Windows có thể nhấp đúp `start-local.bat`.

## Cấu trúc thư mục

```
index.html                 khung trang, nạp css và js/app.js
manifest.webmanifest       khai báo PWA
sw.js                      service worker (chạy offline + cache audio)
css/
  tokens.css               màu sắc, font — sửa giao diện bắt đầu từ đây
  base.css                 thiết lập chung
  layout.css               khung app, responsive
  components.css           nút, chip, popup, thanh audio
  views.css                giao diện riêng của từng màn hình
js/
  app.js                   khởi động, điều hướng, chuyển màn hình
  data.js                  nạp data/*.json, tra từ điển
  store.js                 trạng thái app + lưu tiến độ
  dom.js                   hàm tiện ích tạo element, icon SVG
  render.js                khối dùng chung: dòng hội thoại, thẻ từ vựng, tiêu đề
  audio.js                 thanh phát audio
  popup.js                 popup tra từ
  speech.js                đọc chữ Hán bằng giọng máy
  views/                   mỗi màn hình một file
data/
  lessons.json             20 bài: bài khóa, từ mới, ngữ pháp, bài tập điền từ
  workbook.json            50 câu × 20 bài của sách bài tập, nạp khi mở màn hình Bài tập
  dict.json                từ điển tra nhanh, 2.850 mục
audio/
  01-1.mp3 … 20-5.mp3      100 file audio gốc của giáo trình
  wb/01-1.mp3 … 20-3.mp3   60 file nghe của sách bài tập (nén 40 kbps)
images/wb/
  01-49.jpg … 20-50.jpg    40 tranh cho câu 49 và 50 của sách bài tập
```

## Sửa nội dung

Toàn bộ nội dung nằm trong `data/lessons.json`. Cấu trúc một bài:

```jsonc
{
  "lesson": 1,
  "title_cn": "简单的爱情",
  "title_vi": "Tình yêu đơn giản",
  "texts": [{
    "id": "01-1",                    // trùng tên file trong audio/
    "type": "dialogue",              // hoặc "reading"
    "heading_cn": "…", "heading_vi": "…",
    "lines": [{
      "speaker": "王静",
      "cn": "是的，他学的是新闻。",
      "pinyin": "Shì de, tā xué de shì xīnwén.",
      "vi": "Đúng vậy, anh ấy học báo chí.",
      "seg": ["是的", "，", "他", "学", "的", "是", "新闻", "。"]   // tách từ, dùng cho tra từ
    }],
    "vocab": [{ "hanzi": "法律", "pinyin": "fǎlǜ", "pos": "dt.", "vi": "pháp luật, luật" }],
    "proper_nouns": [{ "hanzi": "王静", "pinyin": "Wáng Jìng", "vi": "Vương Tĩnh (tên người)" }]
  }],
  "grammar":   [{ "point": "不仅……也……", "explain_vi": "…", "examples": [{ "cn": "…", "pinyin": "…", "vi": "…", "seg": [] }] }],
  "exercises": [{ "sentence_cn": "他们两个人____努力。", "answer": "共同", "options_pool": ["共同", "吸引", "…"] }]
}
```

`dict.json` là `{"từ": ["pinyin", "nghĩa tiếng Việt"]}`. Thêm từ vào đây thì popup tra từ
nhận ra ngay.

`workbook.json` là mảng 20 bài, cùng thứ tự với `lessons.json`. Mỗi câu có số thứ tự `n` như
trong sách và đáp án `a` (`true`/`false`, hoặc vị trí của đáp án đúng, tính từ 0):

| Khóa | Câu | Nội dung |
|---|---|---|
| `tf` | 1–5 | nghe, câu ★ `q` đúng hay sai |
| `dialogs`, `passages` | 6–12, 13–22 | nghe, câu hỏi `q`, 4 lựa chọn `opts` |
| `banks` | 23–30 | hai nhóm, mỗi nhóm một khung từ `bank`; `（）` trong `lines` là chỗ trống |
| `order` | 31–34 | ba vế câu `parts`, `a` là thứ tự đúng |
| `reading` | 35–43 | đoạn văn `text` và các câu hỏi `items` |
| `build` | 44–48 | ghép các từ `words` thành câu `a` |
| `picture` | 49–50 | từ cho sẵn `word`, câu mẫu `a`, tranh `images/wb/<bài>-<câu>.jpg` |

Trong `text`, dấu `|` ngăn cách các từ để tra nghĩa.

Sau khi sửa code, tăng `CACHE_VERSION` trong `sw.js` để trình duyệt lấy bản mới thay vì
bản đã cache.

## Deploy

Repo đã có sẵn `.github/workflows/deploy.yml`: mỗi lần push lên nhánh `main`, GitHub Actions
tự xuất bản lên GitHub Pages. Chỉ cần vào **Settings → Pages → Source: GitHub Actions** một lần.

File `.nojekyll` để GitHub Pages không bỏ qua các thư mục bắt đầu bằng dấu gạch dưới.

## Nguồn

Nội dung trích từ 《HSK标准教程 4上》, 《4下》 và hai cuốn 练习册 bản chú giải tiếng Việt (Nhân Trí Việt) và file MP3
đi kèm giáo trình. Dùng cho mục đích học tập cá nhân.
