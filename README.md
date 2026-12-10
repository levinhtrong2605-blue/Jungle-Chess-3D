# Jungle Chess 3D

Dự án cờ thú 3D độc lập của Lê Vĩnh Trọng. Alpha 0.1 — nhánh nightly đang được nâng cấp; main giữ nguyên bản gốc.

## Chạy trên máy
Cần Python 3 hoặc một máy chủ HTTP tĩnh. Không cần npm hay API key.

```powershell
git clone --branch upgrade/nightly https://github.com/levinhtrong2605-blue/Jungle-Chess-3D.git
cd Jungle-Chess-3D
python -m http.server 8000
```

Mở http://localhost:8000 trên trình duyệt. Three.js 0.169.0 được tải từ CDN; cần Internet để chạy 3D. Nếu tải 3D thất bại, game chuyển sang 2D.

## Điều khiển
Menu mở khi vào game. Chọn đối thủ và mức khó, rồi bấm **Bắt đầu ván mới**. Menu giữa trận cho phép tiếp tục ván hiện tại mà không đổi chế độ. Chọn thú, chọn ô được đánh dấu; hai HUD hiển thị số quân, quân đã mất và lượt đi. 3D: kéo chuột phải để xoay, cuộn để zoom; trên cảm ứng kéo một ngón và chụm hai ngón. Nút Nhìn từ trên / Đặt lại góc điều chỉnh camera, Chuyển 2D hỗ trợ chơi khi WebGL hoặc CDN không khả dụng. Trong 2D dùng mũi tên để di chuyển focus và Enter/Space để chọn. Nút Toàn màn hình dùng Fullscreen API nếu trình duyệt hỗ trợ. Phím tắt khi không focus nút/ô nhập: U hoàn tác, V nhìn từ trên, C đặt lại camera, F toàn màn hình, Esc menu (trừ khi trình duyệt đang xử lý Esc). Ở chế độ AI, menu tạm dừng lượt AI đang chờ và tiếp tục khi đóng.

## Kiểm thử
Với Node.js:
```sh
node tests/engine.test.mjs
node tests/engine.extended.test.mjs
node tests/ui.smoke.test.mjs
node tests/motion.test.mjs
node tests/scene.smoke.test.mjs
```

## Triển khai
GitHub Pages: Settings > Pages > Deploy from a branch > main > /(root) > Save. Nhánh main vẫn là bản Alpha gốc; nightly chưa được hợp nhất hay triển khai.

## Luật
Bàn 7 × 9, 8 quân mỗi đội. Chuột bơi; Hổ/Sư tử nhảy sông khi không có quân cản. Chuột ăn Voi nhưng Voi không ăn Chuột (ngoại lệ quân bị bẫy). Không ăn từ nước lên bờ hay ngược lại. Không vào hang mình. Bẫy đối phương làm mất sức mạnh. Thắng khi vào hang địch, ăn hết quân hoặc địch không còn nước hợp lệ. Quy ước bản này: hòa khi lặp thế ba lần hoặc 200 nửa lượt không ăn quân.

## Kiến trúc
- src/engine.mjs: luật, trạng thái, AI minimax alpha-beta.
- src/app.mjs: điều khiển trận, lịch sử, giao diện 2D.
- src/scene.mjs: cảnh 3D Three.js, tám tạo hình thú thủ công bằng hình khối, sông động, hang/bẫy, hiệu ứng và raycast.
- src/motion.mjs: phát hiện chuyển trạng thái và nội suy chuyển động độc lập với WebGL.
- tests/engine.test.mjs: kiểm thử logic và mô phỏng.

## Giới hạn Alpha
Đã có hoạt ảnh đi/nhảy/ăn quân (quân bị bắt thu nhỏ), mô hình thú procedural có nhãn tên/cấp và cảnh rừng sáng; không dùng mô hình tải ngoài. Chưa có multiplayer online, âm thanh, mô hình động vật chuyên nghiệp, hiệu ứng chiến thắng nâng cao hoặc lưu ván. AI tìm kiếm lặp sâu dần (độ sâu tối đa 1/2/4 nửa lượt, giới hạn 3000/3000/9000 nút), giữ kết quả độ sâu hoàn thành cuối cùng; chưa được đánh giá sức chơi và vẫn chạy trên luồng giao diện. Đã kiểm thử mô phỏng bộ điều khiển UI, toán học camera, đường chuyển động và vòng đời cảnh 3D bằng mock; chưa kiểm tra trực quan trên trình duyệt thực tế, chưa đo FPS. Hỗ trợ prefers-reduced-motion để bỏ hoạt ảnh di chuyển. Vòng vàng đánh dấu ô đi/chọn, vòng đỏ đánh dấu ô có thể ăn quân, vòng nhạt đánh dấu nước gần nhất. Không sử dụng tài nguyên ZingPlay.

## Tiến độ nightly
Xem [nhật ký nâng cấp và kiểm thử](docs/NIGHTLY_PROGRESS.md). Luật hòa 3 lần lặp thế / 200 nửa lượt là quy ước dự án, không phải luật thống nhất của mọi biến thể cờ thú.
