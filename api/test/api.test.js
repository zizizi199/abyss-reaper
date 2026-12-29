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
