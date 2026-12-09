# babybump.kenvinzone.com — KZ BABYBUMP1234 CLOUD

Website tĩnh (HTML/CSS/JS thuần, không cần build) cho dòng sản phẩm BABYBUMP, độc lập với AURORA.

## Cấu trúc
- `index.html` — trang chủ (hero tự chạy, mây bão, 4 lớp hệ thống, tua từng nến, 2 kiểu tín hiệu, quản lý lệnh, công cụ rủi ro Prop Firm, ảnh thực tế, bảng giá, so sánh AURORA, FAQ, điều khoản, form đăng ký)
- `huong-dan.html` — cẩm nang sử dụng
- `pro.html` — trang dòng sản phẩm BABYBUMP PRO V2.0 (`assets/pro.css`, `assets/pro.js`). Cố ý không công bố tham số / công thức lọc.
- `assets/site.css` — giao diện chung (sáng / tối)
- `assets/engine.js` — dữ liệu & mô phỏng 3 kịch bản cho biểu đồ minh hoạ
- `assets/app.js` — theme, menu, biểu đồ, công cụ rủi ro, form đăng ký
- `assets/*.jpg` — ảnh chụp chart
- `CNAME`, `robots.txt`, `sitemap.xml`, `.nojekyll`

## Đưa lên GitHub Pages
1. Tạo repo mới, ví dụ `kenvinzone-stockai/KENVINZONE-BABYBUMP` (Public).
2. Upload toàn bộ nội dung thư mục này vào nhánh `main` (giữ nguyên cấu trúc `assets/`).
3. Settings → Pages → Source: `Deploy from a branch` → `main` / `(root)`.
4. Custom domain: `babybump.kenvinzone.com` (file CNAME đã có sẵn) → tick **Enforce HTTPS** khi có chứng chỉ.
5. Tại nhà cung cấp DNS của kenvinzone.com, thêm bản ghi:
   `CNAME  babybump  →  kenvinzone-stockai.github.io`

## Form đăng ký
- Gửi về cùng Google Apps Script của AURORA (`KZ_FORM_ENDPOINT` trong `assets/app.js`) với `product: "BABYBUMP1234"`.
- Nếu Apps Script lọc theo tên sản phẩm, cần thêm `BABYBUMP1234` vào danh sách cho phép / mẫu email.
- Khi gửi lỗi, form tự chuyển sang nút Telegram @kenvinhoang (dự phòng).

## Giá (USD, tỷ giá tham khảo 26.000)
Trial 3 ngày · 1 tháng $79 · 3 tháng $201 · 6 tháng $374 · 1 năm $654 · 3 năm $1.422

## Giá PRO (USD)
Trial 3 ngày · 1 tháng $99 · 3 tháng $252 · 6 tháng $469 · 1 năm $819 · 3 năm $1.782 (cùng tỷ lệ giảm với Standard) · nâng cấp từ Standard: tư vấn qua Telegram.
Form PRO gửi cùng endpoint với `product: "BABYBUMP"`, tên gói bắt đầu bằng "PRO" để phân biệt; tiêu đề tin nhắn lấy từ `data-product` của `#regModal`.

## Song ngữ VI / EN (giống AURORA)
- Nút VI / EN trên header. Ngôn ngữ chọn theo: `?lang=` > cookie `kz-lang` chung *.kenvinzone.com > localStorage > múi giờ VN / trình duyệt.
- Tiếng Việt nằm sẵn trong HTML (thuộc tính `data-i18n`). Tiếng Anh ở `assets/i18n/en-home.js`, `en-pro.js`, `en-guide.js` (sửa câu chữ tại đây, key = `data-i18n`).
- `assets/i18n/lang.js` là bộ đổi ngôn ngữ; chữ do JS sinh ra (biểu đồ tua nến, công cụ rủi ro, form, phễu PRO, hình trong hướng dẫn) dùng hàm `TL(vi,en)` / `L(vi,en)` và vẽ lại khi có sự kiện `kz:lang`.
- Khi thêm đoạn chữ mới vào HTML: gắn `data-i18n="key"` và thêm `key` vào file en-*.js tương ứng.
