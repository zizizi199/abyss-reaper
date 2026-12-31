import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game, PH } from '../src/sim/game.js';
import { CH, CHIEU, EV } from '../src/sim/data.js';
import { apCauHinh } from '../src/sim/cauhinh.js';

const ban = (online, nv = 0) => { const g = new Game({ seed: 4, online }); g.addPlayer(0, 'a', nv); g.addPlayer(1, 'b', 0); g.start(); g.enemies = []; return g; };
const chay = (g, giay) => { for (let i = 0; i < Math.round(giay * 30); i++) { g.acc = -99; g.step(); } };

test('chơi đội: mỗi người có 10 giây chọn thẻ nâng cấp, hết giờ thì máy chọn ngẫu nhiên', () => {
  const g = ban(true); g.pending = 1; chay(g, 0.1); assert.equal(g.phase, PH.CARDS); assert.equal(CH.chonThe, 10); g.pick(0, 1); const p = g.players.get(1), L = p.cards, tong = () => p.weapons.reduce((a, b) => a + b, 0) + Object.values(p.stats).reduce((a, b) => a + b, 0), cu = tong();
  chay(g, 9.5); assert.equal(g.phase, PH.CARDS, 'chưa hết giờ thì vẫn đợi'); chay(g, 0.6); assert.equal(g.phase, PH.FIGHT); assert.equal(tong(), cu + 1); assert.ok(L.some((c) => (c.w !== undefined ? p.weapons[c.w] : Object.values(p.stats).length)));
});
test('máy chọn giúp thì không phải lúc nào cũng lấy cùng một thẻ', () => {
  const dem = [0, 0, 0]; for (let seed = 1; seed <= 40; seed++) { const g = new Game({ seed, online: true }); g.addPlayer(0, 'a', 0); g.start(); g.pending = 1; const pick = g.pick.bind(g); g.pick = (s, i) => { dem[i]++; return pick(s, i); }; chay(g, 10.3); }
  assert.ok(dem.every((n) => n >= 4), dem.join());
});
test('chơi một mình thì không bị giục', () => { const g = new Game({ seed: 4 }); g.addPlayer(0, 'a', 0); g.start(); g.pending = 1; chay(g, 40); assert.equal(g.phase, PH.CARDS); });
test('quản trị đổi được thời gian chọn và thời gian của chiêu', () => {
  apCauHinh({ 'chung.chonThe': 5, 'nv.4.dai': 7, 'nv.5.dai': 5 }); { const g = ban(true); g.pending = 1; chay(g, 5.2); assert.equal(g.phase, PH.FIGHT); }
  { const g = ban(false, 4), p = g.players.get(0); p.nl = 1; g.input(0, { seq: 1, mx: 0, mz: 0, nut: 1 }); chay(g, 6.5); assert.ok(p.chieu, 'chiêu Aldric còn ở giây 6,5'); chay(g, 0.8); assert.ok(!p.chieu); }
  apCauHinh({}); assert.equal(CHIEU[4].dai, 4); assert.equal(CH.chonThe, 10);
});
test('chiêu kéo dài thì Vesna bắn thêm tên, Vô Danh gặt thêm nhát; mặc định giữ 14 tên và 4 nhát', () => {
  const dem = (nv, dai) => { apCauHinh(dai ? { [`nv.${nv}.dai`]: dai } : {}); const g = ban(false, nv), p = g.players.get(0); let n = 0; const ev = g.ev.bind(g); g.ev = (t, a, x, z, b, ...r) => { if (nv === 2 ? t === EV.TEN_MAU : t === EV.CHIEU_NO && b === 5) n++; ev(t, a, x, z, b, ...r); }; p.nl = 1; for (let i = 0; i < 6; i++) { const e = g.spawn(3, p.x + 2, p.z + i * 0.3); e.hp = e.maxHp = 1e9; e.def = { ...e.def, dmg: 0, speed: 0 }; } chay(g, 0.8); g.input(0, { seq: 1, mx: 0, mz: 0, nut: 1 }); chay(g, 10); apCauHinh({}); return n; };
  assert.equal(dem(2), 14); assert.ok(dem(2, 6) > 25); assert.equal(dem(5), 4); assert.ok(dem(5, 5) >= 8); assert.ok(dem(5, 0.5) >= 1);
});
