# YouTube Frame-by-Frame Viewer

[English](README_en.md) · **Tiếng Việt** · [日本語](README_ja.md) · [简体中文](README_cn.md) · [한국어](README_kr.md)

[![YouTube Frame-by-Frame Viewer — promotional banner](../store-assets/promo-marquee.png)](https://chromewebstore.google.com/detail/fhdmkniapgpocdefefieocgmicihmjkc)

Xem và phân tích video YouTube theo từng khung hình ngay trong Chrome. Tạm dừng tại timestamp hiện tại, so sánh các frame lân cận, soi chi tiết và xuất từng khung hình mà không cần rời trình phát.

**[Cài đặt từ Chrome Web Store](https://chromewebstore.google.com/detail/fhdmkniapgpocdefefieocgmicihmjkc)**

## Tính năng

- **Bước từng frame:** lùi hoặc tiến 1, 5 hoặc 10 frame, sử dụng `requestVideoFrameCallback` để hỗ trợ xác nhận frame đã giải mã.
- **Nhận diện FPS:** tự động nhận diện và cho phép chọn FPS thủ công khi cần.
- **Filmstrip:** quét ±4, ±6 hoặc ±10 frame quanh timestamp hiện tại và bấm thumbnail để nhảy đến frame tương ứng.
- **Phân tích timestamp:** ghim mốc tham chiếu (ts₀), so sánh độ lệch theo frame và mili giây, nhảy đến timestamp (`01:23.450`) hoặc số frame (`#2500`).
- **Zoom, xoay và lật:** soi chi tiết bằng kính phóng đại (các mức 1×, 2×, 4×, 8×), kéo để di chuyển, zoom và xoay video quanh con trỏ, hoặc lật ngang / lật dọc video theo khung nhìn hiện tại.
- **Xuất PNG:** lưu khung hình đang hiển thị về thiết bị.
- **Điều khiển trình phát:** thanh viewer gắn dưới video hoặc nổi, hỗ trợ toàn màn hình, chọn tốc độ phát và chất lượng video, ghi nhớ trạng thái viewer.
- **Phím tắt tùy chỉnh và giao diện đa ngôn ngữ:** tiếng Anh, Việt, Nhật, Trung giản thể và Hàn.

## Minh họa tính năng

### 1. Phát video theo từng khung hình

Tạm dừng tại timestamp hiện tại và dùng thanh điều khiển để lùi hoặc tiến ±1, ±5 hoặc ±10 frame. Điều chỉnh FPS, tốc độ phát và chất lượng video ngay trên YouTube.

![Phát video theo từng khung hình](../store-assets/screenshots/01-frame-viewer.png)

### 2. Xem trước bằng Filmstrip

Chọn phạm vi quét (±4, ±6 hoặc ±10 frame) rồi bấm Scan Strip. So sánh thumbnail lân cận và bấm vào frame để nhảy trực tiếp đến vị trí tương ứng.

![Xem trước bằng Filmstrip](../store-assets/screenshots/02-filmstrip.png)

### 3. Zoom, xoay và lật video

Dùng Shift + cuộn chuột để zoom quanh con trỏ và Shift + Alt + cuộn chuột để xoay. Kéo video đã zoom để di chuyển vùng xem, bật lật ngang / lật dọc từ thanh viewer (hoặc phím `H` / `V`), hoặc dùng kính phóng đại để soi chi tiết.

![Zoom và xoay video](../store-assets/screenshots/03-zoom-rotate.png)

### 4. Phân tích timestamp và frame

Ghim mốc tham chiếu (ts₀), sau đó di chuyển từng frame để so sánh độ lệch theo frame và mili giây. Bấm timestamp để nhảy đến thời điểm hoặc số frame cụ thể; dùng Save PNG để xuất frame hiện tại.

![Phân tích timestamp và frame](../store-assets/screenshots/04-frame-analysis.png)

### 5. Cài đặt và phím tắt

Mở popup extension để cấu hình viewer, tùy chỉnh phím tắt mở/đóng, chọn ngôn ngữ giao diện và xem danh sách phím tắt.

![Cài đặt và phím tắt](../store-assets/screenshots/05-settings.png)

## Bắt đầu sử dụng

1. Cài extension từ Chrome Web Store.
2. Mở một video YouTube.
3. Bấm nút Frame Viewer hoặc nhấn `Alt + Shift + F` (`Option + Shift + F` trên macOS) để mở viewer tại timestamp hiện tại.
4. Sử dụng các nút điều khiển hoặc phím tắt để phân tích video.

## Phím tắt

| Phím tắt | Chức năng |
| --- | --- |
| `Alt + Shift + F` / `Option + Shift + F` (macOS) | Mở / đóng viewer (tùy chỉnh được) |
| `←` / `→` / `,` / `.` | Lùi / tiến 1 frame |
| `Shift + ←` / `Shift + →` | Lùi / tiến 5 frame |
| `Space` | Phát / tạm dừng |
| `A` / `R` | Ghim ts₀ / quay lại ts₀ |
| `C` / `S` | Quét filmstrip / lưu PNG |
| `H` / `V` | Lật ngang / lật dọc video |
| `Shift + Wheel` | Zoom quanh con trỏ |
| `Shift + Alt + Wheel` | Xoay quanh con trỏ |
| `Esc` | Đóng viewer |

## Phát triển

Để nạp mã nguồn cục bộ:

1. Clone hoặc tải repository này.
2. Mở `chrome://extensions/` và bật **Developer mode**.
3. Chọn **Load unpacked** và trỏ đến thư mục `extension/`.

Chạy kiểm thử tự động:

```bash
npm test
```

## Quyền riêng tư và giới hạn

Extension xử lý khung hình trong trình duyệt và lưu PNG xuất ra trên thiết bị. Độ chính xác và khả năng truy cập frame phụ thuộc vào video, trình duyệt và trình phát YouTube; nội dung có DRM hoặc bị hạn chế có thể không truy cập được. Đây là extension độc lập của Automize, không liên kết với hoặc được Google hay YouTube bảo chứng. Hãy tôn trọng bản quyền và các điều khoản áp dụng khi sử dụng frame đã xuất.
