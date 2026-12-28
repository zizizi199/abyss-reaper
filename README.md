# Abyss Reaper – bản Three.js, chơi chung online (bản mẫu)

Sáu nhân vật, 19 loại quái, 8 trùm, 4 khu, 30 đợt, 12 vũ khí thường và 6 huyền thoại. Chơi một mình hoặc 2–4 người. Nhân vật là hình 3D có xương, máy quay chéo cố định.

## Chạy trên máy
Bấm đúp `CHOI-ONLINE.bat`, hoặc:

    npm install
    npm run dev

Cần Node.js 22 trở lên. Trang mở ở `http://localhost:5210`. Máy khác cùng mạng wifi vào bằng địa chỉ "Network" mà cửa sổ lệnh in ra, nên thử chơi chung được ngay, chưa cần đưa lên mạng.

Thêm `?dot=8` vào địa chỉ rồi chọn "Chơi một mình" để vào thẳng một đợt (trùm ở đợt 5, 8, 12, 15, 19, 23, 27, 30).

Nút "Đo độ mượt" ở màn đầu chạy cảnh nặng nhất trong 12 giây rồi báo số khung hình thật của máy đang mở.

## Đưa lên mạng
Trang game và API ở Render, dữ liệu ở Neon, phòng chơi chung ở Cloudflare. Các bước nằm trong [DUA-LEN-MANG.md](DUA-LEN-MANG.md).

## Điều khiển
| | Máy tính | Điện thoại |
|---|---|---|
| Đi | WASD hoặc phím mũi tên | Giữ và kéo ở bất kỳ đâu |
| Chọn thẻ | Bấm chuột hoặc phím 1, 2, 3 | Chạm |
| Chiêu đặc biệt | Space hoặc chuột phải | Nút tròn góc phải dưới |
| Tạm dừng | Esc, P | Nút II |

Tay cầm: cần trái để đi, nút A ra chiêu.

## Trong một ván
- **Hồn** nhặt từ quái, tiêu ở **Chợ** sau đợt 2, 4, 7, 11, 14, 18, 22, 26, 29: thánh vật, bình máu, mài vũ khí, đổi hàng.
- **Rương thường** rơi giữa đợt 3, 6, 10, 13, 17, 21, 25, 28. **Rương trùm** phải mở mới đi tiếp, chọn 1 trong 3 thánh vật.
- **Cổng** trồi lên sau trùm cuối mỗi khu (đợt 8, 15, 23). Bước vào là sang khu mới.
- **Màn đầu** có Bắt đầu, Chơi cùng bạn, Điện Thờ, Sổ tay, Cách chơi, Cài đặt. Lúc đầu chỉ có Kael; năm người còn lại tự mở theo thành tích (`src/mokhoa.js`): Seraphine sống qua đợt 5, Vesna hạ 3.000 quái, Morthis sống qua đợt 15, Aldric nhặt đủ 15 loại thánh vật, Không Tên phá đảo một lần. Thứ chưa mở hoặc chưa nhặt hiện `??`. Ván mở bằng `?dot=` để thử thì không tính thành tích.
- **Xu Cổ** giữ lại sau ván, dâng ở **Điện Thờ** ngoài màn đầu. Xu, cấp Điện Thờ và Sổ tay cất trong trình duyệt; bản có nối API thì đồng bộ thêm lên máy chủ và chuyển được sang máy khác bằng nút "Chuyển máy".

Số liệu nằm cả ở `src/sim/thanhvat.js`: 22 thánh vật, 15 món Điện Thờ, giá, đợt mở Chợ, đợt rơi rương.

## Cách tổ chức
| Thư mục | Nội dung |
|---|---|
| `src/sim/` | Luật chơi và vật lý, JavaScript thuần. Máy chủ và trang web dùng chung đúng mã này |
| `src/net/` | Gói tin nhị phân, phiên chơi một mình và online |
| `src/gfx/` | Phần hình Three.js: `arena.js` dựng sân; `xuong.js` khung xương, trộn động tác, vật lý vải; `dam.js` vẽ cả đám trong một lượt; `diendo.js` diễn xuất từng nhân vật và quái; `dienvat.js` động tác của quái không mang dáng người; `vet.js` vệt vũ khí; `fx.js` hiệu ứng; `view.js` ghép cảnh |
| `src/ui/menu.js`, `src/mokhoa.js` | Màn đầu, màn chọn nhân vật; điều kiện mở khoá |
| `public/art/nen-*.webp`, `logo-*.webp` | Cảnh nền và logo của màn đầu, tách từ hai tranh splash ngang và dọc |
| `src/luu.js`, `src/mayluu.js` | Bản lưu giữa các ván: Xu Cổ, Điện Thờ, Sổ tay; và phần đồng bộ với API |
| `src/audio/` | Nhạc và tiếng động tổng hợp bằng WebAudio |
| `src/ui/` | Giao diện, điều khiển |
| `worker/` | Cloudflare Worker và Durable Object giữ phòng chơi |
| `api/` | API Node.js + Express và bảng PostgreSQL lưu dữ liệu người chơi |
| `public/nv/` | Nhân vật 3D đã dựng (lưới, xương, màu) và kho động tác. Sinh bằng `tools/nhanvat/` |
| `public/art/` | Biểu tượng (`v` vũ khí, `s` thuộc tính, `r` thánh vật, `t` Điện Thờ, `q` quái và trùm), khuôn mặt, logo |
| `tools/nguon/` | Tranh gốc và hai bộ động tác, đầu vào của `tools/nhanvat/` |
| `tools/nhanvat/dang_kael.py` | Dáng nghỉ riêng của Kael. Chạy sau `dongtac.py` hoặc sau khi dựng lại Kael bằng `nhanvat.py`, nếu không clip `dung_kael` sẽ thiếu hoặc lệch khớp |
| `tools/nguon/net/` | Tranh gốc đã làm nét gấp đôi (Real-ESRGAN), dùng để tô màu nhân vật. Thiếu thư mục này thì công cụ tự dùng tranh gốc |
| `xem.html` | Trang xem riêng từng nhân vật khi chạy `npm run dev`, ví dụ `/xem.html?nv=kael` |

## Nhân vật được dựng thế nào
1. `tools/nhanvat/nhanvat.py` đọc tranh chữ T bốn mặt, dựng khối 3D từ hình bao, chiếu màu của tranh lên khối, gắn 23 xương và các chuỗi vải (áo choàng, váy, tóc). Số đo từng nhân vật nằm trong `thongso.py`. Chuột, nhện, bàn tay, gương, bọ, đèn lồng không mang dáng người nên dựng riêng trong `vat.py`.
   Đầu người dựng riêng: khung xương mặt lấy từ MakeHuman (tài nguyên CC0, bản rút gọn ở `tools/nguon/dau-nguoi.npz`), nắn theo từng người trong `dau6.py`; mắt, mày, mũi, môi vẽ nét mực bằng `dau.py`; tóc, râu, cổ áo là khối riêng. Bảng màu và chất liệu (da, tóc, vải, kim loại) ở `bangmau.py`. Muốn đổi khung mặt thì chạy `lay_khung.py`.
2. `tools/nhanvat/dongtac.py` rút góc xoay xương từ Universal Animation Library 1 và 2 của Quaternius (giấy phép CC0, dùng thương mại được, không cần ghi công).
3. Trong game, mỗi khung hình tính dáng trên CPU rồi gửi ma trận xương lên card; mỗi loại nhân vật chỉ tốn 3 lượt vẽ dù có bao nhiêu con.

Dựng lại (cần Python 3 và `pip install numba xatlas fast-simplification scikit-image scipy opencv-python trimesh`):

    cd tools/nhanvat
    python nhanvat.py          # tất cả, hoặc: python nhanvat.py kael
    python dongtac.py

## Máy yếu
Game tự nhận card tích hợp và giới hạn số điểm ảnh, rồi hạ thêm từng nấc nếu vẫn chậm. Chỉnh tay ở Tạm dừng → Độ nét.

## Online hoạt động thế nào
- Mỗi phòng là một Durable Object, chạy luật chơi 30 nhịp mỗi giây và gửi trạng thái 15 lần mỗi giây.
- Máy chủ quyết định máu, sát thương, vị trí. Trang web chỉ gửi hướng đi nên không gian lận được bằng cách sửa trang.
- Nhân vật của mình di chuyển ngay, không đợi máy chủ; nếu lệch thì được kéo về êm.
- Rớt mạng thì chỗ được giữ 30 giây. Phòng bỏ không 15 phút thì tự đóng.

## Lệnh khác
    npm test                  # kiểm tra luật chơi, vật lý, gói tin
    npm run preview           # chạy bản đã dựng
    npm run build:mot-minh    # trang tĩnh chỉ chơi một mình, ra thư mục dist-tinh

## Lên cấp và ghép huyền thoại

- Mỗi lần lên cấp chọn 1 trong 3 thẻ: vũ khí hoặc thuộc tính, mới hoặc nâng bậc. Có 6 ô vũ khí và 6 ô thuộc tính, mỗi món tối đa bậc V.
- Hai vũ khí đúng cặp cùng lên bậc V và đang có thuộc tính đi kèm thì thẻ ghép chắc chắn hiện ở lần lên cấp sau. Ghép xong hai ô gộp thành một, thuộc tính giữ nguyên, huyền thoại bắt đầu lại từ bậc I và nâng tiếp tới bậc V.
- Công thức: `WEAPONS` trong `src/sim/data.js` (mục có `leg`), xem trong game ở màn Tạm dừng.
- Bộ mạnh nhất: 5 huyền thoại + 1 vũ khí thường + 6 thuộc tính, tất cả bậc V, cần 109 lần lên cấp. Không thể đủ 6 huyền thoại vì ghép cái thứ sáu cần 2 ô trống.

## 30 đợt, trùm và chiêu đặc biệt

- Bốn khu: Hầm Mộ (đợt 1–8), Thánh Đường Ngập Nước (9–15), Nhà Hát Phong Cầm (16–23), Đáy Vực (24–30). Sang khu mới thì đổi sân và hồi nửa máu.
- Trùm phụ ở đợt 5, 12, 19, 27; trùm chính ở đợt 8, 15, 23, 30. Trùm cuối chết rồi sống lại ở hình dạng thứ hai.
- Số liệu quái, trùm, tỉ lệ xuất hiện, độ khó: `src/sim/data.js`. Bộ chiêu của trùm: `src/sim/trum.js` (`BO_CHIEU` là thứ tự chiêu, `CHIEU_TRUM` là từng chiêu).
- Chiêu đặc biệt của sáu nhân vật: `src/sim/chieu.js`, số liệu ở `CHIEU` trong `data.js`. Đầu trận có sẵn nửa vòng, hạ mỗi quái nạp thêm 0,3 giây.
- Quái và trùm của các khu sau được tải ngầm sau khi màn đầu hiện ra.
