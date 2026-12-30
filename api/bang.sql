-- Bảng dữ liệu người chơi. Chạy lại nhiều lần không sao: máy chủ tự chạy tệp này mỗi lần khởi động.
CREATE TABLE IF NOT EXISTS nguoi_choi (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ten         text NOT NULL DEFAULT '',
  xu          integer NOT NULL DEFAULT 0 CHECK (xu >= 0),
  cap         integer[] NOT NULL DEFAULT '{}',          -- cấp từng món Điện Thờ, thứ tự như THO trong src/sim/thanhvat.js
  quai        integer[] NOT NULL DEFAULT '{}',          -- Sổ tay: quái, vũ khí, thánh vật đã gặp
  vk          integer[] NOT NULL DEFAULT '{}',
  thanh_vat   integer[] NOT NULL DEFAULT '{}',
  so_van      integer NOT NULL DEFAULT 0,
  xa_nhat     integer NOT NULL DEFAULT 0,
  so_thang    integer NOT NULL DEFAULT 0,
  so_ha       bigint  NOT NULL DEFAULT 0,
  han_muc     real NOT NULL DEFAULT 3000,               -- số xu còn được nhận, đầy lại theo thời gian (chặn khai khống)
  han_luc     timestamptz NOT NULL DEFAULT now(),
  tao_luc     timestamptz NOT NULL DEFAULT now(),
  sua_luc     timestamptz NOT NULL DEFAULT now()
);

-- 29/12/2026: bậc Lời Nguyền cao nhất đã mở. Thêm vào bảng có sẵn, người chơi cũ bắt đầu từ 0.
ALTER TABLE nguoi_choi ADD COLUMN IF NOT EXISTS bac_loi integer NOT NULL DEFAULT 0;

-- Mỗi trình duyệt là một thiết bị, giữ một mã bí mật; máy chủ chỉ lưu bản băm.
CREATE TABLE IF NOT EXISTS thiet_bi (
  ma_bam      bytea PRIMARY KEY,
  nguoi_choi  uuid NOT NULL REFERENCES nguoi_choi(id) ON DELETE CASCADE,
  tao_luc     timestamptz NOT NULL DEFAULT now(),
  dung_luc    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS thiet_bi_nguoi_choi ON thiet_bi (nguoi_choi);

-- Thao tác đã nhận: máy gửi lại do rớt mạng thì không cộng hai lần.
CREATE TABLE IF NOT EXISTS thao_tac (
  id          uuid PRIMARY KEY,
  nguoi_choi  uuid NOT NULL REFERENCES nguoi_choi(id) ON DELETE CASCADE,
  luc         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS thao_tac_nguoi_choi ON thao_tac (nguoi_choi);
CREATE INDEX IF NOT EXISTS thao_tac_luc ON thao_tac (luc);

-- Mã chuyển máy, dùng một lần.
CREATE TABLE IF NOT EXISTS ma_chuyen (
  ma_bam      bytea PRIMARY KEY,
  nguoi_choi  uuid NOT NULL REFERENCES nguoi_choi(id) ON DELETE CASCADE,
  het_han     timestamptz NOT NULL
);

-- 30/12/2026: tài khoản đăng nhập. Mỗi người chơi có tối đa một tài khoản; ai chưa tạo thì vẫn chơi kiểu khách như cũ.
CREATE TABLE IF NOT EXISTS tai_khoan (
  nguoi_choi  uuid PRIMARY KEY REFERENCES nguoi_choi(id) ON DELETE CASCADE,
  ten_dn      text NOT NULL,                            -- đúng như người chơi gõ
  ten_khoa    text NOT NULL UNIQUE,                     -- viết thường, để Lam và lam là một
  mat_khau    text NOT NULL,                            -- scrypt$...: bản băm có muối, không phải mật khẩu
  tao_luc     timestamptz NOT NULL DEFAULT now(),
  doi_luc     timestamptz NOT NULL DEFAULT now()
);

-- 30/12/2026: quản trị. Mỗi lần lưu là một bản mới, bản mới nhất đang có hiệu lực.
ALTER TABLE tai_khoan ADD COLUMN IF NOT EXISTS bi_khoa boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS cau_hinh (
  ban         serial PRIMARY KEY,
  du_lieu     jsonb NOT NULL,                           -- chỉ những mục khác mặc định, xem src/sim/cauhinh.js
  ghi_chu     text NOT NULL DEFAULT '',
  nguoi       text NOT NULL,
  luc         timestamptz NOT NULL DEFAULT now()
);
-- Ai đã làm gì trong trang quản trị. Không ghi mật khẩu.
CREATE TABLE IF NOT EXISTS nhat_ky_qt (
  id          bigserial PRIMARY KEY,
  luc         timestamptz NOT NULL DEFAULT now(),
  nguoi       text NOT NULL,
  viec        text NOT NULL,
  doi_tuong   text NOT NULL DEFAULT '',
  chi_tiet    text NOT NULL DEFAULT ''
);
