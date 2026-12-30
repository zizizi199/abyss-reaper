import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CAC_MUC, apCauHinh, locCauHinh } from '../src/sim/cauhinh.js';
import { CH, CHIEU, DAT, ENEMIES, GHEP, HEROES, KHU, NHANH, STATS, SUC, WEAPONS } from '../src/sim/data.js';
import { Game } from '../src/sim/game.js';
import { THANH_VAT } from '../src/sim/thanhvat.js';

const chup = () => JSON.parse(JSON.stringify({ CH, CHIEU, DAT, ENEMIES, GHEP, HEROES: HEROES.map((h) => ({ ...h, power: h.power || 1 })), KHU, NHANH, STATS, SUC, THANH_VAT, WEAPONS })), gan = (a, b, d = '') => { if (typeof a === 'number' && typeof b === 'number') assert.ok(Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a)), `${d}: ${a} và ${b}`); else if (a && typeof a === 'object') for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) gan(a[k], b[k], `${d}.${k}`); else assert.equal(a, b, d); };
const choi = (giay = 25) => { const g = new Game({ seed: 5 }); g.addPlayer(0, 'a', 0); g.start(); for (let k = 0; k < giay * 30; k++) { g.input(0, { seq: k, mx: Math.sin(k * 0.05), mz: Math.cos(k * 0.05) }); g.step(); if (g.phase === 2) g.pick(0, 0); } return g; };

test('cấu hình trống thì mọi số liệu y như trong mã; áp rồi gỡ thì về đúng chỗ cũ', () => {
  const goc = chup(); apCauHinh({}); gan(goc, chup()); apCauHinh(Object.fromEntries(CAC_MUC.map((m) => [m.id, m.kieu === 'so' ? m.max : 'Tên thử']))); assert.notDeepEqual(chup().ENEMIES, goc.ENEMIES); apCauHinh({}); gan(goc, chup());
});
test('từng mục đều có tác dụng thật lên số liệu', () => { const goc = JSON.stringify(chup()), cam = []; for (const m of CAC_MUC) { apCauHinh({ [m.id]: m.kieu === 'so' ? m.max : 'Tên thử' }); if (JSON.stringify(chup()) === goc) cam.push(m.id); } apCauHinh({}); assert.deepEqual(cam, []); assert.ok(CAC_MUC.length > 200); });
test('lọc: bỏ mục lạ, gọt về khoảng cho phép, chữ không mang thẻ HTML, bằng mặc định thì không lưu', () => {
  assert.deepEqual(locCauHinh({ 'chung.quaiMau': 1e9, 'chung.quaiDon': 100, 'chung.xu': NaN, 'vk.0.ten': '  <img src=x>  ', 'vk.1.ten': '', 'vk.99.suc': 5, __proto__: { x: 1 }, constructor: 3 }), { 'chung.quaiMau': 400, 'vk.0.ten': 'img src=x' }); for (const o of [null, [], 'x', 5]) assert.deepEqual(locCauHinh(o), {});
});
test('chỉnh hết cỡ hai đầu thì ván vẫn chạy, không có số hỏng', () => { for (const k of ['min', 'max']) { apCauHinh(Object.fromEntries(CAC_MUC.filter((m) => m.kieu === 'so').map((m) => [m.id, m[k]]))); const g = choi(), p = g.players.get(0); for (const v of [p.hp, p.maxHp, p.x, p.speed, g.xp, p.xu, ...g.enemies.flatMap((e) => [e.hp, e.x])]) assert.ok(Number.isFinite(v), k); } apCauHinh({}); });
