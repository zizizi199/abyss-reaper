import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../src/sim/game.js';
import { DAT, NHIP_LUA, VANH_LUA, dmgScale } from '../src/sim/data.js';

/** Một người đứng yên ở (x, z) giữa đợt 26, không có quái. */
const dung = (x, z) => { const g = new Game({ seed: 3 }); g.addPlayer(0, 'a', 0); g.start(); g.wave = 26; g.khu = 3; g.obstacles = []; g.enemies = []; g.nen.clear(); const p = g.players.get(0); p.maxHp = p.hp = 1e6; p.x = x; p.z = z; return [g, p]; };
const chay = (g, giay) => { for (let i = 0; i < giay * 30; i++) { g.dat = null; g.acc = -99; g.left = 30; g.pending = 0; g.step(); } };

test('vành lửa chỉ đốt đúng dải lửa nhìn thấy, đứng xa bên ngoài hay đứng bên trong đều không bỏng', () => {
  for (const [d, bong] of [[0, false], [DAT.lua.r - 0.1, false], [DAT.lua.r + VANH_LUA / 2, true], [DAT.lua.r + VANH_LUA + 0.1, false], [14, false]]) { const [g, p] = dung(d, 0); g.lo = { x: 0, z: 0, r: DAT.lua.r, cho: 0, life: 5, dmg: 20 }; chay(g, 3); assert.equal(p.hp < 1e6, bong, `cách tâm ${d}`); }
});
test('hố lửa không đốt người đứng ngoài mép, và nhiều hố chồng nhau chỉ đốt một lần mỗi nhịp', () => {
  { const [g, p] = dung(1.2, 0); g.ho(0, 0, 1.15, 0, 5, 20, 2); chay(g, 3); assert.equal(p.hp, 1e6); }
  const [g, p] = dung(0, 0); for (let i = 0; i < 5; i++) g.ho(i * 0.1, 0, 1.15, 0, 6, 20, 2); chay(g, 4); const lan = (1e6 - p.hp) / 20; assert.ok(lan >= 4 && lan <= Math.ceil(4 / NHIP_LUA) + 1, `bị ${lan} lần`);
});
test('lửa của map 4 không giết một người đủ máu trong vài giây', () => { for (const w of [24, 30]) { const moiGiay = DAT.dmg * dmgScale(w) * DAT.khe.dmg / NHIP_LUA; assert.ok(moiGiay < 35, `đợt ${w}: ${moiGiay.toFixed(0)} máu mỗi giây`); } });
