# Jungle Chess 3D

Dự án cờ thú 3D độc lập của Lê Vĩnh Trọng. Alpha 0.1 — nhánh nightly đang được nâng cấp; main giữ nguyên bản gốc.

## Chạy trên máy
Cần Python 3 hoặc một máy chủ HTTP tĩnh. Không cần npm hay API key.

```powershell
git clone https://github.com/levinhtrong2605-blue/Jungle-Chess-3D.git
cd Jungle-Chess-3D
python -m http.server 8000
```

Mở http://localhost:8000 trên trình duyệt. Three.js 0.169.0 được tải từ CDN; cần Internet để chạy 3D. Nếu tải 3D thất bại, game chuyển sang 2D.

## Kiểm thử
Với Node.js:
```sh
node tests/engine.test.mjs
node tests/engine.extended.test.mjs
```

## Triển khai
GitHub Pages: Settings > Pages > Deploy from a branch > main > /(root) > Save.

## Luật
Bàn 7 × 9, 8 quân mỗi đội. Chuột bơi; Hổ/Sư tử nhảy sông khi không có quân cản. Chuột ăn Voi nhưng Voi không ăn Chuột (ngoại lệ quân bị bẫy). Không ăn từ nước lên bờ hay ngược lại. Không vào hang mình. Bẫy đối phương làm mất sức mạnh. Thắng khi vào hang địch, ăn hết quân hoặc địch không còn nước hợp lệ. Quy ước bản này: hòa khi lặp thế ba lần hoặc 200 nửa lượt không ăn quân.

## Kiến trúc
- src/engine.mjs: luật, trạng thái, AI minimax alpha-beta.
- src/app.mjs: điều khiển trận, lịch sử, giao diện 2D.
- src/scene.mjs: cảnh 3D Three.js, mô hình hình khối tự tạo.
- tests/engine.test.mjs: kiểm thử logic và mô phỏng.

## Giới hạn Alpha
Chưa có multiplayer online, âm thanh, mô hình động vật chuyên nghiệp, hoạt ảnh chiến đấu, lưu ván. AI tìm kiếm lặp sâu dần (độ sâu tối đa 1/2/4 nửa lượt, giới hạn 3000/3000/9000 nút), giữ kết quả độ sâu hoàn thành cuối cùng; chưa được đánh giá sức chơi và vẫn chạy trên luồng giao diện. Chưa kiểm tra trực quan trên trình duyệt thực tế. Không sử dụng tài nguyên ZingPlay.

## Tiến độ nightly
Xem [nhật ký nâng cấp và kiểm thử](docs/NIGHTLY_PROGRESS.md). Luật hòa 3 lần lặp thế / 200 nửa lượt là quy ước dự án, không phải luật thống nhất của mọi biến thể cờ thú.
