# Jungle Chess 3D · Release candidate
Ngày thử 11/12/2026. Bản đối chứng là `0fcf631`. Nhánh giao hàng là `upgrade/nightly`.

## Kết quả kiểm thử

- Node chạy đạt 8/8 bộ. Kiểm tra biên bàn, đối xứng, nước đi hợp lệ, Chuột/Voi, nhảy sông bị chặn, bẫy, điều kiện thắng và hòa. Bộ mở rộng duyệt 3.200 trạng thái và 3.200 nửa lượt mô phỏng. Bộ motion, scene, controller và session kiểm tra ngắt hoạt ảnh, đồng hồ, đầu hàng, hủy worker, phục hồi bản lưu, hoàn tác và lịch sử.
- Chromium 158, Three.js 0.169.0 và SwiftShader chạy cả 3D và 2D khi chặn CDN. Bài 3D dùng bản phân phối Three.js chính thức phục vụ cục bộ để tách lỗi mạng khỏi lỗi game. Đã kiểm tra camera trên 1366×768, 1920×1080, 2560×1440, 390×844, 844×390; chọn và di chuyển quân trong WebGL, nút fullscreen, mất WebGL context, font và kích thước popup. Đã kiểm tra độ rộng trang và popup kết quả ở 320 px.
- Hai ván qua giao diện từ thế khai cuộc đến kết quả tự nhiên: hai người cùng máy điều khiển tự động và đấu Worker. Cả hai kết thúc hòa lặp thế ở nước thứ 41 khi hai bên đều chọn theo AI Trung bình. Trạng thái thắng trong ảnh riêng được kích hoạt qua xác nhận đầu hàng.
- Khung hình nhảy và ăn quân chụp ngay sau khi renderer vẽ trạng thái tương ứng, từ bản lưu dựng lại bằng các nước hợp lệ. Trang xem tám mô hình dùng chung bộ dựng với game.

## Đấu đối chứng và tactical puzzles

Chạy `node qa/duel.mjs`. Sáu khai cuộc được sinh từ seed 913, mỗi khai cuộc đi trước bốn nửa lượt rồi thi đấu hai ván đổi bên. Trung bình mới đối đầu Trung bình cũ. Bản mới thắng 9/12 (75%), hòa 2/12 và thua 1/12. Qua 802 nửa lượt sau khai cuộc, tất cả nước đi đều được thực thi qua hàm kiểm tra luật. Thời gian trung bình trên 403 nước của AI mới là 0,62 ms trong phiên Node này. Mẫu nhỏ và tất định, chưa có đánh giá Elo.

Năm puzzle kiểm tra cứu hang ở cả hai phía, Chuột bắt Voi, Sư tử nhảy bắt quân và bắt Voi đã vào bẫy. Kết quả 20/20 trên bốn cấp. Đo riêng mỗi cấp trên cùng 22 thế hợp lệ:

| Cấp | Nước hợp lệ | Trung bình (ms) | Lâu nhất (ms) |
|---|---:|---:|---:|
| Dễ | 22/22 | 0,43 | 2,39 |
| Trung bình | 22/22 | 0,94 | 2,00 |
| Khó | 22/22 | 41,28 | 77,44 |
| Chuyên gia | 22/22 | 179,51 | 293,40 |

Search dùng iterative deepening, alpha-beta và ưu tiên nước tốt nhất ở độ sâu trước. Hai cấp cao xét thêm bắt quân và chiếm hang ở lá. Chưa dùng bảng transposition lưu điểm: hai bàn giống nhau có thể có lịch sử lặp và bộ đếm hòa khác nhau.

## Tài nguyên và lỗi phát hiện

Trong QA, việc suspend AudioContext quá sớm giữ các nguồn nhạc đã stop mà chưa nhận ended. Đã sửa để nguồn kết thúc, ngắt kết nối và giải phóng timer. Sau năm chu kỳ bật/tắt, đo được một AudioContext tái sử dụng và không còn nguồn phát hoạt động. Đã sửa kiểm tra định dạng lưu cho cấp Chuyên gia.

Ở viewport 1366×850, bộ đệm 854×595, mặc định Trung bình, 31 mẫu sau làm nóng có readback một pixel. Trước và sau 20 chu kỳ menu/ván mới/đổi góc 2D–3D, renderer giữ 32 geometry, 1 texture, 266 draw calls và 153.528 tam giác ở lượt vẽ chính. Khoảng khung trung vị lần lượt 127,3 và 132,5 ms. Đây là phép đo GPU phần mềm, không phải FPS trên laptop Intel. Các bộ đếm ổn định trong bài thử ngắn chưa chứng minh không có rò rỉ dài hạn.

## Ảnh chụp Chromium

[Menu](menu.webp) · [Menu điện thoại](mobile-menu.webp) · [Bắt đầu](start.webp) · [Đang chơi](playing.webp) · [Chọn quân](selected.webp) · [Nhảy sông](jump.webp) · [Ăn quân](capture.webp) · [Chiến thắng](victory.webp) · [Toàn màn hình](fullscreen.webp).

## Quyết định phát hành

Giữ ứng viên trên nhánh nâng cấp. Máy thử chưa có GPU Intel thật, Safari/iOS hoặc thiết bị cảm ứng vật lý. Chưa kiểm thử âm lượng qua loa thực tế hoặc chơi kéo dài hàng giờ. 3D cần truy cập CDN khi chưa có cache; chế độ 2D cần các tệp ứng dụng đã tải. Hướng dẫn GitHub Pages có trong README. Chưa xác nhận một deployment công khai của ứng viên này.
