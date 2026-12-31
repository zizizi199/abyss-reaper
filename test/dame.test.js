import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CH, E, ENEMIES, danScale, dmgScale } from '../src/sim/data.js';
import { Game } from '../src/sim/game.js';
import { apCauHinh } from '../src/sim/cauhinh.js';

test('từ đợt 13 đạn quái nhẹ hơn cú đánh gần, sức đánh tăng đều chứ không vọt', () => {
  assert.equal(danScale(12), dmgScale(12)); assert.ok(Math.abs(danScale(20) / dmgScale(20) - 0.75) < 1e-9);
  for (let w = 2; w <= 30; w++) { assert.ok(dmgScale(w) > dmgScale(w - 1)); assert.ok(dmgScale(w) / dmgScale(w - 1) < 1.1, `đợt ${w} tăng quá 10%`); }
});

test('không bao giờ có quá số quái biết bắn đã định, chơi đội thì thêm; chỉnh được ở trang quản trị', () => {
  const nhieu = (n, w) => { const g = new Game({ seed: 5, online: n > 1 }); for (let i = 0; i < n; i++) g.addPlayer(i, 'n' + i); g.start(); g.wave = w; g.enemies = []; for (let i = 0; i < 60; i++) g.pack(4); return g.enemies.filter((e) => (e.def.kieu === 'phep' || e.def.kieu === 'tho') && !e.def.phan).length; };
  assert.equal(nhieu(1, 25), 4); assert.equal(nhieu(1, 13), 4); assert.equal(nhieu(3, 25), 8); assert.ok(nhieu(1, 7) > 4, 'đợt đầu giữ nguyên');
  apCauHinh({ 'chung.sung': 2, 'chung.danDon': 50, 'chung.donCuoi': 20 }); assert.equal(nhieu(1, 25), 2); assert.ok(Math.abs(danScale(30) / dmgScale(30) - 0.5) < 1e-9); const cao = dmgScale(30); apCauHinh({}); assert.ok(dmgScale(30) < cao); assert.equal(CH.sung, 4); void E; void ENEMIES;
});
