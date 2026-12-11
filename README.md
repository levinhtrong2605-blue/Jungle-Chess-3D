# Jungle Chess 3D

Dự án cờ thú 3D độc lập của Lê Vĩnh Trọng. Alpha 0.1 — bản nightly thử nghiệm sau 5 cột mốc; main giữ nguyên bản gốc.

## Chạy trên máy
Cần Python 3 hoặc một máy chủ HTTP tĩnh. Không cần npm hay API key.

```powershell
git clone --branch upgrade/nightly https://github.com/levinhtrong2605-blue/Jungle-Chess-3D.git
cd Jungle-Chess-3D
python -m http.server 8000
```

Mở http://localhost:8000 trên trình duyệt. Three.js 0.169.0 được tải từ CDN; cần Internet để chạy 3D. Nếu tải 3D thất bại, game chuyển sang 2D.

Nếu đã clone repo trước đó, trong thư mục repo chạy `git fetch origin`, `git switch upgrade/nightly` (nếu chưa có nhánh local: `git switch -c upgrade/nightly --track origin/upgrade/nightly`), rồi `git pull --ff-only`. Không dùng reset/force nếu có thay đổi cá nhân.

Có thể tải ZIP tại https://github.com/levinhtrong2605-blue/Jungle-Chess-3D/archive/refs/heads/upgrade/nightly.zip, giải nén rồi chạy server từ thư mục chứa `index.html`. Trên Windows nếu `python` không nhận, thử `py -m http.server 8000`.

## Điều khiển
Menu mở khi vào game. Chọn đối thủ và mức khó, rồi bấm **Bắt đầu ván mới**. Menu giữa trận cho phép tiếp tục ván hiện tại mà không đổi chế độ. Chọn thú, chọn ô được đánh dấu; hai HUD hiển thị số quân, quân đã mất và lượt đi. Camera 3D dùng phép chiếu trực giao. Kéo chuột trái hoặc phải để xoay, cuộn để thu phóng. Trên màn hình cảm ứng, chạm để chọn, kéo một ngón để xoay và chụm hai ngón để thu phóng. Góc mặc định vừa đủ 63 ô. Khi phóng gần, dùng Đặt lại góc để trở về toàn cảnh. Nút Nhìn từ trên / Đặt lại góc điều chỉnh camera, Chuyển 2D hỗ trợ chơi khi WebGL hoặc CDN không khả dụng. Trong 2D dùng mũi tên để di chuyển focus và Enter/Space để chọn. Nút Toàn màn hình dùng Fullscreen API nếu trình duyệt hỗ trợ. Phím tắt khi không focus nút/ô nhập: U hoàn tác, V nhìn từ trên, C đặt lại camera, F toàn màn hình, Esc menu (trừ khi trình duyệt đang xử lý Esc). Ở chế độ AI, menu tạm dừng lượt AI đang chờ và tiếp tục khi đóng.

## Đồng hồ, lưu ván và âm thanh
- Menu chọn không giới hạn hoặc 3/5/10/15 phút cho mỗi đội. Chỉ đội đang đi bị trừ thời gian; hết giờ thì thua. Menu và hộp xác nhận đầu hàng tạm dừng đồng hồ, thời gian chờ AI được tính cho đội xanh. Hoàn tác trả về thời gian tại nước đi trước (AI: hoàn tác theo cặp nếu có).
- **Lưu ván** lưu một bản trên trình duyệt bằng localStorage; lưu lần nữa ghi đè bản cũ. Menu → **Tải ván đã lưu** thay thế ván hiện tại, phục hồi lịch sử và đồng hồ; không tính thời gian khi game đã đóng. Bản lưu được kiểm tra và dựng lại từ chuỗi nước đi hợp lệ, không tin bàn cờ lưu sẵn. Giới hạn 4000 nửa lượt mỗi bản lưu; không đồng bộ giữa thiết bị. Lỗi lưu/tải được báo, bản lưu hỏng không thay đổi ván hiện tại.
- **Đầu hàng** có xác nhận; hai người: đội đang đi đầu hàng; đấu máy: người chơi đầu hàng. Không hoàn tác kết quả hết giờ/đầu hàng. **Âm thanh** mặc định tắt; bật để nghe âm đi, ăn quân, kết thúc sinh từ Web Audio, không tải âm thanh ngoài.
- AI chạy trong module Web Worker khi được hỗ trợ; hủy worker khi mở menu, hoàn tác, đổi ván hoặc hết giờ. Watchdog 8 giây và fallback AI dễ nếu worker không hoạt động. Fallback có thể chặn UI ngắn; chưa đo trên máy thật.

## Kiểm thử
Với Node.js 22: `node tests/run-all.mjs` chạy toàn bộ 6 bộ regression. Kiểm thử UI và cảnh là mô phỏng, không phải WebGL thật.

Kiểm thử Chromium tùy chọn (cài công cụ miễn phí):
```sh
python -m pip install playwright==1.51.0
python -m playwright install chromium
python tests/browser_smoke.py
python tests/browser_smoke.py --webgl
```
Lệnh cuối cần mạng tải Three.js từ CDN và WebGL khả dụng. Workflow [GitHub Actions](https://github.com/levinhtrong2605-blue/Jungle-Chess-3D/actions) chạy các bộ kiểm tra khi push nightly; xem kết quả cụ thể trước khi hợp nhất. Không có kết quả browser được xác nhận trong phiên QA cuối tại thời điểm ghi tài liệu.

## Triển khai miễn phí
GitHub Pages: Settings > Pages > Deploy from a branch > chọn `upgrade/nightly` > `/(root)` > Save nếu muốn công khai bản thử nghiệm. Chọn `main` chỉ phục vụ Alpha gốc. Không bật Pages tự động trong đợt này. Sau khi GitHub báo triển khai thành công, dùng URL mà Settings > Pages cung cấp. Không cần API key/backend; ván lưu nằm trên trình duyệt.

## Luật
Bàn 7 × 9, 8 quân mỗi đội. Chuột bơi; Hổ/Sư tử nhảy sông khi không có quân cản. Chuột ăn Voi nhưng Voi không ăn Chuột (ngoại lệ quân bị bẫy). Không ăn từ nước lên bờ hay ngược lại. Không vào hang mình. Bẫy đối phương làm mất sức mạnh. Thắng khi vào hang địch, ăn hết quân hoặc địch không còn nước hợp lệ. Quy ước bản này: hòa khi lặp thế ba lần hoặc 200 nửa lượt không ăn quân.

## Kiến trúc
- src/engine.mjs: luật, trạng thái, AI minimax alpha-beta.
- src/app.mjs: điều khiển trận, lịch sử, giao diện 2D.
- src/scene.mjs: cảnh 3D Three.js, tám tạo hình thú thủ công bằng hình khối, sông động, hang/bẫy, hiệu ứng và raycast.
- src/session.mjs: đồng hồ, định dạng lưu, xác thực và replay.
- src/ai-worker.mjs: AI chạy ngoài luồng giao diện.
- src/motion.mjs: phát hiện chuyển trạng thái và nội suy chuyển động độc lập với WebGL.
- tests/engine.test.mjs: kiểm thử logic và mô phỏng.

## Giới hạn Alpha
Đã có hoạt ảnh đi/nhảy/ăn quân (quân bị bắt thu nhỏ), mô hình thú procedural có nhãn tên/cấp và cảnh rừng sáng; không dùng mô hình tải ngoài. Chưa có multiplayer online, mô hình động vật chuyên nghiệp, hiệu ứng chiến thắng nâng cao hoặc đồng bộ ván giữa thiết bị. AI tìm kiếm lặp sâu dần (độ sâu tối đa 1/2/4 nửa lượt, giới hạn 3000/3000/9000 nút), giữ kết quả độ sâu hoàn thành cuối cùng; chưa được đánh giá sức chơi; dùng worker với fallback mức dễ. Đã kiểm thử mô phỏng bộ điều khiển UI, toán học camera, đường chuyển động và vòng đời cảnh 3D bằng mock; chưa kiểm tra trực quan trên trình duyệt thực tế, chưa đo FPS. Hỗ trợ prefers-reduced-motion để bỏ hoạt ảnh di chuyển. Vòng vàng đánh dấu ô đi/chọn, vòng đỏ đánh dấu ô có thể ăn quân, vòng nhạt đánh dấu nước gần nhất. Không sử dụng tài nguyên ZingPlay.

## Hiệu năng và phục hồi
Lịch sử hiển thị 100 nước mới nhất để hạn chế tạo DOM quá lớn, nhưng bản lưu và hoàn tác vẫn giữ đầy đủ lịch sử. Khi WebGL mất context, tự chuyển sang 2D; khi context phục hồi, người chơi có thể chọn lại 3D. Cảnh 3D giới hạn pixel ratio 1.5, dùng chung tài nguyên hình học/vật liệu và không render khi ẩn. Chưa đo FPS thực tế.

## Tiến độ nightly
Xem [nhật ký nâng cấp và kiểm thử](docs/NIGHTLY_PROGRESS.md). Luật hòa 3 lần lặp thế / 200 nửa lượt là quy ước dự án, không phải luật thống nhất của mọi biến thể cờ thú.

### Mô hình linh thú
Mở `models.html` để xem và xoay tám mẫu dùng trực tiếp trên bàn cờ.
Hình học, màu lông, hoa văn và trang sức được tạo riêng trong `src/beasts.mjs`, theo giấy phép MIT của dự án. Không dùng mô hình hoặc texture bên ngoài.
Mỗi loài dùng chung hình học giữa hai đội. Thân, đầu và các chi tiết cố định được gộp thành một mesh có màu theo đỉnh; đuôi và bốn chân còn độc lập để giữ hoạt ảnh bước đi.

### Ánh sáng ban ngày và cấu hình đồ họa
Trong Menu → Đồ họa 3D, lựa chọn có hiệu lực ngay và được lưu trên trình duyệt.
Trung bình là cấu hình mặc định. Thấp giới hạn tỉ lệ điểm ảnh ở 0,8, tắt bóng động và gió. Trung bình dùng tối đa 1× và bóng 512². Cao dùng tối đa 1,5× và bóng 1024². Hai mức có bóng tái sử dụng bản đồ bóng khi bàn đứng yên. Chế độ giảm chuyển động của hệ điều hành dừng dòng nước và gió.

Đo ở Chromium WebGL2/SwiftShader, viewport 1366×768, DPR 1, camera mặc định, ván mới đứng yên. Mỗi cấu hình lấy trung vị 31 khoảng thời gian sau 12 khung làm nóng; đọc lại một pixel sau mỗi lần vẽ để bao gồm thời gian hoàn tất của renderer. Kết quả một lần chạy, chưa thử GPU Intel vật lý.

| Cấu hình | Bộ đệm | Trung vị (ms) | Draw call lượt vẽ chính |
|---|---:|---:|---:|
| Trước | 858×538 | 132,4 | 274 |
| Thấp | 686×430 | 64,6 | 250 |
| Trung bình | 858×538 | 121,6 | 250 |
| Cao | 858×538 | 118,9 | 250 |

[Ảnh trước](docs/daylight/before.webp) · [Ảnh mức Trung bình](docs/daylight/medium.webp)

### Hoạt ảnh quân thú
Menu → Hoạt ảnh quân thú cho phép dùng tùy chọn giảm chuyển động của thiết bị hoặc tắt hoạt ảnh. Trong 3D, nước đi được ghi ngay; đồng hồ lượt kế và AI chờ chuyển động kết thúc. Hoàn tác và mở menu có thể ngắt hoạt ảnh. Âm chạm lúc bắt quân dùng nút Âm thanh hiện có.
