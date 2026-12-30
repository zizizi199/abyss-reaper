# Đưa Abyss Reaper lên mạng

| Thành phần | Nơi chạy | Việc |
|---|---|---|
| Trang game | Render Static Site | Phát tệp tĩnh dựng từ `src/`, `public/` |
| API (`api/`) | Render Web Service, Node.js + Express | Lưu Xu Cổ, Điện Thờ, Sổ tay, thành tích |
| Cơ sở dữ liệu | Neon PostgreSQL | các bảng trong `api/bang.sql`, API tự tạo khi khởi động |
| Phòng chơi chung (`worker/`) | Cloudflare Workers + Durable Objects, WebSocket | Chạy luật chơi cho mỗi phòng |

Trình duyệt gọi thẳng cả ba nơi. Phòng chơi chỉ hỏi API bản cấu hình của quản trị viên khi mở phòng (`API_URL` trong `wrangler.jsonc`); API không trả lời thì dùng bản nhớ lần trước. Một bên hỏng thì bên kia vẫn chạy, và chơi một mình thì không cần bên nào.

## Làm lần đầu
Cần tài khoản GitHub, Neon, Cloudflare, Render. Làm đúng thứ tự vì bước sau cần địa chỉ của bước trước.

**1. Kho mã.** Tạo kho trên GitHub (để riêng tư cũng được) và đẩy **thư mục `online` làm gốc kho**, để `render.yaml` nằm ngay ngoài cùng.

    cd online
    git init && git add . && git commit -m "Abyss Reaper"
    git remote add origin <địa chỉ kho>
    git push -u origin main

**2. Neon.** Tạo dự án, chọn vùng Singapore. Bấm Connect, bật "Connection pooling", chép chuỗi `postgresql://…-pooler…`. Chuỗi này có mật khẩu: chỉ dán vào Render, đừng ghi vào kho mã.

**3. Cloudflare.**

    npx wrangler login
    npm run deploy:phong

Chép địa chỉ in ra, dạng `https://abyss-reaper.<tên>.workers.dev`.

**4. Render.** New → Blueprint → chọn kho vừa đẩy. Render đọc `render.yaml` và hỏi hai giá trị:
- `DATABASE_URL`: chuỗi ở bước 2
- `VITE_ONLINE_URL`: địa chỉ ở bước 3

**5. Xem địa chỉ thật của trang game trên Render.** Nếu đúng là `https://abyss-reaper.onrender.com` thì xong. Nếu tên đã có người dùng, Render thêm đuôi vào; khi đó sửa địa chỉ này ở hai chỗ:
- `wrangler.jsonc`, mục `GAME_ORIGIN`, rồi chạy lại `npm run deploy:phong`
- `render.yaml`, mục `GAME_ORIGIN` của API, rồi đẩy lên kho

**6. Thử.** Mở trang, mua một món ở Điện Thờ, rồi mở `https://<địa chỉ API>/api/suc-khoe?db=1`, thấy `{"ok":true}` là API đã nối được Neon. Tạo phòng, gửi đường dẫn mời sang máy khác để thử chơi chung.

## Tài khoản quản trị
1. Trên trang game, tạo một tài khoản như người chơi thường, mật khẩu dài và không dùng ở nơi khác.
2. Trên Render, mở `abyss-reaper-api` → Environment, thêm `ADMIN_TK` là tên đăng nhập đó (nhiều người thì cách nhau bằng dấu phẩy), rồi lưu. **Phải tạo tài khoản trước**: tên đã nằm trong `ADMIN_TK` thì không ai đăng ký được nữa.
3. Đăng nhập, bấm tên ở góc phải → Quản trị → nhập lại mật khẩu.

Các mục chỉnh được khai trong `src/sim/cauhinh.js`. Mỗi lần lưu là một bản mới trong bảng `cau_hinh`, quay lại bản cũ được; việc quản trị viên làm ghi ở `nhat_ky_qt`. Thêm mục mới vào danh mục thì phải đưa lên cả ba nơi: trang game, API, phòng chơi. Muốn thu quyền thì xoá tên khỏi `ADMIN_TK`.

## Lần sau
Đẩy mã lên kho là Render tự dựng lại phần có thay đổi. Riêng phòng chơi phải chạy `npm run deploy:phong`. **Sửa gì trong `src/sim` hoặc `src/net` thì phải đưa lên cả hai**, nếu không trang và phòng chơi hiểu sai gói tin của nhau.

## Giới hạn gói miễn phí
- **Render API** ngủ sau 15 phút không ai gọi, lần gọi đầu mất chừng một phút. Game không đợi: cứ lưu trong máy rồi gửi sau. Chỉ nút "Chuyển máy" là phải chờ.
- **Neon** ngủ sau 5 phút, tự dậy trong chưa tới một giây.
- **Cloudflare** cho 100.000 yêu cầu mỗi ngày, 20 tin WebSocket gửi lên tính là một. Mỗi người chơi gửi 30 tin mỗi giây, tức khoảng 18 giờ chơi chung mỗi ngày cộng cả mọi người. Quá mức thì phòng ngừng tới 0 giờ UTC; chơi một mình không bị ảnh hưởng.

## Chạy thử cả hệ thống trên máy

    npm install && npm install --prefix api
    npm run dev:api      # cửa sổ 1: API ở cổng 5220, chưa có DATABASE_URL thì dùng CSDL tạm trong bộ nhớ
    npm run dev          # cửa sổ 2: game và phòng chơi ở cổng 5210

Trước đó chép `.env.example` thành `.env.local`. Muốn API nối Neon khi chạy trên máy thì chép `api/.env.example` thành `api/.env` rồi điền.

Kiểm thử: `npm test` (luật chơi, bản lưu) và `npm run test:api` (API).

## API
Danh tính là một mã bí mật cho mỗi trình duyệt, gửi trong tiêu đề `Authorization: Bearer …`; máy chủ chỉ giữ bản băm. Tài khoản (tên + mật khẩu) là tuỳ chọn, mật khẩu băm bằng scrypt; không có email.

| Đường dẫn | Việc |
|---|---|
| `POST /api/nguoi-choi` | Tạo người chơi, nhận tiến trình có sẵn trên máy, trả mã thiết bị |
| `POST /api/dong-bo` | Gửi các thao tác đang đợi (nhặt xu, mua, lấy lại xu), nhận về bản đúng. Gửi lại cùng mã thao tác thì không cộng trùng |
| `POST /api/ma-chuyen` | Lấy mã chuyển máy 8 ký tự, sống 10 phút, dùng một lần |
| `POST /api/nhan-ma` | Nối máy này vào người chơi có mã, gộp hai tiến trình |
| `DELETE /api/nguoi-choi` | Xoá hết dữ liệu của người chơi (chưa có nút trong game) |
| `POST /api/dang-ky`, `dang-nhap`, `dang-xuat`, `doi-mat-khau` | Tài khoản |
| `GET /api/cau-hinh` | Bản cấu hình đang có hiệu lực, ai cũng đọc được |
| `/api/quan-tri/*` | Trang quản trị, cần phiên mở bằng mật khẩu (tiêu đề `X-Quan-Tri`) |
| `GET /api/suc-khoe` | Kiểm tra máy chủ; thêm `?db=1` để kiểm tra cả CSDL |

Giá mua do máy chủ tính lại theo `src/sim/thanhvat.js`. Số xu nhặt được thì do trình duyệt báo lên, máy chủ chỉ chặn tốc độ nhận (tối đa khoảng 1,5 xu mỗi giây chơi), nên người biết sửa trang vẫn gian được một phần. Muốn có bảng xếp hạng thì phải siết thêm chỗ này.
