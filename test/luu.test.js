import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Luu, SoVan } from '../src/luu.js';
import { MayLuu } from '../src/mayluu.js';
import { cacNvMo } from '../src/mokhoa.js';

const khoTam = (o = {}) => { const m = new Map(Object.entries(o)); return { get: (k) => m.get(k) || '', set: (k, v) => m.set(k, v), m }; };
/** Máy chủ giả: cộng xu theo thao tác, bỏ thao tác trùng mã. */
const chu = () => { const c = { xu: 0, cap: [], id: new Set(), tat: false, matTraLoi: false, goi: 0 }; c.mang = async (url, { body, headers }) => { c.goi++; if (c.tat) throw new TypeError('rớt mạng'); const b = JSON.parse(body || '{}'), tra = (luu, them = {}) => { if (c.matTraLoi) { c.matTraLoi = false; throw new TypeError('mất trả lời'); } return { ok: true, status: 200, json: async () => ({ luu, ...them }) }; }; if (url.endsWith('nguoi-choi')) { c.xu = b.luu.xu; return tra({ xu: c.xu, cap: b.luu.cap }, { khoa: 'k' }); } assert.equal(headers.Authorization, 'Bearer k'); for (const o of b.thaoTac) { assert.equal(o.gui, undefined); if (!c.id.has(o.id)) { c.id.add(o.id); c.xu += o.xu || 0; } } return tra({ xu: c.xu, cap: c.cap }); }; return c; };

test('rớt mạng giữa chừng: chơi tiếp, gửi bù đúng một lần', async () => {
  const kho = khoTam({ 'abyss-luu': JSON.stringify({ xu: 40 }) }), l = new Luu(kho), c = chu(), m = new MayLuu(l, kho, 'http://x', c.mang); m.hen = () => {}; l.them(5); assert.ok(await m.gui()); assert.equal(c.xu, 45); assert.equal(l.doi.length, 0);
  c.tat = true; l.them(10); l.them(3); assert.equal(l.doi.length, 1, 'dồn vào một gói'); assert.ok(!await m.gui()); assert.equal(l.xu, 58); l.them(2); assert.equal(l.doi.length, 2, 'gói đã gửi thì không sửa nữa'); c.tat = false; c.matTraLoi = true; assert.ok(!await m.gui()); assert.equal(c.xu, 60, 'máy chủ đã nhận nhưng trả lời bị rớt'); assert.ok(await m.gui()); assert.equal(c.xu, 60); assert.equal(l.xu, 60);
  l.them(4); const l2 = new Luu(kho); assert.equal(l2.doi.length, 1, 'mở lại trang vẫn còn thao tác đang đợi'); assert.equal(l2.xu, 64);
});
test('nhận bản máy chủ khi còn thao tác đang đợi: không mất phần vừa nhặt', () => { const l = new Luu(khoTam()); l.them(100); assert.ok(l.mua(0)); const con = l.xu; l.nhan({ xu: 500, cap: [] }); assert.equal(l.xu, 500 + con); assert.equal(l.cap[0], 1); l.rut(); assert.equal(l.xu, 600); });
test('mở khoá: lúc đầu chỉ có Kael, đạt điều kiện thì mở và báo đúng một lần', () => {
  const kho = khoTam(), l = new Luu(kho), bao = []; assert.deepEqual(cacNvMo(l), [0]); const v = new SoVan(l, {}, khoTam(), (i) => bao.push(i)), me = { xu: 0, weapons: [1], rel: [] }, s = (wave, kills, phase = 1) => ({ wave, kills, phase });
  for (const [w, k] of [[1, 0], [2, 60], [5, 300]]) v.xem(me, s(w, k)); assert.deepEqual(bao, [], 'mới tới đợt 5 thì chưa qua'); v.xem(me, s(6, 400)); v.xem(me, s(6, 450)); assert.deepEqual(bao, [1]); assert.equal(l.ha, 400); v.ket(s(6, 480, 4)); v.ket(s(6, 480, 4)); assert.equal(l.ha, 480); assert.equal(l.van, 1);
  v.xem(me, s(1, 0)); assert.deepEqual(v.moi_, []); v.xem(me, s(2, 2600)); assert.deepEqual(bao, [1, 2]); assert.equal(l.xa, 6); v.xem({ ...me, rel: Array(15).fill(1) }, s(2, 2600)); assert.deepEqual(bao, [1, 2, 4]); v.xem(me, s(16, 2600)); v.ket(s(30, 2700, 5)); assert.deepEqual(bao, [1, 2, 4, 3, 5]); assert.equal(l.thang, 1);
  assert.deepEqual(cacNvMo(new Luu(kho)), [0, 1, 2, 3, 4, 5], 'mở lại trang vẫn còn');
});
test('rời phòng giữa ván rồi vào lại: số quái hạ không cộng trùng', () => { const l = new Luu(khoTam()), t = khoTam(), S = { code: 'ABCDE' }, me = { xu: 3, weapons: [], rel: [] }, a = new SoVan(l, S, t); a.xem(me, { wave: 4, kills: 200, phase: 1 }); a.chot({ wave: 4, kills: 230, phase: 1 }); const b = new SoVan(l, S, t); b.xem(me, { wave: 5, kills: 300, phase: 1 }); assert.equal(l.ha, 300); assert.equal(l.xu, 3); });
test('Lời Nguyền: máy chủ chưa biết thì không mất, biết rồi thì gửi bù một lần, bản lưu cũ vẫn đọc được', () => {
  const kho = khoTam({ 'abyss-luu': JSON.stringify({ xu: 5, cap: [1, 2], vk: [2, 10], thang: 3 }) }), l = new Luu(kho); assert.equal(l.bacLoi, 1); assert.deepEqual([...l.vk], [2, 10]); assert.equal(l.thangLoi(1), 2); assert.equal(l.bacLoi, 2);
  const cu = { xu: 5, cap: [1, 2], quai: [], vk: [2, 10], do: [], van: 0, xa: 0, thang: 3, ha: 0 }; l.nhan(cu); assert.equal(l.bacLoi, 2, 'API cũ không trả về loi'); assert.equal(l.doi.length, 0);
  l.nhan({ ...cu, loi: 0 }); assert.equal(l.bacLoi, 2); assert.deepEqual(l.doi.map((o) => o.loi), [2]); l.nhan({ ...cu, loi: 0 }); assert.equal(l.doi.length, 1); l.doi = []; l.nhan({ ...cu, loi: 2 }); assert.equal(l.doi.length, 0); l.nhan({ ...cu, loi: 4 }); assert.equal(l.bacLoi, 4, 'nhận bậc từ máy khác');
});

/** Máy chủ thật (API Express trên CSDL thử) để chạy trọn đường đăng nhập từ phía trình duyệt. */
test('đăng nhập: vàng đi theo tài khoản, đăng xuất thì máy sạch, hỏi khi có hai tiến trình', async (t) => {
  let api; try { api = await Promise.all([import('../api/kho.js'), import('../api/ung-dung.js')]); } catch { t.skip('chưa cài thư viện của api'); return; } const [{ moKho }, { taoUngDung }] = api; let csdl; try { csdl = await moKho(''); } catch { t.skip('chưa cài thư viện của api'); return; }
  await csdl.dungBang(); const s = taoUngDung(csdl).listen(0); await new Promise((ok) => s.once('listening', ok)); const goc = `http://127.0.0.1:${s.address().port}`, may = (o) => { const kho = khoTam(o), l = new Luu(kho), m = new MayLuu(l, kho, goc); m.hen = () => {}; return { kho, l, m }; };
  try {
    const A = may(); A.l.them(80); await A.m.dangKyTk('Nguoi_Choi', 'mat khau dai'); assert.equal(A.m.tk, 'Nguoi_Choi'); assert.equal(A.l.xu, 80); A.l.them(20); await A.m.dangXuat(); assert.equal(A.l.xu, 0, 'đăng xuất thì máy trống'); assert.equal(A.m.tk, ''); assert.equal(A.kho.get('abyss-khoa'), '');
    const B = may(); await B.m.dangNhap('nguoi_choi', 'mat khau dai'); assert.equal(B.l.xu, 100, 'phần nhặt trước khi đăng xuất không mất'); const C = may(); C.l.them(30); await assert.rejects(C.m.dangNhap('nguoi_choi', 'mat khau dai'), (e) => e.than.canChon === true && e.than.may.xu === 30); assert.equal(C.l.xu, 30); await C.m.dangNhap('nguoi_choi', 'mat khau dai', false); assert.equal(C.l.xu, 100); assert.equal(C.l.doi.length, 0);
    B.l.them(7); await C.m.doiMatKhau('mat khau moi nua'); assert.ok(!await B.m.gui()); assert.equal(B.m.tk, ''); assert.equal(B.l.xu, 0, 'hết phiên thì không giữ bản sao vàng'); assert.equal(B.m.het, 'Nguoi_Choi'); await assert.rejects(B.m.dangNhap('nguoi_choi', 'mat khau dai'), /Sai tên/); await B.m.dangNhap('nguoi_choi', 'mat khau moi nua'); await B.m.gui(); assert.equal(B.l.xu, 107, 'phần chưa kịp gửi được gửi lại, không nhân đôi'); await C.m.gui(); assert.equal(C.l.xu, 107);
  } finally { s.close(); s.closeAllConnections?.(); await csdl.dong(); }
});
