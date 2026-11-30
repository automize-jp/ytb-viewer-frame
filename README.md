# YouTube Frame-by-Frame Viewer (Chrome Extension)

Chrome Extension (Manifest V3) dành cho **youtube.com**, cho phép dừng và xem video từng frame một ngay tại timestamp (`ts`) hiện tại với độ chính xác cao.

## Tính năng chính

- **Mở ngay tại `ts` hiện tại**: Tạm dừng video đúng thời điểm đang xem và mở thanh điều khiển Frame Viewer gắn gọn dưới player (hoặc nổi trên màn hình / trong chế độ toàn màn hình).
- **Bước từng frame chính xác**: Lùi/tiến `-10f`, `-5f`, `-1f`, `+1f`, `+5f`, `+10f` bằng `requestVideoFrameCallback` để xác nhận frame thực sự đã được giải mã, hạn chế kẹt frame khi bước liên tiếp.
- **Tự động nhận diện FPS**: Đọc từ `requestVideoFrameCallback` + thông số player (`23.976`, `24`, `25`, `29.97`, `30`, `48`, `50`, `59.94`, `60`, `120`) và cho phép chọn FPS thủ công.
- **Quét dải frame quanh `ts` (Filmstrip)**: Chụp nhanh các frame lân cận (`±4f`, `±6f`, `±10f`) quanh `ts` hiện tại thành dải thumbnail để so sánh và bấm nhảy thẳng đến từng frame.
- **Ghim mốc `ts₀` so sánh**: Ghim lại timestamp gốc `ts₀`, theo dõi độ lệch số frame và mili-giây (`+3f / +50.0ms`) và quay về `ts₀` chỉ với 1 phím.
- **Soi Zoom & Lưu PNG**: Phóng to frame hiện tại (`1x`–`8x`, kéo chuột để pan) hoặc tải trực tiếp frame đang xem về máy dưới dạng ảnh PNG.
- **Zoom & Xoay quanh vị trí chuột trực tiếp trên video**: Đưa chuột vào vùng video trên YouTube, giữ `Shift + Cuộn chuột` để zoom mượt tại đúng vị trí con trỏ (kéo chuột để pan khi đang zoom), giữ `Shift + Alt + Cuộn chuột` để xoay video quanh vị trí con trỏ.
- **Tự chuyển độ phân giải cao nhất & ghi nhớ trạng thái mở/đóng**: Khi Frame Viewer đang mở, tự động chọn mức độ phân giải cao nhất khả dụng của video và ghi nhớ trạng thái mở/đóng cho các lần truy cập/chuyển video sau.
- **Nhảy tới timestamp / frame bất kỳ**: Nhấp vào badge thời gian để nhập `01:23.450` hoặc `#2500`.

## Cài đặt vào Chrome

1. Mở Chrome và truy cập `chrome://extensions/`.
2. Bật **Developer mode** (Chế độ dành cho nhà phát triển) ở góc trên bên phải.
3. Chọn **Load unpacked** (Tải tiện ích đã giải nén) và trỏ vào thư mục `extension/` trong dự án này.
4. Mở một video bất kỳ trên `https://www.youtube.com`, bấm nút **Xem Frame tại ts hiện tại** ngay bên dưới video (hoặc nút trên thanh điều khiển player / nhấn **`Alt + F`**).

## Phím tắt & Thao tác

| Thao tác | Chức năng |
| --- | --- |
| `Alt + F` (hoặc `Alt + Shift + F`) | Mở / đóng Frame Viewer tại `ts` hiện tại |
| `←` / `→` hoặc `,` / `.` | Lùi / tiến 1 frame |
| `Shift + ←` / `Shift + →` | Lùi / tiến 5 frames |
| `Shift + Wheel` (chuột trong video) | Zoom vào/ra đúng tại vị trí con trỏ chuột (kéo chuột để di chuyển vùng xem khi đã zoom) |
| `Shift + Alt + Wheel` (chuột trong video) | Xoay video quanh đúng vị trí con trỏ chuột |
| `Space` | Phát / Tạm dừng video |
| `A` / `R` | Ghim mốc `ts₀` / Quay về `ts₀` |
| `C` | Quét dải frame quanh `ts` hiện tại |
| `S` | Lưu frame hiện tại ra file PNG |
| `Esc` | Đóng Frame Viewer |

## Chạy kiểm thử

```bash
npm test
```
