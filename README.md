# Notestory — Trạm Viết

Ứng dụng web viết & chia sẻ câu chuyện cá nhân thuần **HTML / CSS / JavaScript**, với slogan chính **“Trạm Viết”** và slogan phụ **“Mỗi người một câu chuyện”** — tự do cất tiếng nói, có thể đăng ẩn danh, không chấm điểm sao hay bảng xếp hạng phán xét. Không cần cài đặt hay bước build, chạy trực tiếp trong trình duyệt và lưu dữ liệu cục bộ bằng `localStorage`.

## Cách mở nhanh

- Chạy bằng **Node.js server** (ES Modules, không cần cài thêm package):
  ```powershell
  npm start
  ```
  hoặc:
  ```powershell
  node server.js
  ```
  Sau đó mở trình duyệt tại `http://127.0.0.1:8080`.
- Lưu ý: vì mã nguồn đã được tách thành **ES Modules** (`js/*.js`), hãy chạy qua HTTP server (thay vì mở `file://` trực tiếp để tránh lỗi CORS của trình duyệt với `<script type="module">`).

## Cấu trúc module

- `server.js` — Server tĩnh Node.js thuần (`node:http`, zero dependency).
- `index.html`, `styles.css` — Giao diện & 9 bộ màu hiển thị.
- `js/main.js` — Điểm khởi chạy ứng dụng.
- `js/constants.js`, `js/catalog.js`, `js/utils.js`, `js/sample-data.js` — Hằng số, dữ liệu mẫu & hàm tiện ích.
- `js/storage.js`, `js/state.js` — Lưu trữ `localStorage`, băm mật khẩu SHA-256 & trạng thái ứng dụng.
- `js/markdown.js`, `js/layout.js`, `js/editor.js`, `js/reader-audio.js` — Render Markdown an toàn, điều hướng, soạn thảo, đọc thử & sách nói.
- `js/social.js` — Thanh tương tác kiểu Facebook (**Thích**, **Chia sẻ**, **Đăng ký kênh** theo tác giả).
- `js/comments.js`, `js/discover-hubs.js`, `js/notes.js`, `js/story-dialogs.js` — Lời nhắn, Khám phá, KH–KT, XH–NV, Hồ sơ & hộp thoại.
- `js/export-backup.js`, `js/translate.js`, `js/account.js`, `js/cover-studio.js`, `js/events.js` — Xuất/sao lưu, dịch tự động, tài khoản ẩn danh, xưởng bìa 3D & gắn sự kiện.

## Tính năng chính

1. **Quản lý nhiều truyện, phân loại thể loại & chương**
   - Tủ truyện cá nhân: phân loại theo **13 thể loại chính đã gộp gọn** (Truyện ngắn, Tiểu thuyết, Tình cảm, Đời thường, Kỳ ảo / Huyền huyễn, Khoa học viễn tưởng, Trinh thám / Kinh dị, Lịch sử / Cổ đại, Phiêu lưu, Tản văn / Hồi ký, Khoa học – Kỹ thuật, Xã hội – Nhân văn, Khác) kèm **thẻ phụ (tags)**, chip lọc thể loại có đếm số lượng và ô tìm kiếm truyện. Các nhãn thể loại cũ được tự động gộp tương thích ngược khi mở dữ liệu hoặc nhập JSON.
   - **Xưởng trang trí bìa sách (`Bìa sách`)**: tự chọn màu nền & màu chữ/khung, 5 kiểu thiết kế bìa (Cổ điển khung kép, Tối giản, Vòm nghệ thuật, Dải băng biên tập, Chuyển sắc), 3 kiểu gáy sách (Trơn, Gân cổ điển, Phối màu tương phản), **kho logo 7 nhóm phân loại** (*Cổ điển, Thời tiết, Vật dụng, Điện tử, Con người, Động vật, Biểu cảm*) với **126 biểu tượng**, **tùy chỉnh kích cỡ (`0.6×–2.0×`) & 6 vị trí đặt logo**, chữ dọc trên gáy, lời tựa & chữ ký phía sau bìa — hỗ trợ cả **xem sách 3D kéo xoay tự do (kèm nút góc nhìn & tự xoay)** và **xem trải phẳng áo sách**.
   - Danh sách chương có tìm kiếm, trạng thái (`Nháp` / `Đang sửa` / `Hoàn thành`), sắp xếp thứ tự lên/xuống, nhân đôi và xóa có xác nhận.
2. **Soạn thảo tập trung (Focus Mode)**
   - Trang giấy rộng rãi, tự động lưu vào `localStorage` kèm đồng hồ trạng thái.
   - Thanh định dạng Markdown nhẹ (`**đậm**`, `*nghiêng*`, `## tiêu đề`, `> trích dẫn`, `***` ngắt cảnh).
   - Thanh tìm kiếm & thay thế ngay trong chương (`Ctrl+H`).
   - An toàn cho bộ gõ tiếng Việt (Telex/VNI/IME) khi nhấn `Enter`.
3. **Hồ sơ sáng tác (Worldbuilding)**
   - Quản lý **Nhân vật**, **Bối cảnh / Thế giới**, và **Dàn ý** (có thể gắn mục dàn ý với từng chương).
4. **Chế độ đọc thử (Reader Mode), Phông chữ thẩm mỹ & Dịch đa ngôn ngữ**
   - 7 phông chữ tối ưu dấu tiếng Việt (*Cambria*, *Lora*, *Merriweather*, *Palatino*, *Be Vietnam Pro*, *Calibri*, *Mono*) dùng cho cả **Viết** và **Đọc thử**, kèm cỡ chữ, **giãn dòng**, **căn đều / căn trái** và định dạng **đậm / nghiêng / gạch chân / gạch ngang / đánh dấu nổi bật**.
   - Công cụ **Dịch tự động** hỗ trợ tiếng Anh, Nhật, Hàn, Trung (Giản/Phồn thể), Pháp, Đức, Ý, Tây Ban Nha, Bồ Đào Nha, Nga, Thái và Việt — ưu tiên **Translator API nội bộ của trình duyệt** khi hỗ trợ, dự phòng **MyMemory API** trực tuyến và nút mở nhanh **Google Dịch**. Cho phép xem tạm trong **Đọc thử** hoặc lưu thành chương mới mà không ghi đè bản gốc.
   - **Chế độ Sách nói (`Nghe đọc`)**: đọc thành tiếng bằng **Web Speech API** ngay trên trình duyệt — có chọn giọng đọc, chỉnh tốc độ (`0.75×`–`2.0×`), lùi/tiếp câu, tạm dừng, tự chuyển chương và theo dõi phụ đề từng câu đang đọc.
   - Đọc riêng từng chương hoặc toàn bộ truyện như sách in.
   - 9 giao diện màu hiển thị: **Tuyết trắng**, **Sen hồng**, **Đêm muộn**, **Băng xanh**, **Nắng mai**, **Tím chiều**, **Rừng thẳm**, **Hoàng hôn**, **Lửa đỏ**.
   - Tùy chỉnh phông chữ (`Serif` / `Sans-serif` / `Monospace`), cỡ chữ, độ rộng dòng và thanh tiến độ đọc.
   - Khu vực **Góc lắng nghe & khích lệ**: gửi lời nhắn theo chương hoặc cả câu chuyện, chọn cảm xúc đồng hành (*Đồng cảm*, *Ấm áp*, *Cảm ơn đã kể*, *Tiếp tục nhé*), phản hồi lồng nhau với nhãn **Người kể**, lọc/sắp xếp và xóa có xác nhận (không chấm điểm sao, không phán xét; tự động lưu trong `localStorage` và bản sao lưu JSON).
   - Kệ **Cùng thể loại có thể bạn thích** ngay dưới bình luận.
5. **Khám phá & Gợi ý truyện theo thị hiếu**
   - Tôn chỉ **Trạm Viết · Mỗi người một câu chuyện** với 3 giá trị **Độc lập · Tự do · Hạnh phúc**: tự làm chủ dữ liệu cục bộ, đăng tự do hoặc ẩn danh (`Người kể ẩn danh`), tắt/mở **Góc lắng nghe & khích lệ** (không chấm điểm sao, không bảng xếp hạng phán xét).
   - Chọn **Thị hiếu thể loại của bạn** để ưu tiên gợi ý truyện mới, câu chuyện đã chia sẻ và kệ **Cùng thể loại có thể bạn thích** dưới phần lời nhắn.
6. **Góc Khoa học – Kỹ thuật (`KH – Kỹ thuật`)**
   - Phân loại rõ định dạng: **Sách KH–KT**, **Bài báo KH–KT**, **Phân tích KH–KT**.
   - Gộp gọn **8 nhóm lĩnh vực**: *Khoa học tự nhiên, Toán học & Logic, Công nghệ & Trí tuệ nhân tạo, Kỹ thuật & Cơ khí – Điện tử, Y học/Sinh học & Sức khỏe, Trái Đất & Môi trường, Khoa học ứng dụng & Đời sống, Liên ngành / Khác*.
   - Hỗ trợ **Tóm tắt / Abstract** và danh mục **Tài liệu tham khảo / Nguồn trích dẫn** hiển thị ngay cuối bài khi đọc.
7. **Góc Xã hội – Nhân văn (`XH – Nhân văn`)**
   - Gộp gọn **6 nhóm chủ đề**: *Tôn giáo & Tâm linh* (giữ thẻ chi tiết từng tôn giáo lớn), *Kinh tế/Chính trị & Quân sự*, *Tâm lý học & Giáo dục*, *Lịch sử/Văn hóa & Triết học*, *Xã hội học & Đời sống*, *Liên ngành / Khác* kèm nguồn kinh điển/tài liệu tham khảo trung lập.
8. **Tài khoản ẩn danh cục bộ**
   - Tạo tài khoản ẩn danh không cần email/SĐT (tự sinh mã như `Người Kể #4829`), tùy chọn đặt mật khẩu bảo vệ cục bộ (băm **SHA-256 + muối ngẫu nhiên** bằng Web Crypto API, không lưu mật khẩu thuần).
   - Mỗi tài khoản có không gian lưu trữ riêng trên trình duyệt này, mặc định bật **Đăng ẩn danh**, hỗ trợ chuyển tài khoản, đăng xuất về Khách và xóa tài khoản.
9. **Tương tác kiểu Facebook (`Thích`, `Chia sẻ`, `Đăng ký kênh`)**
   - Thanh tương tác dưới bài đọc: nút **Thích** (icon ngón tay cái, bộ đếm cục bộ), **Chia sẻ** (hộp thoại sao chép liên kết, trích đoạn, chia sẻ lên Facebook và Web Share API), **Đăng ký kênh** theo từng tác giả (lưu cục bộ tại `butmuc_social_v1`).
10. **Xuất file, Quyền riêng tư & Sao lưu**
   - Xuất Markdown (`.md`), văn bản thuần (`.txt`), HTML độc lập (`.html`), hoặc **In / Lưu PDF**.
   - Sao lưu toàn bộ thư viện ra `.json` và khôi phục theo chế độ **Gộp thêm** hoặc **Thay thế toàn bộ**.

## Phím tắt

- `Ctrl + S`: Lưu ngay lập tức
- `Ctrl + B` / `Ctrl + I`: In đậm / In nghiêng đoạn đang chọn
- `Ctrl + H`: Mở tìm & thay thế trong chương
- `Ctrl + Shift + F`: Bật / tắt chế độ viết tập trung
- `Ctrl + \`: Ẩn / hiện thanh bên
- `Esc`: Thoát chế độ tập trung hoặc đóng hộp thoại

## Định dạng lưu trữ `.notestory` v2 & Lưu file trên ổ cứng

- **Lưu tự động trên máy qua `server.js`** (tự tạo thư mục `data/`, vẫn giữ `localStorage` làm bộ đệm dự phòng khi offline):
  - `data/library.json` — Chỉ mục thư viện, trạng thái giao diện, thống kê và mã kiểm tra **SHA-256**.
  - `data/stories/<storyId>.notestory.json` — Mỗi truyện một file riêng, gọn nhẹ, **không chứa base64 ảnh bìa**.
  - `data/media/cover_<hash>.<ext>` — Ảnh bìa cá nhân tách riêng thành file nhị phân, tự khử trùng theo nội dung (phục vụ qua `/api/media/...`, chặn duyệt tĩnh trực tiếp `/data/`).
  - `data/accounts/<accountId>/...` — Không gian lưu tách biệt cho từng tài khoản ẩn danh.
- **Gói sao lưu di động `.notestory` v2**: bấm **Xuất / Sao lưu → Tải gói truyện (.notestory v2)** để tải về file chuẩn v2 có metadata, danh mục `media` tách riêng và mã kiểm tra **SHA-256** phát hiện lỗi hỏng file. Khi nhập lại vẫn **tương thích ngược** với các file `.json` cũ (v1).
