import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeSnap, encodeInput, encodeSnap } from '../src/net/protocol.js';
import { E, ENEMIES, EV, ST, TICK, WEAPONS } from '../src/sim/data.js';
import { Game, PH } from '../src/sim/game.js';
import { khienDai } from '../src/sim/vukhi2.js';
import { Phong } from '../worker/phong.js';

/** WebSocket giả gọn nhẹ để kiểm thử trực tiếp luật phòng chơi chung. */
function fakeWs() {
  const ls = { message: [], close: [], error: [] }, sent = [];
  return {
    sent, closed: false,
    send(d) { sent.push(d); },
    close() { if (this.closed) return; this.closed = true; for (const f of ls.close) f(); },
    addEventListener(t, f) { ls[t]?.push(f); },
    emit(data) { for (const f of ls.message) f({ data }); },
    jsons() { return sent.filter((x) => typeof x === 'string').map((x) => JSON.parse(x)); },
  };
}

test('mục 1: tạm dừng chơi đội (dừng, đếm 2 giây, chỉ FIGHT/INTER, người dừng rời phòng, vào lại, đặt lại đồng hồ)', () => {
  let now = 10_000;
  const ph = new Phong({ now: () => now, autoTimer: false });
  const a = fakeWs(), b = fakeWs();
  ph.join(a, 'An', '', true, 0, [], 0);
  ph.join(b, 'Binh', '', false, 1, [], 0);
  const tokA = a.jsons().find((m) => m.t === 'hello').token;

  // LOBBY không cho tạm dừng
  a.emit(JSON.stringify({ t: 'tam', on: true }));
  assert.equal(ph.tam, null);

  // Bắt đầu trận
  a.emit(JSON.stringify({ t: 'start' }));
  assert.equal(ph.game.phase, PH.FIGHT);
  now += 100; ph.beat();
  const tick0 = ph.game.tick;
  assert.ok(tick0 >= 3);

  // CARDS không cho tạm dừng
  ph.game.phase = PH.CARDS;
  b.emit(JSON.stringify({ t: 'tam', on: true }));
  assert.equal(ph.tam, null);
  ph.game.phase = PH.FIGHT;

  // Bình bấm tạm dừng trong PH.FIGHT
  b.emit(JSON.stringify({ t: 'tam', on: true }));
  assert.equal(ph.tam?.name, 'Binh');
  assert.deepEqual(a.jsons().at(-1), { t: 'tam', on: true, by: 'Binh', slot: 1, con: 0 });
  assert.deepEqual(b.jsons().at(-1), { t: 'tam', on: true, by: 'Binh', slot: 1, con: 0 });

  // Trong lúc dừng: beat() không gọi step(), lệnh di chuyển bị bỏ qua
  const p0 = ph.game.players.get(0), x0 = p0.x;
  a.emit(encodeInput({ seq: 1, mx: 1, mz: 0, nut: 0 }));
  now += 5000; ph.beat();
  assert.equal(ph.game.tick, tick0);
  assert.equal(p0.x, x0);

  // An rớt mạng rồi vào lại lúc đang dừng: phải nhận snapshot và bảng Tạm dừng
  const a2 = fakeWs();
  ph.join(a2, 'An', tokA, false, 0, [], 0);
  assert.ok(a2.sent.some((x) => x instanceof ArrayBuffer), 'vào lại lúc dừng phải nhận snapshot');
  assert.deepEqual(a2.jsons().find((m) => m.t === 'tam'), { t: 'tam', on: true, by: 'Binh', slot: 1, con: 0 });

  // An (người khác) bấm Chơi tiếp -> đếm 2 giây
  a2.emit(JSON.stringify({ t: 'tam', on: false }));
  assert.equal(a2.jsons().at(-1).con, 2000);
  now += 1500; ph.beat();
  assert.equal(ph.game.tick, tick0, 'chưa đủ 2 giây vẫn dừng');
  now += 500; ph.beat();
  assert.equal(ph.tam, null, 'đủ 2 giây tự chạy lại');
  assert.deepEqual(a2.jsons().at(-1), { t: 'tam', on: false });
  assert.equal(ph.game.tick, tick0, 'đặt lại đồng hồ phòng, không nhảy cóc');
  now += 40; ph.beat();
  assert.equal(ph.game.tick, tick0 + 1, 'nhịp sau chạy bình thường 1 nhịp');

  // Cho phép dừng ở PH.INTER, và người dừng rời phòng thì tự chạy tiếp
  ph.game.phase = PH.INTER;
  b.emit(JSON.stringify({ t: 'tam', on: true }));
  assert.equal(ph.tam?.slot, 1);
  b.close();
  assert.equal(ph.tam, null, 'người dừng rời phòng thì tự chạy tiếp');
  assert.deepEqual(a2.jsons().filter((m) => m.t === 'tam').at(-1), { t: 'tam', on: false });

  // Khi kết thúc ván: gửi tin JSON 'ket', người vào lại cũng nhận được 'ket'
  ph.game.phase = PH.FIGHT;
  ph.game.players.get(0).down = true;
  ph.game.players.get(1).down = true;
  now += 50; ph.beat();
  assert.equal(ph.game.phase, PH.OVER);
  const ket = a2.jsons().find((m) => m.t === 'ket');
  assert.ok(ket && Array.isArray(ket.data.players));
  const a3 = fakeWs();
  ph.join(a3, 'An', tokA, false, 0, [], 0);
  assert.ok(a3.jsons().some((m) => m.t === 'ket'), 'vào lại lúc kết thúc vẫn nhận bảng thống kê');
  ph.shut();
});

test('mục 2: đạn quái chạm người sống là tan (kể cả đang miễn đòn), người gục thì bay qua', () => {
  const g = new Game({ seed: 2 }); g.addPlayer(0, 'a'); g.start(); g.obstacles = []; g.nen.clear(); g.enemies = []; g.left = 99; g.acc = -1e9;
  const p = g.players.get(0); p.x = 0; p.z = 0; p.weapons = p.weapons.map(() => 0);

  // Đang miễn đòn (safe > 0): không mất máu nhưng đạn vẫn biến mất
  const hp0 = p.hp; p.safe = 5;
  g.shoot(0, -0.35, 0, 8, 20, 0);
  g.events = [];
  g.stepShots(TICK);
  assert.equal(p.hp, hp0, 'đang miễn đòn không mất máu');
  assert.equal(g.shots.length, 0, 'đạn vẫn biến mất khi chạm người đang miễn đòn');
  assert.ok(g.events.some((e) => e[0] === EV.SHOT_END));

  // Người đang chạy: đạn chạm vẫn biến mất
  p.safe = 5; p.x = 0; p.z = 0;
  g.shoot(0, -0.2, 0, 12, 20, 0);
  g.stepShots(TICK);
  assert.equal(g.shots.length, 0);

  // Người đang gục: đạn bay qua không mất
  p.down = true; p.safe = 0; p.x = 0; p.z = 0;
  g.shoot(0, -0.1, 0, 6, 20, 0);
  g.stepShots(TICK);
  assert.equal(g.shots.length, 1, 'người đang gục thì đạn bay qua');
});

test('mục 3: bảng thống kê tính đúng mọi nguồn sát thương, chỉ tính máu thật sự mất, đủ các chỉ số', () => {
  const g = new Game({ seed: 4 }); g.addPlayer(0, 'An', 0); g.start(); g.obstacles = []; g.nen.clear(); g.enemies = []; g.left = 99; g.acc = -1e9;
  const p = g.players.get(0); p.x = 0; p.z = 0; p.weapons = p.weapons.map(() => 0); g.crit = () => 0;

  // Overkill: quái còn 15 máu, đánh 1000 -> chỉ tính 15
  const e1 = g.spawn(E.YEUTINH, 2, 0); e1.state = ST.MOVE; e1.hp = e1.maxHp = 15;
  g.hurtEnemy(e1, 1000, p, 1, 0, 0, false, 0);
  assert.equal(p.tk.vk[0], 15, 'chỉ tính phần máu thật sự mất');

  // Sát thương lên trùm
  const boss = g.spawn(E.CHUONG, 5, 0); boss.state = ST.MOVE; boss.hp = boss.maxHp = 5000;
  g.hurtEnemy(boss, 120, p, 1, 0, 0, false, 4);
  assert.equal(p.tk.vk[4], 120);
  assert.equal(p.tk.trum, 120);

  // Vũng lửa (12) và cháy (0) và bệnh dịch (20) và chiêu đặc biệt và khác
  const e2 = g.spawn(E.LINH, -6, 0); e2.state = ST.MOVE; e2.hp = e2.maxHp = 1e5; e2.def = { ...e2.def, speed: 0, range: 0 };
  g.zone(p, -6, 0, 2, 1, 20, 0, 12, false);
  g.thieu(e2, p, 15, 2, 0);
  for (let i = 0; i < 20; i++) g.stepZones(TICK);
  assert.ok(p.tk.vk[12] > 0, 'vũng lửa tính cho Bình Hỏa Ngục');
  assert.ok(p.tk.vk[0] > 15, 'cháy tính cho Kiếm Tro');

  // Chiêu đặc biệt và Khác
  p.dangChieu = true; g.hurtEnemy(e2, 50, p, 1, 0, 0); p.dangChieu = false;
  g.hurtEnemy(e2, 33, p, 1, 0, 0, false, 'khac');
  assert.equal(p.tk.chieu, 50);
  assert.equal(p.tk.khac, 33);

  // Chịu đòn, hồi máu, gục, Xu Cổ
  p.safe = 0; p.hp = 40; p.maxHp = 50;
  g.hurtPlayer(p, 20, 1, 0);
  assert.ok(p.tk.chiu > 0);
  g.hoiMau(p, 15);
  assert.ok(p.tk.hoi > 0);
  p.safe = 0; g.hurtPlayer(p, 999, 1, 0);
  assert.equal(p.tk.guc, 1);
  g.congXu(25);

  // Trước khi start() ở sảnh chờ, thời gian không cộng vào runTime
  const g0 = new Game({ seed: 4 }); g0.addPlayer(0, 'An', 0);
  for (let i = 0; i < 60; i++) g0.step();
  g0.start();
  assert.equal(g0.thongKe().time, 0, 'thời gian chạy bắt đầu từ 0 khi vào trận');

  const tk = g.thongKe();
  assert.equal(tk.players.length, 1);
  const pl = tk.players[0];
  assert.equal(pl.chieu, 50);
  assert.equal(pl.khac, 33);
  assert.equal(pl.trum, 120);
  assert.equal(pl.guc, 1);
  assert.ok(pl.xu >= 25);
  assert.ok(pl.vk.some(([id, d]) => id === 12 && d > 0));
});

test('mục 4: Khiên Thánh đứng 3 giây ở bậc I, tăng đều tới 6,5 giây ở bậc V', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(khienDai), [3, 3.875, 4.75, 5.625, 6.5]);
  const doTat = (bac) => {
    const g = new Game({ seed: 6 }); g.addPlayer(0, 'a'); g.start(); g.obstacles = []; g.nen.clear(); g.enemies = [];
    const p = g.players.get(0); p.weapons = p.weapons.map((_, i) => (i === 18 ? bac : 0)); p.safe = 99;
    let s = 0;
    for (let i = 0; i < 10 / TICK; i++) { g.acc = -1e9; g.left = 99; g.step(); if (i > 0 && !p.khien) { s = (i + 1) * TICK; break; } }
    return s;
  };
  const t1 = doTat(1), t5 = doTat(5);
  assert.ok(t1 >= 2.9 && t1 <= 3.15, `bậc I tắt sau ${t1}s`);
  assert.ok(t5 >= 6.4 && t5 <= 6.65, `bậc V tắt sau ${t5}s`);
});

test('mục 5: cả 24 vũ khí đều có mô tả và hiệu ứng bậc V hoạt động thật', () => {
  assert.ok(WEAPONS.every((w) => typeof w.v5 === 'string' && w.v5.length > 5), 'mọi vũ khí đều có mô tả v5');

  const san = (vk, opts = {}) => {
    const g = new Game({ seed: opts.seed || 7 }); g.addPlayer(0, 'a', opts.hero || 0); g.start(); g.obstacles = []; g.nen.clear(); g.enemies = []; g.left = 999; g.acc = -1e9;
    const p = g.players.get(0); p.x = 0; p.z = 0; p.safe = 999; p.weapons = p.weapons.map((_, i) => (i === vk ? 5 : 0));
    const q = (x, z, hp = 1e5) => { const e = g.spawn(E.LINH, x, z); e.state = ST.MOVE; e.hp = e.maxHp = hp; e.def = { ...e.def, speed: 0, range: 0 }; return e; };
    const evs = [];
    const di = (s, stop = () => false) => { for (let k = 0; k < s * 30 && !stop(); k++) { g.acc = -1e9; g.pending = 0; p.hp = p.maxHp; g.step(); evs.push(...g.events); g.events = []; } };
    return { g, p, q, evs, di };
  };

  // 0 Kiếm Tro: nhát thứ 3 phóng kiếm khí lửa (kind 8)
  { const { g, q, di } = san(0); q(0, 2); q(0, 7); let co = false; di(4, () => (co = g.bolts.some((b) => b.kind === 8))); assert.ok(co, '0 Kiếm Tro'); }
  // 1 Băng Luân: định kỳ bung rộng gấp rưỡi
  { const { evs, q, di } = san(1); q(0, 3); di(7, () => evs.some((e) => e[0] === EV.V5 && e[1] === 1)); assert.ok(evs.some((e) => e[0] === EV.V5 && e[1] === 1), '1 Băng Luân'); }
  // 2 Cầu Hư Không: nổ thành hố đen kéo quái lại
  { const { g, q, di } = san(2); const a = q(0, 3), b = q(1.6, 3); di(4, () => g.hoDen.length > 0); assert.ok(g.hoDen.length > 0, '2 Cầu Hư Không tạo hố đen'); const d0 = Math.hypot(b.x - g.hoDen[0].x, b.z - g.hoDen[0].z); di(0.4); assert.ok(Math.hypot(b.x - g.hoDen[0].x, b.z - g.hoDen[0].z) < d0, '2 Cầu Hư Không kéo quái lại'); void a; }
  // 3 Trượng Dẫn Sét: con cuối chuỗi bị sét trời giáng và choáng
  { const { evs, q, di } = san(3); q(0, 3); const c = q(0, 5.5); di(3, () => evs.some((e) => e[0] === EV.V5 && e[1] === 3)); assert.ok(evs.some((e) => e[0] === EV.V5 && e[1] === 3) && c.state === ST.STUN, '3 Trượng Dẫn Sét'); }
  // 4 Nỏ Máu: mũi cuối là đại tiễn (kind 9), luôn chí mạng kể cả crit = 0
  { const { g, q, evs, di } = san(4); g.crit = () => 0; q(0, 5); let dai = false; di(3, () => { if (g.bolts.some((b) => b.kind === 9)) dai = true; return evs.some((e) => e[0] === EV.V5 && e[1] === 4); }); assert.ok(dai && evs.some((e) => e[0] === EV.HURT_E && e[5] === 1), '4 Nỏ Máu đại tiễn luôn chí mạng'); }
  // 5 Búa Hành Lễ: dư chấn vòng rộng
  { const { evs, q, di } = san(5); q(0, 3); di(3, () => evs.some((e) => e[0] === EV.V5 && e[1] === 5)); assert.ok(evs.some((e) => e[0] === EV.V5 && e[1] === 5), '5 Búa Hành Lễ'); }
  // 6 Kinh Gọi Hồn: lính xương chém trọn vòng (trúng cả sau lưng) và hết giờ nổ to gấp rưỡi
  { const { g, evs, q, di } = san(6); q(0, 1.5); const sau = q(0, -1.5); di(7, () => evs.some((e) => e[0] === EV.V5 && e[1] === 60)); assert.ok(evs.some((e) => e[0] === EV.V5 && e[1] === 6) && evs.some((e) => e[0] === EV.V5 && e[1] === 60), '6 Kinh Gọi Hồn'); void g; void sau; }
  // 7 Lưỡi Hái Linh Hồn: nhát thứ 3 quét rộng gấp rưỡi và kết liễu mạnh hơn (25% máu)
  { const { evs, q, di } = san(7); q(0, 2); const yeu = q(0, 4.4, 1000); yeu.hp = 240; di(5, () => evs.some((e) => e[0] === EV.V5 && e[1] === 7)); assert.ok(evs.some((e) => e[0] === EV.V5 && e[1] === 7) && !yeu.alive, '7 Lưỡi Hái'); }
  // 8 Đại Kiếm Phán Quyết: thánh kiếm toả bốn luồng kiếm khí
  { const { evs, q, di } = san(8); q(0, 2.5); di(4, () => evs.some((e) => e[0] === EV.V5 && e[1] === 8)); assert.ok(evs.some((e) => e[0] === EV.V5 && e[1] === 8), '8 Đại Kiếm'); }
  // 9 Bão Từ Băng Giá: sét giáng xuống con vừa bị đóng băng
  { const { evs, q, di } = san(9); q(0, 2.8); di(6, () => evs.some((e) => e[0] === EV.V5 && e[1] === 9)); assert.ok(evs.some((e) => e[0] === EV.V5 && e[1] === 9), '9 Bão Từ'); }
  // 10 Đạo Quân Tử Thần: quét thêm nhát thứ hai rộng hơn
  { const { evs, q, di } = san(10); q(0, 3); di(5, () => evs.some((e) => e[0] === EV.V5 && e[1] === 10)); assert.ok(evs.some((e) => e[0] === EV.V5 && e[1] === 10), '10 Tử Thần'); }
  // 11 Mắt Vực Thẳm: tia tắt thì con ngươi nổ tung ở đích
  { const { evs, q, di } = san(11); q(0, 5); di(4, () => evs.some((e) => e[0] === EV.V5 && e[1] === 11)); assert.ok(evs.some((e) => e[0] === EV.V5 && e[1] === 11), '11 Mắt Vực Thẳm'); }
  // 12 Bình Hỏa Ngục: vũng lửa tàn thì phun trào
  { const { evs, q, di } = san(12); q(0, 3); di(5, () => evs.some((e) => e[0] === EV.V5 && e[1] === 12)); assert.ok(evs.some((e) => e[0] === EV.V5 && e[1] === 12), '12 Bình Hỏa Ngục'); }
  // 13 Cung Sương Giá: trúng đích là đóng băng, mảnh văng mọi phía
  { const { evs, q, di } = san(13); const e = q(0, 3.5); di(2, () => evs.some((e2) => e2[0] === EV.V5 && e2[1] === 13)); assert.ok(evs.some((e2) => e2[0] === EV.V5 && e2[1] === 13) && e.state === ST.STUN, '13 Cung Sương Giá'); }
  // 14 Lông Quạ Gọi Sét: lông quay về gọi sét đánh theo
  { const { evs, q, di } = san(14); q(0, 3.5); di(3, () => evs.some((e) => e[0] === EV.V5 && e[1] === 14)); assert.ok(evs.some((e) => e[0] === EV.V5 && e[1] === 14), '14 Lông Quạ'); }
  // 15 Gai Máu: cuối hàng nở đoá gai khổng lồ
  { const { evs, q, di } = san(15); q(0, 3); di(3, () => evs.some((e) => e[0] === EV.V5 && e[1] === 15)); assert.ok(evs.some((e) => e[0] === EV.V5 && e[1] === 15), '15 Gai Máu'); }
  // 16 Thiên Thạch Băng Hỏa: mỗi loạt kèm thiên thạch khổng lồ
  { const { evs, q, di } = san(16); q(0, 4); di(3, () => evs.some((e) => e[0] === EV.V5 && e[1] === 16)); assert.ok(evs.some((e) => e[0] === EV.V5 && e[1] === 16), '16 Thiên Thạch'); }
  // 17 Bầy Quạ Huyết Lôi: tan thành mưa lông máu
  { const { g, evs, q, di } = san(17); q(0, 4); let mua = false; di(6, () => { if (g.bolts.some((b) => b.kind === 10)) mua = true; return mua && evs.some((e) => e[0] === EV.V5 && e[1] === 17); }); assert.ok(mua && evs.some((e) => e[0] === EV.V5 && e[1] === 17), '17 Bầy Quạ'); }
  // 18 Khiên Thánh: tắt hay vỡ đều nổ sóng thánh
  { const { g, p, evs, q, di } = san(18); q(0, 2); di(7, () => evs.some((e) => e[0] === EV.V5 && e[1] === 18)); assert.ok(evs.some((e) => e[0] === EV.V5 && e[1] === 18), '18 Khiên Thánh tự tắt nổ sóng'); p.khien = 1; p.safe = 0; evs.length = 0; g.hurtPlayer(p, 20, 1, 0); assert.ok(g.events.some((e) => e[0] === EV.V5 && e[1] === 18), '18 Khiên Thánh bị vỡ nổ sóng'); }
  // 19 Trống Da Quỷ: nhịp thứ ba dội thêm hai vòng sóng
  { const { evs, q, di } = san(19); q(0, 2); di(10, () => evs.filter((e) => e[0] === EV.V5 && e[1] === 19).length >= 2); assert.ok(evs.filter((e) => e[0] === EV.V5 && e[1] === 19).length >= 2, '19 Trống Da Quỷ'); }
  // 20 Sương Ôn Dịch: chết vì bệnh thì nổ độc, KHÔNG nổ dây chuyền
  { const { g, p, evs, q, di } = san(20); const a = q(0, 2, 10), b = q(0.6, 2, 10); di(0.2); p.weapons[20] = 0; a.benhDen = g.time + 4; a.benhV5 = true; a.benhP = p; a.benhDmg = 500; b.benhDen = g.time + 4; b.benhV5 = true; b.benhP = p; b.benhDmg = 500; g.events = []; g.hurtEnemy(a, 50, p, 1, 0, 0, false, 20); assert.ok(!b.alive, 'vụ nổ độc giết con bên cạnh'); assert.equal(g.events.filter((e) => e[0] === EV.V5 && e[1] === 20).length, 1, 'không nổ dây chuyền'); void evs; }
  // 21 Đầu Lâu Cười: cú nảy cuối tách thành ba đầu lâu nhỏ
  { const { g, evs, q, di } = san(21); q(0, 2.5); let nho = 0; di(4, () => { nho = Math.max(nho, g.laus.filter((s) => s.nho).length); return nho >= 3; }); assert.ok(nho >= 3 && evs.some((e) => e[0] === EV.V5 && e[1] === 21), '21 Đầu Lâu Cười'); }
  // 22 Susano'o Giáng Thế: cứ ba đao bồi một nhát chữ thập
  { const { evs, q, di } = san(22); q(0, 2.5); di(8, () => evs.some((e) => e[0] === EV.V5 && e[1] === 22)); assert.ok(evs.some((e) => e[0] === EV.V5 && e[1] === 22), '22 Susanoo'); }
  // 23 Cốt Long Ôn Dịch: rồng tan thì long châu nổ, gieo dịch cả vùng
  { const { evs, q, di } = san(23); q(0, 3); di(6, () => evs.some((e) => e[0] === EV.V5 && e[1] === 23)); assert.ok(evs.some((e) => e[0] === EV.V5 && e[1] === 23), '23 Cốt Long'); }
});

test('mục 6: mỗi người chỉ được đồng đội cứu một lần trong ván, sang đợt vẫn tự đứng dậy', () => {
  const g = new Game({ seed: 3, online: true }); g.addPlayer(0, 'An'); g.addPlayer(1, 'Binh'); g.start(); g.obstacles = []; g.nen.clear(); g.enemies = []; g.left = 99; g.acc = -1e9;
  const [a, b] = [g.players.get(0), g.players.get(1)]; b.safe = 999;

  // Lần gục 1: đồng đội cứu được
  g.hurtPlayer(a, 999, 0, 0); assert.ok(a.down && !a.daCuu);
  b.x = a.x + 1; b.z = a.z;
  for (let i = 0; i < 95; i++) g.step();
  assert.ok(!a.down && a.daCuu, 'cứu được lần đầu và đánh dấu đã dùng lượt cứu');
  assert.equal(b.tk.cuu, 1, 'ghi nhận 1 lần cứu bạn');
  assert.equal(decodeSnap(encodeSnap(g, [])).players[0].daCuu, true, 'trạng thái hết lượt cứu đi qua gói tin');

  // Lần gục 2: đứng cạnh 5 giây cũng không cứu được nữa
  a.safe = 0; g.hurtPlayer(a, 999, 0, 0); assert.ok(a.down);
  b.x = a.x + 0.8; b.z = a.z;
  for (let i = 0; i < 150; i++) g.step();
  assert.ok(a.down && a.revive === 0, 'lần hai đồng đội không cứu được nữa');

  // Sang đợt mới vẫn tự đứng dậy bình thường
  g.nextWave();
  assert.ok(!a.down && a.hp > 0, 'sang đợt mới tự đứng dậy');

  // Sang đợt tự đứng dậy trước khi được đồng đội cứu không làm mất lượt cứu
  b.safe = 0; g.hurtPlayer(b, 999, 0, 0); assert.ok(b.down && !b.daCuu);
  g.nextWave();
  assert.ok(!b.down && !b.daCuu, 'sang đợt đứng dậy không tính vào lượt đồng đội cứu');
});

test('mục 7: bốn trùm cuối tăng 25% sát thương, trùm trước đó giữ nguyên', () => {
  assert.equal(ENEMIES[E.PHONGCAM].dmg, 62);
  assert.equal(ENEMIES[E.KEGACLO].dmg, 72);
  assert.equal(ENEMIES[E.CHUATE].dmg, 80);
  assert.equal(ENEMIES[E.CHUATE2].dmg, 85);
  assert.equal(ENEMIES[E.DAOHUYET].dmg, 24);
  assert.equal(ENEMIES[E.CHUONG].dmg, 28);
  assert.equal(ENEMIES[E.CHETCHIM].dmg, 31);
  assert.equal(ENEMIES[E.PHUTHUY].dmg, 36);
  assert.equal(ENEMIES[E.CAIBONG].dmg, 42);
});
