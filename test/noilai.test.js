import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CH } from '../src/sim/data.js';
import { PH } from '../src/sim/game.js';
import { GIU_SANH, IM, Phong } from '../worker/phong.js';

function giaWs() {
  const ls = { message: [], close: [], error: [] }, sent = [];
  return { sent, closed: 0, send(d) { sent.push(d); }, close(ma) { if (this.closed) return; this.closed = ma || 1005; for (const f of ls.close) f(); }, addEventListener(t, f) { ls[t]?.push(f); }, emit(d) { for (const f of ls.message) f({ data: d }); }, tin(t) { return sent.filter((x) => typeof x === 'string').map((x) => JSON.parse(x)).filter((m) => m.t === t); } };
}
/** Phòng hai người đang đánh. di(ms): cho thời gian trôi, ai còn nối thì vẫn báo đều. */
function phong() {
  const o = { now: 10_000 }, ph = o.ph = new Phong({ now: () => o.now, autoTimer: false }); o.a = giaWs(); o.b = giaWs(); ph.join(o.a, 'An', '', true, 0, [], 0); ph.join(o.b, 'Bình', '', false, 1, [], 0);
  o.ka = o.a.tin('hello')[0].token; o.kb = o.b.tin('hello')[0].token; o.a.emit('{"t":"start"}'); o.im = new Set();
  o.di = (ms) => { for (let t = 0; t < ms; t += 100) { o.now += 100; if (t % 2000 === 0) for (const s of ph.seats.values()) if (s.ws && !o.im.has(s.ws)) s.ws.emit(`{"t":"ping","at":${t}}`); for (const p of ph.game?.players.values() || []) if (!o.chet) p.hp = p.maxHp; ph.beat(); } };
  o.di(300); return o;
}

test('mất kết nối giữa trận: đồng đội đánh tiếp, người vắng không trúng đòn, vào lại đúng ghế với đồ cũ', () => {
  const o = phong(), g = o.ph.game, b = g.players.get(1); b.weapons[3] = 2; b.xu = 12; o.b.close();
  assert.equal(b.online, false); assert.equal(g.hurtPlayer(b, 50, 0, 0), false); assert.equal(g.coMat, 1); assert.ok(!g.alive().includes(b));
  const t = g.tick; o.di(20_000); assert.ok(g.tick > t + 300, 'trận vẫn chạy');
  const b2 = giaWs(); o.ph.join(b2, 'Bình', o.kb, false, 0, [], 0); const h = b2.tin('hello')[0];
  assert.equal(h.slot, 1); assert.equal(h.giu, CH.giuCho); assert.equal(g.players.get(1), b); assert.equal(b.weapons[3], 2); assert.ok(b.xu >= 12); assert.ok(b.online && b.safe >= 2.5, 'vừa vào lại được miễn đòn một lúc'); o.ph.shut();
});

test('hết thời gian giữ chỗ thì mất ghế; tự bấm rời phòng thì trả ghế ngay', () => {
  const o = phong(); o.b.close(); o.di(CH.giuCho * 1000 - 2000); assert.equal(o.ph.seats.size, 2); o.di(3000); assert.equal(o.ph.seats.size, 1); assert.equal(o.ph.game.players.size, 1);
  const c = giaWs(); o.ph.join(c, 'Bình', o.kb, false, 0, [], 0); assert.ok(c.tin('no').length); o.ph.shut();
  const q = phong(); q.b.emit('{"t":"roi"}'); assert.equal(q.ph.seats.size, 1); assert.ok(q.b.closed); q.di(500); assert.equal(q.ph.game.players.size, 1); q.ph.shut();
  assert.ok(GIU_SANH < CH.giuCho * 1000);
});

test('đường truyền chết mà không báo đóng: im 8 giây thì coi như mất kết nối', () => {
  const o = phong(); o.im.add(o.b); o.di(IM - 1500); assert.ok(o.ph.game.players.get(1).online); o.di(3000); assert.equal(o.ph.game.players.get(1).online, false); assert.equal(o.b.closed, 4002); assert.ok(o.ph.game.players.get(0).online); o.ph.shut();
});

test('cả phòng mất kết nối thì trận đứng yên, có người vào lại thì đếm 2 giây rồi chạy tiếp', () => {
  const o = phong(), g = o.ph.game; o.a.close(); o.b.close(); o.di(200); const t = g.tick; o.di(60_000); assert.equal(g.tick, t); assert.equal(g.phase, PH.FIGHT);
  const a2 = giaWs(); o.ph.join(a2, 'An', o.ka, false, 0, [], 0); const m = a2.tin('tam').at(-1); assert.ok(m.on && m.con === 2000, 'vào lại thấy đếm ngược ngay'); o.di(1500); assert.equal(g.tick, t); o.di(1500); assert.ok(g.tick > t); assert.equal(a2.tin('tam').at(-1).on, false); o.ph.shut();
});

test('người còn đứng duy nhất mất kết nối: đợi chứ không xử thua, không bấm Chơi tiếp được; hết giờ giữ chỗ mới thua', () => {
  const o = phong(), g = o.ph.game; o.chet = true; g.players.get(0).down = true; g.players.get(0).hp = 0; o.b.close(); o.di(300); const t = g.tick, m = o.a.tin('tam').at(-1);
  assert.ok(m.on && m.cho && m.by === 'Bình'); o.a.emit('{"t":"tam","on":false}'); o.di(5000); assert.equal(g.tick, t); assert.equal(g.phase, PH.FIGHT);
  const b2 = giaWs(); o.ph.join(b2, 'Bình', o.kb, false, 0, [], 0); g.players.get(1).safe = 1e9; o.di(2600); assert.ok(g.tick > t); assert.equal(g.phase, PH.FIGHT);
  b2.close(); o.di(CH.giuCho * 1000 + 6000); assert.equal(g.phase, PH.OVER); o.ph.shut();
});

test('thẻ nâng cấp: chỉ còn đợi người vắng thì 5 giây sau máy chọn giúp', () => {
  const o = phong(), g = o.ph.game; CH.chonThe = 30; g.enemies = []; g.pending = 1; g.after = PH.FIGHT; g.deal(); assert.equal(g.phase, PH.CARDS); o.b.close(); g.pick(0, 0); o.di(3000); assert.equal(g.phase, PH.CARDS, 'chờ một chút phòng khi vào lại ngay'); o.di(3500); assert.notEqual(g.phase, PH.CARDS); CH.chonThe = 10; o.ph.shut();
});

test('chơi đội: hồn mỗi người giảm theo số người, chỉnh được ở trang quản trị; một mình thì nguyên', async () => {
  const { Game } = await import('../src/sim/game.js'), { MUC, apCauHinh } = await import('../src/sim/cauhinh.js'), nhan = (n) => { const g = new Game({ seed: 3, online: n > 1 }); for (let i = 0; i < n; i++) g.addPlayer(i, 'n' + i); g.start(); const p = g.players.get(0), h = p.hon; g.gain(100); return p.hon - h; }, mot = nhan(1);
  assert.ok(Math.abs(mot - 12) < 1e-9); [[2, 0.7], [3, 0.5], [4, 0.4]].forEach(([n, k]) => assert.ok(Math.abs(nhan(n) - mot * k) < 1e-9)); void MUC;
  apCauHinh({ 'chung.hon2': 90, 'chung.hon': 200, 'chung.giuCho': 60 }); assert.ok(Math.abs(nhan(2) - mot * 1.8) < 1e-9); assert.ok(Math.abs(nhan(1) - mot * 2) < 1e-9); assert.equal(CH.giuCho, 60); apCauHinh({}); assert.ok(Math.abs(nhan(2) - mot * 0.7) < 1e-9); assert.equal(CH.giuCho, 180);
});

test('Đá Hư Không chỉ lấy được một lần: có rồi thì rương, thánh vật trùm và Chợ không ra nữa', async () => {
  const { THANH_VAT, bocDo } = await import('../src/sim/thanhvat.js'), i = THANH_VAT.findIndex((t) => t.m.proj), dem = (co) => { let n = 0; for (let k = 0; k < 6000; k++) if (bocDo(Math.random, 25, 40, co, k % 3, []) === i) n++; return n; };
  assert.equal(THANH_VAT.filter((t) => t.m.proj).length, 1); assert.ok(dem(THANH_VAT.map(() => 0)) > 0); assert.equal(dem(THANH_VAT.map((_, k) => (k === i ? 1 : 0))), 0);
});
