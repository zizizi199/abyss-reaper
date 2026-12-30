import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { THO, giaTho } from '../../src/sim/thanhvat.js';
import { moKho } from '../kho.js';
import { taoUngDung } from '../ung-dung.js';

// TEST_DATABASE_URL: thử trên PostgreSQL thật; không có thì dùng PGlite
let kho, may, goc;
before(async () => { kho = await moKho(process.env.TEST_DATABASE_URL || ''); await kho.dungBang(); await kho.dungBang(); await kho.hoi('TRUNCATE nguoi_choi CASCADE'); may = taoUngDung(kho, { nguon: 'https://game.test' }).listen(0); await new Promise((ok) => may.once('listening', ok)); goc = `http://127.0.0.1:${may.address().port}`; });
after(async () => { may.close(); await kho.dong(); });
const goi = async (cach, duong, { khoa, than, dau = {} } = {}) => { const r = await fetch(goc + duong, { method: cach, headers: { 'Content-Type': 'application/json', ...(khoa ? { Authorization: 'Bearer ' + khoa } : {}), ...dau }, body: than === undefined ? undefined : typeof than === 'string' ? than : JSON.stringify(than) }), t = await r.text(); return { ma: r.status, than: t ? JSON.parse(t) : null, dau: r.headers }; };
const moi = async (luu, ten = 'Lâm') => (await goi('POST', '/api/nguoi-choi', { than: { ten, luu } })).than;
const gop = (o) => ({ id: randomUUID(), loai: 'gop', ...o }), dongBo = async (khoa, thaoTac, them = {}) => goi('POST', '/api/dong-bo', { khoa, than: { thaoTac, ...them } });

test('người mới: nhận mã, mang theo tiến trình sẵn có, số bậy bị gọt', async () => {
  const a = await moi({ xu: 120, cap: [2, 1], quai: [0, 5, 999, 'x'], vk: [0], do: [3], van: 4, xa: 99, ha: 300 }, '  Lâm<b>\u0000 rất là dài dòng  '); assert.match(a.khoa, /^[A-Za-z0-9_-]{43}$/); assert.equal(a.luu.xu, 120); assert.deepEqual(a.luu.cap.slice(0, 3), [2, 1, 0]); assert.equal(a.luu.cap.length, THO.length); assert.deepEqual(a.luu.quai, [0, 5]); assert.equal(a.luu.xa, 30); assert.equal([...a.luu.ten].length <= 14, true); assert.ok(!/[<>]/.test(a.luu.ten));
  const b = await moi({ xu: 1e12, cap: THO.map((t) => t.max) }); assert.ok(b.luu.xu <= 5000, 'xu khai khống bị chặn');
});

test('cộng xu, mua ở Điện Thờ theo đúng giá, gửi lại không cộng hai lần', async () => {
  const { khoa } = await moi(), o = gop({ xu: 200, quai: [1], van: 1, xa: 9, ha: 50 }); let r = await dongBo(khoa, [o]); assert.equal(r.ma, 200); assert.equal(r.than.luu.xu, 200); r = await dongBo(khoa, [o, o]); assert.equal(r.than.luu.xu, 200, 'cùng một thao tác chỉ tính một lần'); assert.equal(r.than.luu.van, 1);
  r = await dongBo(khoa, [{ id: randomUUID(), loai: 'mua', i: 0 }]); assert.equal(r.than.luu.xu, 200 - giaTho(0, 0)); assert.equal(r.than.luu.cap[0], 1); const du = r.than.luu.xu;
  r = await dongBo(khoa, [{ id: randomUUID(), loai: 'mua', i: 14 }]); assert.equal(r.than.luu.xu, du, 'không đủ xu thì thôi'); assert.equal(r.than.luu.cap[14], 0);
  r = await dongBo(khoa, [{ id: randomUUID(), loai: 'rut' }]); assert.equal(r.than.luu.xu, 200); assert.equal(r.than.luu.cap[0], 0); r = await dongBo(khoa, [], { ten: 'Tên mới' }); assert.equal(r.than.luu.ten, 'Tên mới');
});

test('không khai khống xu được mãi', async () => { const { khoa } = await moi(); let r; for (let k = 0; k < 6; k++) r = await dongBo(khoa, [gop({ xu: 19_999 })]); assert.ok(r.than.luu.xu <= 3010, String(r.than.luu.xu)); });

test('hai yêu cầu cùng lúc không làm mất xu', async () => { const { khoa } = await moi(); await Promise.all(Array.from({ length: 12 }, () => dongBo(khoa, [gop({ xu: 10, ha: 1 })]))); const r = await dongBo(khoa, []); assert.equal(r.than.luu.xu, 120); assert.equal(r.than.luu.ha, 12); });

test('chuyển máy: gộp hai bên, mã dùng một lần, cả hai máy cùng một tiến trình', async () => {
  const a = await moi({ xu: 100, cap: [1], quai: [1, 2], van: 3, xa: 12 }), b = await moi({ xu: 50, cap: [0, 1], quai: [2, 7], van: 2, xa: 15 }), m = (await goi('POST', '/api/ma-chuyen', { khoa: a.khoa })).than; assert.match(m.ma, /^[A-HJ-NP-Z2-9]{8}$/); assert.equal((await goi('POST', '/api/nhan-ma', { khoa: a.khoa, than: { ma: m.ma } })).ma, 409);
  const m2 = (await goi('POST', '/api/ma-chuyen', { khoa: a.khoa })).than; let r = await goi('POST', '/api/nhan-ma', { khoa: b.khoa, than: { ma: `${m2.ma.slice(0, 4).toLowerCase()}-${m2.ma.slice(4)}` } }); assert.equal(r.ma, 200); assert.equal(r.than.luu.xu, 150 + giaTho(1, 0)); assert.deepEqual(r.than.luu.cap.slice(0, 2), [1, 0]); assert.deepEqual(r.than.luu.quai, [1, 2, 7]); assert.equal(r.than.luu.van, 5); assert.equal(r.than.luu.xa, 15);
  assert.equal((await goi('POST', '/api/nhan-ma', { khoa: b.khoa, than: { ma: m2.ma } })).ma, 404); await dongBo(b.khoa, [gop({ xu: 7 })]); r = await dongBo(a.khoa, []); assert.equal(r.than.luu.xu, 157 + giaTho(1, 0));
});

test('từ chối thứ sai: thiếu mã, mã lạ, khuôn hỏng, trang lạ, thân quá lớn', async () => {
  assert.equal((await goi('POST', '/api/dong-bo', { than: { thaoTac: [] } })).ma, 401); assert.equal((await dongBo('A'.repeat(43), [])).ma, 401); const { khoa } = await moi();
  for (const x of [{}, [{ id: '1', loai: 'gop' }], [{ id: randomUUID(), loai: 'xoa' }], [{ id: randomUUID(), loai: 'mua', i: 99 }], Array.from({ length: 61 }, () => gop({}))]) assert.equal((await dongBo(khoa, x)).ma, 400); assert.equal((await goi('POST', '/api/dong-bo', { khoa, than: '{hỏng' })).ma, 400); assert.equal((await goi('POST', '/api/dong-bo', { khoa, than: { thaoTac: [], x: 'a'.repeat(40_000) } })).ma, 413);
  assert.equal((await goi('OPTIONS', '/api/dong-bo', { dau: { Origin: 'https://game.test' } })).dau.get('access-control-allow-origin'), 'https://game.test'); assert.equal((await goi('GET', '/api/suc-khoe', { dau: { Origin: 'https://la.test' } })).dau.get('access-control-allow-origin'), null); assert.equal((await goi('GET', '/api/la')).ma, 404); assert.equal((await goi('GET', '/api/suc-khoe?db=1')).than.ok, true);
});

test('xoá dữ liệu: người chơi, thiết bị, thao tác đều mất', async () => { const { khoa } = await moi(); await dongBo(khoa, [gop({ xu: 5 })]); const truoc = (await kho.hoi('SELECT count(*)::int n FROM nguoi_choi')).rows[0].n; assert.equal((await goi('DELETE', '/api/nguoi-choi', { khoa })).ma, 204); assert.equal((await dongBo(khoa, [])).ma, 401); assert.equal((await kho.hoi('SELECT count(*)::int n FROM nguoi_choi')).rows[0].n, truoc - 1); });
test('Lời Nguyền: giữ bậc cao nhất, không vượt số lần phá đảo, gộp hai máy lấy bậc cao hơn', async () => {
  const { khoa, luu } = await moi(); assert.equal(luu.loi, 0); let r = await dongBo(khoa, [gop({ van: 1, thang: 1, loi: 1 })]); assert.equal(r.than.luu.loi, 1); r = await dongBo(khoa, [gop({ van: 1, thang: 0, loi: 5 })]); assert.equal(r.than.luu.loi, 1, 'khai khống bậc bị chặn');
  r = await dongBo(khoa, [gop({ van: 1, thang: 1, loi: 2 }), gop({ van: 1 })]); assert.equal(r.than.luu.loi, 2); r = await dongBo(khoa, []); assert.equal(r.than.luu.loi, 2);
  const b = await moi({ thang: 4, van: 6, loi: 4 }); assert.equal(b.luu.loi, 4); assert.equal((await moi({ thang: 1, van: 1, loi: 99 })).luu.loi, 1); const { ma } = (await goi('POST', '/api/ma-chuyen', { khoa, than: {} })).than; r = await goi('POST', '/api/nhan-ma', { khoa: b.khoa, than: { ma } }); assert.equal(r.than.luu.loi, 4);
});
test('nâng bảng cũ: thêm cột bac_loi mà không mất dữ liệu, chạy lại nhiều lần không sao', async () => {
  const { khoa } = await moi({ xu: 77, cap: [3], thang: 2, van: 5 }); await kho.hoi('ALTER TABLE nguoi_choi DROP COLUMN bac_loi'); await kho.dungBang(); await kho.dungBang(); const r = await dongBo(khoa, []); assert.equal(r.than.luu.xu, 77); assert.equal(r.than.luu.cap[0], 3); assert.equal(r.than.luu.thang, 2); assert.equal(r.than.luu.loi, 0);
});
test('tạo người chơi hàng loạt từ một nơi thì bị chặn', async () => { let r; for (let k = 0; k < 25; k++) r = await goi('POST', '/api/nguoi-choi', { than: {} }); assert.equal(r.ma, 429); });

const MK = 'mat khau rat dai', dk = (khoa, ten, matKhau = MK) => goi('POST', '/api/dang-ky', { khoa, than: { ten, matKhau } }), dn = (khoa, ten, matKhau = MK, gop_) => goi('POST', '/api/dang-nhap', { khoa, than: { ten, matKhau, ...(gop_ === undefined ? {} : { gop: gop_ }) } });
/** Mở máy chủ mới trên cùng cơ sở dữ liệu: các bộ đếm chặn gọi nhanh bắt đầu lại từ đầu. */
const mayMoi = async () => { may.close(); may = taoUngDung(kho, { nguon: 'https://game.test' }).listen(0); await new Promise((ok) => may.once('listening', ok)); goc = `http://127.0.0.1:${may.address().port}`; };
test('tài khoản: tạo, đăng nhập máy khác, vàng theo người', async () => {
  await mayMoi();
  const a = await moi({ xu: 100 }); let r = await dk(a.khoa, 'Lam.Dang'); assert.equal(r.ma, 201); assert.equal(r.than.tk, 'Lam.Dang'); assert.notEqual(r.than.khoa, a.khoa); const k1 = r.than.khoa; assert.equal((await dongBo(a.khoa, [])).ma, 401, 'mã phiên cũ hết dùng'); r = await dongBo(k1, [gop({ xu: 50 })]); assert.equal(r.than.luu.xu, 150); assert.equal(r.than.tk, 'Lam.Dang');
  const b = await moi({}); r = await dn(b.khoa, 'lam.dang'); assert.equal(r.ma, 200, 'máy trống thì vào thẳng'); assert.equal(r.than.luu.xu, 150); assert.equal(r.than.tk, 'Lam.Dang'); const k2 = r.than.khoa; assert.equal((await dongBo(k2, [gop({ xu: 5 })])).than.luu.xu, 155); assert.equal((await dongBo(k1, [])).than.luu.xu, 155, 'hai máy chung một túi');
  assert.equal((await dk((await moi({})).khoa, 'LAM.dang')).ma, 409, 'trùng tên, khác chữ hoa'); assert.equal((await dk(k1, 'khac123')).ma, 409); r = await goi('POST', '/api/dang-xuat', { khoa: k2 }); assert.equal(r.ma, 204); assert.equal((await dongBo(k2, [])).ma, 401); assert.equal((await dongBo(k1, [])).ma, 200, 'máy kia vẫn vào được');
  const h = (await kho.hoi('SELECT mat_khau FROM tai_khoan')).rows; assert.ok(h.every((x) => x.mat_khau.startsWith('scrypt$') && !x.mat_khau.includes(MK)));
});
test('máy khách đang có vàng: phải hỏi, gộp hoặc bỏ, không nhân đôi', async () => {
  const a = await moi({ xu: 100 }), k = (await dk(a.khoa, 'gopvang')).than.khoa, b = await moi({ xu: 40, van: 2 }); let r = await dn(b.khoa, 'gopvang'); assert.equal(r.ma, 409); assert.equal(r.than.canChon, true); assert.equal(r.than.may.xu, 40); assert.equal(r.than.taiKhoan.xu, 100); assert.equal((await dongBo(b.khoa, [])).than.luu.xu, 40, 'chưa chọn thì chưa đổi gì');
  r = await dn(b.khoa, 'gopvang', MK, true); assert.equal(r.than.luu.xu, 140); assert.equal((await dongBo(b.khoa, [])).ma, 401); const c = await moi({ xu: 70, van: 1 }); r = await dn(c.khoa, 'gopvang', MK, false); assert.equal(r.than.luu.xu, 140); assert.equal((await dongBo(k, [])).than.luu.xu, 140);
  const d = await moi({ xu: 9 }), k2 = (await dk(d.khoa, 'nguoikhac')).than.khoa; r = await dn(k2, 'gopvang'); assert.equal(r.than.luu.xu, 140, 'đổi tài khoản thì không gộp'); const e = await moi({}); assert.equal((await dn(e.khoa, 'nguoikhac')).than.luu.xu, 9, 'tài khoản kia còn nguyên');
});
test('mật khẩu: sai thì báo chung chung, quá năm lần thì khoá, đổi thì máy khác bị đăng xuất', async () => {
  const a = await moi({}), k = (await dk(a.khoa, 'khoathu')).than.khoa, b = await moi({}); for (const [t, m] of [['ab', MK], ['có dấu', MK], ['hople', 'ngan'], ['hople', '12345678'], ['hoplehople', 'hoplehople']]) assert.equal((await dk(b.khoa, t, m)).ma, 400, t + m);
  const kb = (await dn(b.khoa, 'khoathu')).than.khoa, c = await moi({}), r = await goi('POST', '/api/doi-mat-khau', { khoa: k, than: { matKhau: 'mat khau moi hon' } }); assert.equal(r.ma, 200); assert.equal((await dongBo(kb, [])).ma, 401); assert.equal((await dongBo(k, [])).ma, 401); assert.equal((await dongBo(r.than.khoa, [])).ma, 200);
  const s1 = await dn(c.khoa, 'khoathu'), s2 = await dn(c.khoa, 'khongcothat'); assert.equal(s1.ma, 401); assert.deepEqual(s1.than, s2.than, 'không lộ tên nào có thật'); for (let i = 0; i < 4; i++) assert.equal((await dn(c.khoa, 'khoathu', 'sai bet nhe')).ma, 401); assert.equal((await dn(c.khoa, 'khoathu', 'mat khau moi hon')).ma, 429, 'đã khoá thì mật khẩu đúng cũng phải đợi'); assert.equal((await goi('POST', '/api/doi-mat-khau', { khoa: c.khoa, than: { matKhau: 'mat khau moi hon' } })).ma, 409);
  assert.equal((await goi('POST', '/api/dang-nhap', { khoa: c.khoa, than: { ten: { a: 1 }, matKhau: ['x'] } })).ma, 401);
});
test('đang đăng nhập thì không nhập mã chuyển máy được, khỏi mất tài khoản', async () => { const a = await moi({ xu: 5 }), k = (await dk(a.khoa, 'giutk')).than.khoa, b = await moi({ xu: 7 }), m = (await goi('POST', '/api/ma-chuyen', { khoa: b.khoa, than: {} })).than.ma; assert.equal((await goi('POST', '/api/nhan-ma', { khoa: k, than: { ma: m } })).ma, 409); assert.equal((await dongBo(k, [])).than.luu.xu, 5); });

test('quản trị: phải là tên trong ADMIN_TK và nhập lại mật khẩu; lưu cấu hình có lịch sử, chặn ghi đè', async () => {
  may.close(); may = taoUngDung(kho, { nguon: 'https://game.test', admin: new Set(['sepxep']) }).listen(0); await new Promise((ok) => may.once('listening', ok)); goc = `http://127.0.0.1:${may.address().port}`; const { apCauHinh } = await import('../../src/sim/cauhinh.js'), { CH, ENEMIES, WEAPONS } = await import('../../src/sim/data.js');
  assert.equal((await dk((await moi({})).khoa, 'SepXep')).ma, 409, 'tên quản trị đã giữ chỗ thì không ai đăng ký được'); const hash = (await kho.hoi("SELECT mat_khau FROM tai_khoan WHERE ten_khoa = 'giutk'")).rows[0].mat_khau, m = await moi({}), id = (await kho.hoi('SELECT nguoi_choi FROM thiet_bi ORDER BY tao_luc DESC LIMIT 1')).rows[0].nguoi_choi; await kho.hoi("INSERT INTO tai_khoan (nguoi_choi, ten_dn, ten_khoa, mat_khau) VALUES ($1, 'SepXep', 'sepxep', $2)", [id, hash]);
  const A = m.khoa, B = (await dk((await moi({ xu: 10 })).khoa, 'dan_thuong')).than.khoa, q = (cach, duong, ma, than, khoa = A) => goi(cach, '/api/quan-tri/' + duong, { khoa, than, dau: ma ? { 'X-Quan-Tri': ma } : {} }); let r = await dongBo(A, []); assert.equal(r.than.qt, true); assert.equal((await dongBo(B, [])).than.qt, false);
  assert.equal((await q('POST', 'mo', '', { matKhau: MK }, B)).ma, 403); assert.equal((await q('POST', 'mo', '', { matKhau: 'sai' })).ma, 401); r = await q('POST', 'mo', '', { matKhau: MK }); assert.equal(r.ma, 200); const ma = r.than.ma;
  for (const [c, d] of [['GET', 'cau-hinh'], ['GET', 'nguoi'], ['GET', 'tong-quan']]) { assert.equal((await q(c, d, '')).ma, 403, d); assert.equal((await q(c, d, ma, undefined, B)).ma, 403, 'mã quản trị của máy khác không dùng được'); assert.equal((await q(c, d, ma)).ma, 200, d); }
  try {
    r = await q('POST', 'cau-hinh', ma, { v: 0, ghiChu: 'thử', ch: { 'chung.quaiMau': 150, 'vk.0.suc': 99999, 'vk.1.ten': 'Tên <b>mới</b>', 'la.hoac': 1, 'quai.0.mau': 'x', 'chung.xu': 100 } }); assert.equal(r.ma, 200, JSON.stringify(r.than)); assert.deepEqual(r.than.ch, { 'chung.quaiMau': 150, 'vk.0.suc': 400, 'vk.1.ten': 'Tên b mới /b' }); assert.equal(CH.quaiMau, 1.5); assert.equal(WEAPONS[1].name, 'Tên b mới /b'); const v = r.than.v;
    assert.equal((await q('POST', 'cau-hinh', ma, { v: 0, ch: {} })).ma, 409, 'bản cũ không đè được bản mới'); r = await goi('GET', '/api/cau-hinh'); assert.equal(r.than.v, v); assert.equal(r.than.ch['chung.quaiMau'], 150); assert.equal((await dongBo(B, [])).than.chv, v); r = await q('POST', 'cau-hinh', ma, { v, ch: {} }); assert.equal(r.ma, 200); assert.equal(CH.quaiMau, 1); assert.equal(ENEMIES[0].hp, 30); r = await q('GET', 'cau-hinh', ma); assert.equal(r.than.lichSu.length, 2); assert.equal(r.than.lichSu[1].ghiChu, 'thử');
  } finally { apCauHinh({}); }
  r = await q('GET', 'nguoi?tim=dan_', ma); assert.equal(r.than.nguoi.length, 1); const d = r.than.nguoi[0]; assert.equal((await q('GET', 'nguoi?tim=%25', ma)).than.nguoi.length, 0, 'dấu % không thành ký tự đại diện'); r = await q('POST', `nguoi/${d.id}`, ma, { viec: 'xu', so: 90 }); assert.equal(r.than.xu, 100); assert.equal((await dongBo(B, [])).than.luu.xu, 100); assert.equal((await q('POST', `nguoi/${d.id}`, ma, { viec: 'xu', so: 'abc' })).ma, 400);
  r = await q('POST', `nguoi/${d.id}`, ma, { viec: 'mat-khau' }); assert.match(r.than.matKhau, /^[a-z2-9]{12}$/); assert.equal((await dongBo(B, [])).ma, 401); const kh = await moi({}); r = await dn(kh.khoa, 'dan_thuong', r.than.matKhau); assert.equal(r.ma, 200); await q('POST', `nguoi/${d.id}`, ma, { viec: 'khoa', khoa: true }); assert.equal((await dongBo(r.than.khoa, [])).ma, 401);
  const cho = await moi({}); await q('POST', `nguoi/${d.id}`, ma, { viec: 'mat-khau' }); assert.equal((await q('POST', `nguoi/${id}`, ma, { viec: 'khoa', khoa: true })).ma, 403, 'không khoá được quản trị'); assert.ok(cho); r = await q('GET', 'tong-quan', ma); assert.ok(r.than.nhatKy.some((x) => x.viec === 'Đặt lại mật khẩu') && !JSON.stringify(r.than.nhatKy).includes('matKhau')); assert.ok(r.than.nguoi > 3);
  assert.equal((await goi('POST', '/api/doi-mat-khau', { khoa: A, than: { matKhau: 'mat khau quan tri' } })).ma, 403, 'quản trị đổi mật khẩu phải có mật khẩu cũ'); r = await goi('POST', '/api/doi-mat-khau', { khoa: A, than: { matKhau: 'mat khau quan tri', matKhauCu: MK } }); assert.equal(r.ma, 200); assert.equal((await q('GET', 'nguoi', ma, undefined, r.than.khoa)).ma, 403, 'đổi phiên thì phải mở lại');
});
