import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Luu } from '../src/luu.js';
import { MayLuu } from '../src/mayluu.js';

const khoTam = (o = {}) => { const m = new Map(Object.entries(o)); return { get: (k) => m.get(k) || '', set: (k, v) => m.set(k, v), m }; };
/** Máy chủ giả: cộng xu theo thao tác, bỏ thao tác trùng mã. */
const chu = () => { const c = { xu: 0, cap: [], id: new Set(), tat: false, matTraLoi: false, goi: 0 }; c.mang = async (url, { body, headers }) => { c.goi++; if (c.tat) throw new TypeError('rớt mạng'); const b = JSON.parse(body || '{}'), tra = (luu, them = {}) => { if (c.matTraLoi) { c.matTraLoi = false; throw new TypeError('mất trả lời'); } return { ok: true, status: 200, json: async () => ({ luu, ...them }) }; }; if (url.endsWith('nguoi-choi')) { c.xu = b.luu.xu; return tra({ xu: c.xu, cap: b.luu.cap }, { khoa: 'k' }); } assert.equal(headers.Authorization, 'Bearer k'); for (const o of b.thaoTac) { assert.equal(o.gui, undefined); if (!c.id.has(o.id)) { c.id.add(o.id); c.xu += o.xu || 0; } } return tra({ xu: c.xu, cap: c.cap }); }; return c; };

test('rớt mạng giữa chừng: chơi tiếp, gửi bù đúng một lần', async () => {
  const kho = khoTam({ 'abyss-luu': JSON.stringify({ xu: 40 }) }), l = new Luu(kho), c = chu(), m = new MayLuu(l, kho, 'http://x', c.mang); m.hen = () => {}; l.them(5); assert.ok(await m.gui()); assert.equal(c.xu, 45); assert.equal(l.doi.length, 0);
  c.tat = true; l.them(10); l.them(3); assert.equal(l.doi.length, 1, 'dồn vào một gói'); assert.ok(!await m.gui()); assert.equal(l.xu, 58); l.them(2); assert.equal(l.doi.length, 2, 'gói đã gửi thì không sửa nữa'); c.tat = false; c.matTraLoi = true; assert.ok(!await m.gui()); assert.equal(c.xu, 60, 'máy chủ đã nhận nhưng trả lời bị rớt'); assert.ok(await m.gui()); assert.equal(c.xu, 60); assert.equal(l.xu, 60);
  l.them(4); const l2 = new Luu(kho); assert.equal(l2.doi.length, 1, 'mở lại trang vẫn còn thao tác đang đợi'); assert.equal(l2.xu, 64);
});
test('nhận bản máy chủ khi còn thao tác đang đợi: không mất phần vừa nhặt', () => { const l = new Luu(khoTam()); l.them(100); assert.ok(l.mua(0)); const con = l.xu; l.nhan({ xu: 500, cap: [] }); assert.equal(l.xu, 500 + con); assert.equal(l.cap[0], 1); l.rut(); assert.equal(l.xu, 600); });
