import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeInput, decodeSnap, encodeInput, encodeSnap } from '../src/net/protocol.js';
import { WEAPONS, E, EV, HEROES, ST, TICK } from '../src/sim/data.js';
import { Game, PH } from '../src/sim/game.js';
import { buildMap } from '../src/sim/map.js';
import { ARENA, PLAYER, stepPlayer } from '../src/sim/physics.js';

const steps = (g, n) => { for (let i = 0; i < n; i++) g.step(); };
const inside = (o, x, z, r) => { if (!o.box) return Math.hypot(x - o.x, z - o.z) < o.r + r - 0.02; const dx = x - o.x, dz = z - o.z, lx = Math.abs(dx * o.c + dz * o.s), lz = Math.abs(-dx * o.s + dz * o.c); return lx < o.hw && lz < o.hd; };

test('cùng hạt giống thì mọi máy dựng ra cùng một sân', () => assert.deepEqual(buildMap(42), buildMap(42)));

test('người chơi không chui vào vật cản hay ra ngoài sân', () => {
  for (let s = 0; s < 20; s++) {
    const obs = buildMap(s), p = { x: 0, z: 0, vx: 0, vz: 0, r: PLAYER.r, face: 0, speed: PLAYER.speed };
    for (let i = 0; i < 3000; i++) { const a = Math.sin(i * 0.013 + s) * 6; stepPlayer(p, { mx: Math.sin(a), mz: Math.cos(a) }, TICK, obs); assert.ok(Math.abs(p.x) <= ARENA && Math.abs(p.z) <= ARENA); assert.ok(!obs.some((o) => inside(o, p.x, p.z, p.r)), `lọt vào vật cản ở sân ${s}`); }
  }
});

test('máy khách đoán trước trùng với máy chủ', () => {
  const g = new Game({ seed: 5 }), srv = g.addPlayer(0, 'a'), me = { ...srv };
  for (let i = 1; i < 400; i++) { const inp = { seq: i, mx: Math.sin(i / 30), mz: Math.cos(i / 41) }; g.input(0, inp); g.step(); stepPlayer(me, inp, TICK, g.obstacles); }
  assert.ok(Math.hypot(me.x - srv.x, me.z - srv.z) < 1e-9);
});

test('gói tin mã hoá rồi giải mã giữ nguyên trạng thái', () => {
  const g = new Game({ seed: 3 }); g.addPlayer(0, 'a'); g.addPlayer(2, 'b'); g.start(); steps(g, 200);
  const s = decodeSnap(encodeSnap(g, g.events)), p = g.players.get(2), q = s.players[1];
  assert.equal(s.enemies.length, g.enemies.length); assert.equal(s.events.length, g.events.length); assert.equal(q.slot, 2); assert.ok(Math.abs(p.x - q.x) < 0.006); assert.deepEqual(q.weapons, p.weapons);
});

test('lệnh sai định dạng bị bỏ qua, trị số bị giới hạn', () => {
  assert.equal(decodeInput(new ArrayBuffer(3)), null); const v = new DataView(encodeInput({ seq: 7, mx: 1, mz: -1 })); v.setInt8(3, 127);
  assert.deepEqual(decodeInput(v.buffer), { seq: 7, mx: 1, mz: -1, nut: 0 }); assert.equal(decodeInput(encodeInput({ seq: 1, mx: 0, mz: 0, nut: 1 })).nut, 1);
});

test('máu giữ nguyên khi sang đợt mới', () => {
  const g = new Game({ seed: 1 }), p = g.addPlayer(0, 'a'); g.start(); const me = g.players.get(0); me.hp = 37; me.safe = 1e9; g.left = 0.01; g.step(); assert.equal(g.phase, PH.INTER); steps(g, 100); assert.equal(g.wave, 2); assert.equal(me.hp, 37); void p;
});

test('hết đợt không tự hút: hồn ở xa nằm lại sang đợt sau, đi tới gần mới nhặt', () => {
  const g = new Game({ seed: 1 }); g.addPlayer(0, 'a'); g.start(); const p = g.players.get(0); p.safe = 1e9; g.enemies = []; g.drop(0, p.x + 9, p.z, 1); const d = [...g.drops.values()].at(-1);
  g.left = 0.01; g.step(); assert.equal(g.phase, PH.INTER); steps(g, 100); assert.equal(g.wave, 2); assert.ok(g.drops.has(d.id)); assert.equal(d.to, null);
  p.x = d.x + 0.5; p.z = d.z; g.xp = 0; steps(g, 20); assert.ok(!g.drops.has(d.id));
});

test('bước vào cổng thì tiền dưới đất về hết, thẻ lên cấp đợi sang sân mới', () => {
  const g = new Game({ seed: 8 }); g.addPlayer(0, 'a'); g.start(); const p = g.players.get(0); g.wave = 5; g.nextWave(); while (g.wave < 8) g.nextWave(); g.phase = PH.INTER; g.boss = null; g.enemies = []; g.ruong = []; g.drops.clear(); g.pending = 0; g.xp = 0; g.level = 1; p.safe = 1e9;
  g.xongDot(); assert.ok(g.cong); for (let i = 0; i < 30; i++) g.drop(0, 14 - i, -14, 3); g.drop(1, 13, 13); const hon = p.hon; steps(g, 60); assert.ok(g.drops.size >= 30, 'chưa vào cổng thì tiền nằm yên'); g.pending = 0; g.xp = 0;
  p.x = g.cong.x; p.z = g.cong.z; g.step(); assert.equal([...g.drops.values()].filter((d) => !d.kind).length, 0); assert.ok(p.hon > hon + 8); assert.ok(g.pending > 0); assert.equal(g.phase, PH.INTER); let k = 0; while (g.khu === 0 && k++ < 60) g.step(); assert.equal(g.khu, 1); assert.equal(g.phase, PH.FIGHT); steps(g, 45); assert.equal(g.phase, PH.CARDS);
});

test('hiểm họa từng khu: Hầm Mộ không có; triều làm chậm trừ trên bệ; phím đàn, khe lửa gây đau; đi qua được gói tin', () => {
  const chay = (w, giay, moi = () => {}) => { const g = new Game({ seed: 11 }); g.addPlayer(0, 'a'); g.start(); g.wave = w - 1; g.nextWave(); g.boss = null; const p = g.players.get(0), dem = {}; let dau = 0; for (let k = 0; k < giay * 30; k++) { g.enemies = []; g.acc = -1e9; g.left = 99; g.pending = 0; g.xp = -1e9; p.hp = p.maxHp = 1e5; moi(g, p); g.step(); for (const e of g.events) { dem[e[0]] = (dem[e[0]] || 0) + 1; if (e[0] === EV.HURT_P) dau++; } decodeSnap(encodeSnap(g, g.events)); g.events = []; } return { g, p, dem, dau }; };
  { const { dem, dau } = chay(3, 40); assert.ok(!dem[EV.TRIEU] && !dem[EV.DENTAT] && !dem[EV.HO] && !dau, 'Hầm Mộ yên'); }
  { let cham = 0, kho = 0; const nhanh = {}; const { dem, dau } = chay(10, 60, (g, p) => { const L = g.dat?.lut; if (!L || L.t < 0.3) return; if (L.t < 3) { p.x = L.be[0].x; p.z = L.be[0].z; p.vx = p.vz = 0; if (L.t > 1) { kho++; assert.equal(p.he ?? 1, 1, 'trên bệ không chậm'); } } else { p.x = L.be[0].x + 3.2; p.z = L.be[0].z; if (L.t > 3.4 && !L.be.some((b) => Math.hypot(b.x - p.x, b.z - p.z) < 2.2)) { cham++; assert.ok(p.speed < 5 && (p.he ?? 1) < 1); } } }); void nhanh; assert.ok(cham > 20 && kho > 20); assert.ok(dem[EV.TRIEU] >= 6 && dem[EV.TRIEU] % 3 === 0); assert.ok(dau > 0, 'tay chết đuối đánh được'); }
  { const { dem, dau } = chay(17, 70); assert.ok(dem[EV.LINE] >= 16 && dem[EV.DENTAT] >= 2); assert.ok(dau > 0); }
  { const { dem, dau, g } = chay(25, 60); assert.ok(dem[EV.HO] > 20 && dem[EV.LO] >= 1); assert.ok(dau > 0); assert.ok(g.hos.length <= 25); }
});

test('chiêu chuông: ba vùng đỏ hình quạt gây đau, khe giữa hai vùng và ngoài tầm thì an toàn', async () => {
  const { KHE, SK, TAM_CHUONG } = await import('../src/sim/data.js'); const thu = (goc, xa, rage = false) => {
    const g = new Game({ seed: 4 }); g.addPlayer(0, 'a'); g.start(); g.obstacles = []; g.nen.clear(); g.wave = 8; g.enemies = []; const e = g.spawn(E.CHUONG, 0, 0), p = g.players.get(0); let khe = null, dau = 0; e.hp = e.maxHp = 1e7; e.rage = rage; e.state = ST.WIND; e.skill = SK.CHUONG; const { CHIEU_TRUM } = globalThis.CT; CHIEU_TRUM[SK.CHUONG].dau(g, e, p, { to: 0.7, wind: 0.9, rage }); khe = e.khe;
    e.step = 0; for (let k = 0; k < 75; k++) { e.t = k / 30; g.enemies = []; p.weapons = p.weapons.map(() => 0); g.acc = -1e9; g.left = 99; p.hp = p.maxHp = 1e5; p.safe = 0; p.x = Math.sin(khe + goc) * xa; p.z = Math.cos(khe + goc) * xa; p.vx = p.vz = 0; CHIEU_TRUM[SK.CHUONG].nhip(g, e, p, { rage, k: 0 }); g.step(); } dau = 1e5 - p.hp; return dau; };
  globalThis.CT = await import('../src/sim/trum.js'); for (const i of [0, 1, 2]) { const t = i * Math.PI * 2 / 3; assert.equal(thu(t, 3), 0, 'giữa khe'); assert.equal(thu(t + KHE * 0.8, 4), 0, 'mép khe'); }
  const m = (xa, goc) => { const g = new Game({ seed: 4 }); g.addPlayer(0, 'a'); g.start(); g.obstacles = []; g.nen.clear(); g.enemies = []; g.left = 99; g.acc = -1e9; const p = g.players.get(0); p.weapons = p.weapons.map(() => 0); p.safe = 0; p.x = Math.sin(goc) * xa; p.z = Math.cos(goc) * xa; g.rings.push({ x: 0, z: 0, r: 1, khe: 0, dmg: 10, hit: new Set() }); const hp = p.hp; for (let k = 0; k < 45; k++) { g.acc = -1e9; g.step(); } return hp - p.hp; };
  assert.ok(m(4, Math.PI / 3) > 0, 'giữa vùng đỏ thì đau'); assert.ok(m(4, KHE * 1.25) > 0); assert.equal(m(4, 0), 0); assert.equal(m(TAM_CHUONG + 0.9, Math.PI / 3), 0, 'ngoài tầm');
});

test('đặc tính: mỗi người một kiểu, có tên và mô tả', () => {
  const g = new Game({ seed: 2 }); for (let i = 0; i < 4; i++) g.addPlayer(i, 'x' + i, [0, 2, 1, 4][i]); g.start(); const [k, v, s, a] = [0, 1, 2, 3].map((i) => g.players.get(i)); assert.equal(new Set(HEROES.map((h) => h.dac[0])).size, 6);
  assert.ok(g.power(k) > g.power(s) * 1.15 && g.haste(k) < g.haste(s), 'Kael đánh đau, chậm tay'); assert.ok(g.haste(v) > g.haste(s) * 1.15 && g.power(v) < g.power(s), 'Vesna nhanh tay, đòn nhẹ'); a.safe = s.safe = 0; a.hp = s.hp = 1000; a.stats.armor = 0; g.hurtPlayer(a, 100, 9, 9); g.hurtPlayer(s, 100, 9, 9); assert.equal(1000 - a.hp, 94); assert.equal(1000 - s.hp, 100);
});

test('Morthis nổ xác, Vô Danh gặt hồn: có tác dụng với mọi vũ khí', () => {
  const choi = (h) => { const g = new Game({ seed: 3 }); g.addPlayer(0, 'a', h); g.start(); g.nen.clear(); g.enemies = []; const p = g.players.get(0); p.weapons = p.weapons.map(() => 0); return [g, p]; };
  { const [g, p] = choi(3); let no = 0; for (let i = 0; i < 400; i++) { g.enemies = []; const a = g.spawn(E.YEUTINH, 5, 5), b = g.spawn(E.YEUTINH, 6, 5), c = g.spawn(E.YEUTINH, 12, 5); for (const e of [a, b, c]) { e.state = ST.MOVE; e.hp = e.maxHp = 1000; } g.hurtEnemy(a, 1e6, p, 0, 1, 0); if (b.hp < 1000) no++; assert.equal(c.hp, 1000, 'xa thì không trúng'); } assert.ok(no > 90 && no < 150, `nổ ${no}/400`); }
  { const [g, p] = choi(5), truoc = g.power(p); p.kills = 100; assert.ok(Math.abs(g.power(p) / truoc - 1.3) < 0.01); p.kills = 9999; assert.ok(Math.abs(g.power(p) / truoc - 1.5) < 0.01); }
});

test('tim rơi thưa: quanh 2% số quái thường', () => {
  const g = new Game({ seed: 9 }), p = g.addPlayer(0, 'a'); g.start(); g.pending = 0; let tim = 0; const goc = g.drop.bind(g); g.drop = (k, ...r) => { if (k) tim++; return goc(k, ...r); };
  for (let i = 0; i < 4000; i++) { const e = g.spawn(E.YEUTINH, 5, 5); e.state = ST.MOVE; g.hurtEnemy(e, 1e6, p, 0, 1, 0); g.enemies = []; g.drops.clear(); } assert.ok(tim > 45 && tim < 120, `rơi ${tim} tim`);
});

test('đầu trận: máu quanh 50, vũ khí bậc I yếu hơn bậc II', () => {
  for (let i = 0; i < 6; i++) { const g = new Game({ seed: 1 }), p = g.addPlayer(0, 'a', i); assert.ok(p.maxHp >= 42 && p.maxHp <= 58, `${p.H.name} ${p.maxHp}`); }
  const g = new Game({ seed: 1 }), p = g.addPlayer(0, 'a'); g.level = 24; g.gain(0); g.xp = 1e3; g.gain(0); assert.ok(g.level > 25); assert.equal(p.maxHp, 50 + Math.floor((g.level - 25) * 0.8), 'máu thêm theo cấp từ cấp 25');
  const danh = (bac) => { const g = new Game({ seed: 4 }); g.addPlayer(0, 'a'); g.start(); const p = g.players.get(0); g.crit = () => 0; g.R = () => 0.5; p.weapons[0] = bac; const e = g.spawn(E.LINH, p.x, p.z + 1.5); e.state = ST.STUN; e.dur = 99; const hp = e.hp; for (let k = 0; k < 20 && e.hp === hp; k++) g.stepWeapons(TICK); return hp - e.hp; };
  assert.equal(danh(1), 14); assert.equal(danh(2), 23);
});

test('số sát thương lớn đi qua gói tin không bị cắt', () => {
  const g = new Game({ seed: 2 }); g.addPlayer(0, 'a'); g.start(); const e = g.spawn(E.LINH, 3, 3); e.state = ST.MOVE; e.hp = e.maxHp = 1e6; g.events = []; g.hurtEnemy(e, 8765, g.players.get(0), 0, 1, 0); const v = decodeSnap(encodeSnap(g, g.events)).events.find((q) => q[0] === EV.HURT_E); assert.equal(Math.round(v[4] * 100), 8765);
});

test('nến xanh: mỗi đợt 4 ngọn, chạm vào thì vỡ ra đồ', () => {
  const g = new Game({ seed: 3 }); g.addPlayer(0, 'a'); g.start(); const p = g.players.get(0); p.safe = 1e9; g.enemies = []; g.left = 1e9; g.acc = -1e9; assert.equal(g.nen.size, 4);
  const [i] = g.nen, o = g.obstacles[i]; assert.equal(o.kind, 'candle'); p.x = o.x + 0.7; p.z = o.z; g.step(); assert.ok(!g.nen.has(i)); assert.ok(g.drops.size > 0); assert.ok(g.events.some((e) => e[0] === EV.NEN && e[1] === i && e[4] === 0));
  let hiem = 0; for (let k = 0; k < 3000; k++) { g.drops.clear(); g.voNen(i, o); hiem += [...g.drops.values()].filter((d) => d.kind > 1).length; } assert.ok(hiem > 700 && hiem < 980, `${hiem} món hiếm trên 3000 ngọn`);
});

test('bốn món hiếm: hút hồn, chuông trong màn hình, ngưng thời gian, phun lửa', () => {
  const san = () => { const g = new Game({ seed: 6 }); g.addPlayer(0, 'a'); g.start(); const p = g.players.get(0); p.safe = 1e9; p.x = p.z = 0; g.obstacles = []; g.nen.clear(); g.enemies = []; g.left = 1e9; g.acc = -1e9; p.weapons = p.weapons.map(() => 0); return { g, p, di: (n) => { for (let k = 0; k < n; k++) { g.acc = -1e9; g.pending = 0; g.step(); } } }; };
  { const { g, p, di } = san(); for (let k = 0; k < 5; k++) g.drop(0, 12, k); g.drop(1, 12, 9); g.dungMon(p, 2); di(60); assert.deepEqual([...g.drops.values()].map((d) => d.kind), [1], 'hút hết hồn, tim để lại'); }
  { const { g, p } = san(); g.datKhung(0, 6, 8); const R = Math.SQRT1_2, trong = [g.spawn(E.YEUTINH, 5 * R, -5 * R), g.spawn(E.SONGSINH, 7 * R, 7 * R), g.spawn(E.CHUOT, 0, 0)], ngoai = [g.spawn(E.YEUTINH, 7 * R, -7 * R), g.spawn(E.YEUTINH, -9 * R, -9 * R)], b = g.spawn(E.CHUONG, 0, 3); b.state = ST.MOVE; const n = g.enemies.length; g.dungMon(p, 3); assert.ok(trong.every((e) => !e.alive), 'trong màn hình chết hết'); assert.ok(ngoai.every((e) => e.alive && e.hp === e.maxHp), 'ngoài màn hình vẫn sống'); assert.equal(g.enemies.length, n, 'không tách thêm con'); assert.equal(b.hp, b.maxHp * 0.95); }
  { const { g, p, di } = san(), e = g.spawn(E.YEUTINH, 4, 0); e.state = ST.MOVE; g.dungMon(p, 4); di(110); assert.equal(e.x, 4); di(40); assert.ok(e.x < 3.9, 'hết giờ lại đi'); }
  { const { g, p, di } = san(); p.face = 0; const a = g.spawn(E.LINH, 0, 8), s = g.spawn(E.LINH, 0, -3); a.state = s.state = ST.STUN; a.dur = s.dur = 99; g.dungMon(p, 5); di(30); assert.ok(a.hp < a.maxHp, 'trước mặt cháy'); assert.equal(s.hp, s.maxHp, 'sau lưng không sao'); assert.ok(p.lua > 4 && p.lua < 6); }
});

test('triệu hồi: bậc I một con sống ngắn, không bao giờ quá ba con', () => {
  const chay = (bac, giay, rel = 0, leg = 0) => { const g = new Game({ seed: 4 }); g.addPlayer(0, 'a', 3); g.start(); const p = g.players.get(0); p.weapons = p.weapons.map(() => 0); if (leg) p.weapons[10] = bac; else p.weapons[6] = bac; if (rel) { p.rel[16] = rel; g.tinhDo(p); } g.obstacles = []; g.nen.clear(); g.left = 1e9; p.safe = 1e9; let nhieu = 0, song = 0; const lan = new Map(); for (let k = 0; k < giay * 30; k++) { g.acc = -1e9; g.enemies = []; g.step(); const L = g.allies.filter((a) => !a.than); nhieu = Math.max(nhieu, L.length); for (const a of L) { lan.set(a.id, (lan.get(a.id) || 0) + 1 / 30); song = Math.max(song, lan.get(a.id)); } } return { nhieu, song, than: g.allies.filter((a) => a.than).length }; };
  const a = chay(1, 25); assert.equal(a.nhieu, 1); assert.ok(a.song < 3.2, `sống ${a.song}`); const b = chay(5, 40); assert.ok(b.nhieu >= 2 && b.nhieu <= 3); assert.ok(b.song > 4.5 && b.song < 5.3); assert.ok(chay(5, 40, 3).nhieu <= 3, 'Sáo Xương cũng không vượt ba'); const c = chay(5, 40, 0, 1); assert.ok(c.nhieu >= 2 && c.nhieu <= 3); assert.equal(c.than, 1, 'huyền thoại có một Tử Thần');
});

test('mỗi vũ khí có tác dụng riêng', () => {
  const san = (vk, bac = 3) => { const g = new Game({ seed: 6 }); g.addPlayer(0, 'a'); g.start(); const p = g.players.get(0); p.safe = 1e9; p.x = p.z = 0; g.obstacles = []; g.nen.clear(); g.enemies = []; g.left = 1e9; g.crit = () => 0; p.weapons = p.weapons.map((_, i) => (i === vk ? bac : 0)); const quai = (x, z, t = E.LINH, hp = 1e6) => { const e = g.spawn(t, x, z); e.state = ST.MOVE; e.hp = e.maxHp = hp; e.def = { ...e.def, speed: 0, range: 0 }; return e; }; return { g, p, quai, di: (s, xong = () => false) => { for (let k = 0; k < s * 30 && !xong(); k++) { g.acc = -1e9; g.pending = 0; p.x = p.z = 0; g.step(); } } }; };
  { const { g, quai, di } = san(0), e = quai(0, 1.6); di(3, () => e.chayDen > g.time); assert.ok(e.chayDen > g.time, 'kiếm: nhát ba gây cháy'); }
  { const { quai, di, g } = san(1), e = quai(0, 2.3); di(6, () => e.state === ST.STUN); assert.equal(e.state, ST.STUN, 'băng luân: đóng băng'); void g; }
  { const { quai, di } = san(4), gan = quai(0, 3.6, E.YEUTINH, 100), xa = quai(6, 0); di(1.6); assert.ok(xa.hp < 1e6 && gan.hp === 100, 'nỏ: nhắm con khoẻ nhất'); }
  { const { quai, di } = san(5), e = quai(4, 0); di(3, () => e.hp < 1e6); assert.ok(e.hp < 1e6 && e.state === ST.STUN, 'búa: rơi từ xa, choáng'); }
  { const { quai, di } = san(7), e = quai(0, 2.6, E.YEUTINH); di(1.2); assert.ok(Math.hypot(e.x, e.z) < 2.45, 'hái: kéo lại gần'); }
  { const { quai, di } = san(13), a = quai(0, 3), b = quai(0.8, 4.6), c = quai(-0.8, 4.6); di(1.6); assert.ok(a.hp < 1e6 && b.hp < 1e6 && c.hp < 1e6, 'cung: nổ mảnh ra sau'); }
  { const { quai, di, g } = san(14), e = quai(0, 2.5); let n = 0; const h = g.hurtEnemy.bind(g); g.hurtEnemy = (...a) => { n++; return h(...a); }; di(0.4); const luc = n; di(1); assert.ok(luc >= 1 && n > luc, 'lông quạ: trúng cả lượt về'); void e; }
  { const { quai, di } = san(15), L = [1.8, 3.2, 4.6].map((z) => quai(0, z)); di(1.4); assert.ok(L.every((e) => e.hp < 1e6), 'gai: trúng cả hàng'); }
  { const { quai, di, g } = san(11), e = quai(0, 7), f = quai(0, 3); di(2); assert.ok(e.hp < 1e6 && f.hp < 1e6, 'mắt: tia xuyên cả hàng'); void g; }
  { const { quai, di, g } = san(17), e = quai(7, 0); di(3); assert.ok(e.hp < 1e6, 'bầy quạ: tự đuổi tới'); void g; }
});

test('co-op: gục được đồng đội cứu, cả đội gục mới thua', () => {
  const g = new Game({ seed: 1, online: true }); g.addPlayer(0, 'a'); g.addPlayer(1, 'b'); g.start(); const [a, b] = [g.players.get(0), g.players.get(1)]; g.acc = -1e9; g.left = 1e9;
  g.hurtPlayer(a, 999, 0, 0); assert.ok(a.down); b.safe = 1e9; b.x = a.x + 1; b.z = a.z; steps(g, 100); assert.ok(!a.down && a.hp > 0);
  a.safe = b.safe = 0; g.hurtPlayer(a, 999, 0, 0); g.hurtPlayer(b, 999, 0, 0); g.step(); assert.equal(g.phase, PH.OVER);
});

test('thẻ lên cấp: mỗi người một bộ, hết giờ thì tự chọn', () => {
  const g = new Game({ seed: 1, online: true }); g.addPlayer(0, 'a'); g.addPlayer(1, 'b'); g.start(); g.gain(10); g.step(); assert.equal(g.phase, PH.CARDS); g.pick(0, 1); assert.equal(g.players.get(0).cards, null); assert.ok(g.players.get(1).cards); assert.equal(g.pick(1, 9), false); g.wait = 0; g.step(); assert.equal(g.players.get(1).cards, null);
});

/** Đi hết đoạn giữa hai đợt: mở rương trùm, chọn thánh vật, qua Chợ, bước vào cổng. */
const sangDot = (g, p, xem = {}) => { const w = g.wave; for (let k = 0; k < 900 && g.wave === w && g.phase !== PH.WIN; k++) { g.pending = 0; g.xp = -1e9; p.safe = 1e9; const r = g.ruong.find((q) => q.dac && !q.mo); if (r) { p.x = r.x; p.z = r.z; xem.ruong = 1; } if (g.phase === PH.CARDS) { xem.the = p.cards.length; g.pick(0, 0); } if (g.phase === PH.CHO) { xem.cho = 1; g.xongCho(0); } if (g.cong) { p.x = g.cong.x; p.z = g.cong.z; xem.cong = 1; } g.step(); } assert.equal(g.wave, w + 1); return xem; };
const haTrum = (g) => { g.boss.state = ST.MOVE; g.hurtEnemy(g.boss, 1e9, g.players.get(0), 1, 0, 1); g.step(); };
test('30 đợt: 4 trùm phụ, 4 trùm chính, hạ trùm cuối hai lần mới thắng, sang khu thì đổi sân', () => {
  const g = new Game({ seed: 1 }); g.addPlayer(0, 'a'); g.start(); const p = g.players.get(0), gap = []; p.safe = 1e9; let khu = 0, san = g.obstacles;
  for (let i = 0; i < 40 && g.phase !== PH.WIN; i++) {
    if (g.khu !== khu) { khu = g.khu; assert.notDeepEqual(g.obstacles, san); san = g.obstacles; assert.ok(Math.hypot(p.x, p.z) < 2.5); }
    if (g.boss) { gap.push([g.wave, g.boss.type]); haTrum(g); if (g.wave === 30) { assert.equal(g.phase, PH.FIGHT); assert.equal(g.boss.type, E.CHUATE2); haTrum(g); assert.equal(g.phase, PH.WIN); break; } } else { g.left = 0; g.enemies = []; g.step(); }
assert.equal(g.phase, PH.INTER); sangDot(g, p);
  }
  assert.equal(khu, 3); assert.equal(g.phase, PH.WIN); assert.deepEqual(gap.map((x) => x[0]), [5, 8, 12, 15, 19, 23, 27, 30]); assert.equal(new Set(gap.map((x) => x[1])).size, 8);
});

test('mọi chiêu của trùm chạy được ở cả hai giai đoạn và gây được sát thương', async () => {
  const { BO_CHIEU } = await import('../src/sim/trum.js');
  for (const [type, bo] of Object.entries(BO_CHIEU)) for (const gd of [0, 1]) {
    const g = new Game({ seed: 4 + gd }); g.addPlayer(0, 'a'); g.start(); g.wave = 20; g.enemies = []; g.boss = g.spawn(+type, 5, 0); const p = g.players.get(0), da = new Set(); let dau = 0;
    for (let k = 0; k < 30 * 60; k++) { g.acc = -1e9; g.pending = 0; g.xp = -1e9; if (gd) g.boss.hp = g.boss.maxHp * 0.4; else g.boss.hp = g.boss.maxHp; p.weapons = p.weapons.map(() => 0); p.hp = 1e4; p.maxHp = 1e4; g.step(); if (g.boss.state === ST.WIND) da.add(g.boss.skill); dau += g.events.filter((e) => e[0] === EV.HURT_P).length; decodeSnap(encodeSnap(g, g.events)); g.events = []; }
    for (const s of bo[gd]) assert.ok(da.has(s), `trùm ${type} giai đoạn ${gd} không ra chiêu ${s}`); assert.ok(dau > 3, `trùm ${type} không đánh trúng ai`);
  }
});

test('sáu chiêu đặc biệt: bấm khi đầy mới chạy, gây sát thương, nạp lại từ đầu', async () => {
  const { HEROES, CHIEU } = await import('../src/sim/data.js');
  HEROES.forEach((h, i) => {
    const g = new Game({ seed: 6 }); g.addPlayer(0, h.name, i); g.start(); const p = g.players.get(0); let seq = 0; const bam = () => { g.input(0, { seq: ++seq, mx: 0, mz: 0, nut: 1 }); g.step(); };
    g.acc = -1e9; g.left = 1e9; bam(); assert.equal(p.chieu, null, 'chưa đầy thì không chạy'); p.nl = 1; for (let k = 0; k < 5; k++) { const e = g.spawn(E.LINH, p.x + Math.sin(k) * 1.6, p.z + Math.cos(k) * 1.6); e.state = ST.MOVE; e.dur = 1; }
    p.weapons = p.weapons.map(() => 0); const mau = g.enemies.reduce((a, e) => a + e.hp, 0); bam(); assert.ok(p.chieu, CHIEU[i].ten); assert.ok(p.nl < 0.1);
    for (let k = 0; k < 30 * 6; k++) { p.hp = p.maxHp; g.pending = 0; g.xp = -1e9; if (i === 2) p.vx = 3; g.input(0, { seq: ++seq, mx: i === 2 ? Math.sin(k / 9) : 0, mz: i === 2 ? Math.cos(k / 9) : 0 }); g.step(); }
    assert.ok(g.enemies.reduce((a, e) => a + e.hp, 0) < mau, `${CHIEU[i].ten} không gây sát thương`); assert.equal(p.chieu, null); assert.ok(p.nl > 0 && p.nl < 1);
  });
});

test('Kael thủ thế: đòn bị chặn, không mất máu', () => { const g = new Game({ seed: 2 }); g.addPlayer(0, 'k', 0); g.start(); const p = g.players.get(0); p.nl = 1; g.input(0, { seq: 1, mx: 0, mz: 0, nut: 1 }); g.step(); assert.ok(g.hurtPlayer(p, 50, 1, 1)); assert.equal(p.hp, p.maxHp); });

test('sáu nhân vật: vũ khí khởi đầu gây được sát thương, lính xương đi qua gói tin đúng phe', async () => {
  const { HEROES } = await import('../src/sim/data.js');
  HEROES.forEach((h, i) => {
    const g = new Game({ seed: 9 }), p = g.addPlayer(0, h.name, i); g.start(); const me = g.players.get(0); assert.equal(me.weapons[h.weapon], 1); assert.equal(me.maxHp, h.hp); assert.ok(p); let hit = 0, ally = 0;
    for (let k = 0; k < 30 * 20; k++) { me.hp = me.maxHp; if (me.cards) g.pick(0, 0); g.step(); hit += g.events.filter((e) => e[0] === EV.HURT_E).length; const s = decodeSnap(encodeSnap(g, g.events)); ally += s.enemies.filter((e) => e.ally).length; assert.equal(s.players[0].hero, i); assert.equal(s.enemies.filter((e) => !e.ally).length, g.enemies.length); g.events = []; }
    assert.ok(hit > 0, `${h.name} không đánh trúng con nào`); if (h.id === 'morthis') assert.ok(ally > 0);
  });
});

test('máy khách yếu gửi lệnh dồn cục: vị trí đoán trước vẫn khớp máy chủ', () => {
  const g = new Game({ seed: 5, online: true }), me = { ...g.addPlayer(0, 'a') }; let seq = 0;
  for (let t = 0; t < 600; t++) { if (t % 6 === 0) for (let k = 0; k < 6; k++) { const i = { seq: ++seq, mx: Math.sin(t / 50), mz: Math.cos(t / 37) }; g.input(0, i); stepPlayer(me, i, TICK, g.obstacles); } g.step(); }
  const p = g.players.get(0); assert.ok(Math.hypot(me.x - p.x, me.z - p.z) < 1e-6);
});

test('ghép huyền thoại: đủ hai vũ khí bậc V và thuộc tính thì thẻ ghép có thể hiện, hai ô gộp một, thuộc tính giữ nguyên', () => {
  const g = new Game({ seed: 3 }); g.addPlayer(0, 'a'); g.start(); const p = g.players.get(0); p.weapons[0] = p.weapons[5] = 5; g.pending = 1; g.deal(); assert.ok(!p.cards.some((c) => c.ghep), 'thiếu thuộc tính thì chưa ghép được'); g.pick(0, 0);
  p.weapons[0] = p.weapons[5] = 5; p.stats.dmg = 2; let lan = 0; do { lan++; g.pending = 1; g.deal(); if (!p.cards[0].ghep) p.cards = null; } while (!p.cards && lan < 40); assert.ok(p.cards[0].ghep, 'trượt nhiều thì phải ra'); g.pick(0, 0); assert.equal(p.weapons[8], 1); assert.equal(p.weapons[0] + p.weapons[5], 0); assert.equal(p.stats.dmg, 2);
  for (let i = 0; i < 300; i++) { g.pending = 1; g.deal(); if (!p.cards) break; assert.ok(!p.cards.some((c) => c.w === 0 || c.w === 5), 'nguyên liệu đã ghép không ra lại'); g.pick(0, 0); assert.ok(p.weapons.filter((v) => v).length <= 6); assert.ok(Object.values(p.stats).filter((v) => v).length <= 6); }
});

test('tên hiển thị: đúng danh sách người dùng chốt, vũ khí, thuộc tính, thánh vật, món rơi không trùng nhau, công thức ghép giữ nguyên', async () => {
  const { MON, STATS, WEAPONS } = await import('../src/sim/data.js'), { THANH_VAT, THO } = await import('../src/sim/thanhvat.js');
  assert.deepEqual(WEAPONS.map((w) => w.name), ['Kiếm Tro', 'Băng Luân', 'Cầu Hư Không', 'Trượng Dẫn Sét', 'Nỏ Máu', 'Búa Hành Lễ', 'Kinh Gọi Hồn', 'Lưỡi Hái Linh Hồn', 'Đại Kiếm Phán Quyết', 'Bão Từ Băng Giá', 'Đạo Quân Tử Thần', 'Mắt Vực Thẳm', 'Bình Hỏa Ngục', 'Cung Sương Giá', 'Lông Quạ Gọi Sét', 'Gai Máu', 'Thiên Thạch Băng Hỏa', 'Bầy Quạ Huyết Lôi', 'Khiên Thánh', 'Trống Da Quỷ', 'Sương Ôn Dịch', 'Đầu Lâu Cười', "Susano'o Giáng Thế", 'Cốt Long Ôn Dịch']);
  assert.deepEqual(STATS.map((s) => [s.id, s.name]), [['dmg', 'Lưỡi Tế'], ['rate', 'Nhịp Trống Trận'], ['hp', 'Tim Đá'], ['speed', 'Gót Quạ'], ['armor', 'Da Sắt'], ['reach', 'Tay Dài'], ['crit', 'Ấn Sát Thủ'], ['area', 'Nhẫn Khổng Lồ'], ['xp', 'Hũ Linh Hồn'], ['gai', 'Tim Gai Sắt'], ['trum', 'Sừng Diệt Chúa'], ['day', 'Mặt Nạ Điên']]);
  assert.deepEqual(WEAPONS.map((w, i) => w.leg && [i, w.a, w.b, w.can]).filter(Boolean), [[8, 0, 5, 'dmg'], [9, 1, 3, 'rate'], [10, 7, 6, 'hp'], [11, 2, 15, 'crit'], [16, 12, 13, 'area'], [17, 4, 14, 'speed'], [22, 18, 19, 'armor'], [23, 20, 21, 'xp']]);
  assert.deepEqual(THO.slice(0, 8).map((t) => t.name), ['Tim Đá', 'Lưỡi Tế', 'Nhịp Trống Trận', 'Da Sắt', 'Máu Đặc', 'Gót Quạ', 'Mắt Tử Thần', 'Tay Dài'], 'Điện Thờ giữ tên cũ');
  const L = [...WEAPONS, ...STATS, ...THANH_VAT, ...MON.filter(Boolean)].map((x) => x.name || x.ten); assert.equal(new Set(L).size, L.length, 'tên trùng: ' + L.filter((x, i) => L.indexOf(x) !== i));
});

test('huyền thoại khó ra: lần đầu đủ điều kiện chỉ khoảng một phần tư, trượt thì dễ dần, có món rồi thì khó hơn', () => {
  const g = new Game({ seed: 3 }); g.addPlayer(0, 'a'); g.start(); const p = g.players.get(0); const lay = (truot, them) => { let n = 0; for (let k = 0; k < 2000; k++) { p.weapons = p.weapons.map(() => 0); p.weapons[0] = p.weapons[5] = 5; if (them) p.weapons[11] = 1; p.stats = { dmg: 1 }; p.truot = truot; n += g.boThe(p).some((c) => c.ghep); } return n / 2000; };
  const a = lay(0), b = lay(4), c = lay(0, 1); assert.ok(a > 0.2 && a < 0.3, `lần đầu ${a}`); assert.ok(b > 0.5, `trượt bốn lần ${b}`); assert.ok(c < a - 0.02, `đã có một món ${c}`);
});

const mot = (seed, vk, bac) => { const g = new Game({ seed }); g.addPlayer(0, 'a'); g.start(); const p = g.players.get(0); p.weapons = p.weapons.map((_, i) => (i === vk ? bac : 0)); g.obstacles = []; g.nen.clear(); p.x = p.z = 0; p.safe = 0; for (let i = 0; i < 3; i++) g.step(); g.enemies = []; return [g, p]; };
const quai = (g, x, z, hp = 1e6) => { const e = g.spawn(E.YEUTINH, x, z); e.state = ST.MOVE; e.hp = e.maxHp = hp; e.def = { ...e.def, speed: 0, range: 0 }; return e; };

test("Khiên Thánh, Susano'o: đỡ trọn một đòn, hết khiên thì mất máu, khiên tự mọc lại", () => {
  for (const [vk, bac] of [[18, 1], [22, 1]]) {
    const [g, p] = mot(5, vk, bac), so = p.khien, hp = p.hp; assert.ok(so >= 1, `vũ khí ${vk} có sẵn khiên`); const e = quai(g, 1.5, 0); for (let i = 0; i < so; i++) { p.safe = 0; g.hurtPlayer(p, 20, 1, 0); } assert.equal(p.hp, hp, 'khiên đỡ hết'); assert.equal(p.khien, 0); for (let i = 0; i < 40; i++) g.step(); assert.ok(e.hp < e.maxHp, 'khiên vỡ thì trả đòn');
    p.safe = 0; const truoc = p.hp; if (p.khien === 0) { g.hurtPlayer(p, 20, 1, 0); assert.ok(p.hp < truoc, 'hết khiên thì đau'); } for (let i = 0; i < 70 / TICK && !p.khien; i++) { g.enemies = []; g.spawnT = 9; g.left = 30; g.xp = g.pending = 0; p.hp = p.maxHp; p.safe = 1; g.step(); } assert.ok(p.khien >= 1, 'khiên mọc lại');
  }
});

test('mỗi nhân vật một vũ khí khởi đầu, ghép ra một huyền thoại riêng', () => {
  const L = HEROES.map((h) => WEAPONS.findIndex((w) => w.leg && (w.a === h.weapon || w.b === h.weapon))); assert.ok(L.every((i) => i > 0)); assert.equal(new Set(L).size, HEROES.length);
  const dung = WEAPONS.filter((w) => w.leg).flatMap((w) => [w.a, w.b]); assert.equal(new Set(dung).size, WEAPONS.length - WEAPONS.filter((w) => w.leg).length, 'mỗi vũ khí thường nằm trong đúng một công thức');
});

test('Aldric khởi đầu bằng Khiên Thánh, khiên vẫn húc quái khi lớp chắn đã vỡ', () => {
  const g = new Game({ seed: 4 }); g.addPlayer(0, 'a', 4); g.start(); const p = g.players.get(0); assert.equal(p.weapons[18], 1); assert.equal(p.weapons[5], 0); g.obstacles = []; g.nen.clear(); for (let i = 0; i < 3; i++) g.step(); g.enemies = []; p.khien = 0; p.khienMoc = 1; const e = quai(g, 1.2, 0); for (let i = 0; i < 60; i++) { p.safe = 1; g.step(); } assert.ok(e.hp < e.maxHp);
});

test('Trống Da Quỷ không phá đạn, lớp chắn của khiên tự tắt; Sương Ôn Dịch chết thì lây; Đầu Lâu Cười nảy qua nhiều con', () => {
  { const [g, p] = mot(6, 19, 3); const e = quai(g, 1.2, 0); p.cd[19] = 0; g.shots.push({ id: 9001, x: 1, z: 1, vx: 0, vz: 0, r: 0.2, dmg: 0, life: 5, type: 0 }); p.safe = 5; for (let i = 0; i < 6; i++) g.step(); assert.ok(e.hp < e.maxHp); assert.equal(g.shots.filter((q) => q.id === 9001).length, 1, 'trống không phá đạn nữa'); }
  { const [g, p] = mot(6, 18, 1); assert.equal(p.khien, 1); let tat = 0; for (let i = 0; i < 12 / TICK && !tat; i++) { g.enemies = []; g.spawnT = 9; g.left = 30; g.xp = g.pending = 0; p.safe = 1; g.step(); if (!p.khien) tat = i * TICK; } assert.ok(tat > 3 && tat < 8, `lớp chắn tự tắt sau ${tat} giây`); }
  { const [g, p] = mot(7, 20, 1); const a = quai(g, 2, 0), b = quai(g, 3.5, 0); p.cd[20] = 0; for (let i = 0; i < 10 && !(a.benhDen > g.time || b.benhDen > g.time); i++) g.step(); const n = a.benhDen > g.time ? a : b, k = n === a ? b : a; assert.ok(n.benhDen > g.time, 'có con nhiễm'); assert.ok(!(k.benhDen > g.time), 'con kia chưa nhiễm'); p.weapons[20] = 0; g.hurtEnemy(n, 1e9, p, 0, 1, 0); assert.ok(k.benhDen > g.time, 'chết thì lây'); }
  { const [g, p] = mot(8, 21, 5); const L = [quai(g, 2, 0), quai(g, 4, 0.5), quai(g, 5.8, -0.5), quai(g, 7.4, 0.4)]; p.cd[21] = 0; for (let i = 0; i < 2 / TICK; i++) g.step(); assert.ok(L.filter((e) => e.hp < e.maxHp).length >= 3, 'trúng ít nhất ba con'); }
});

test('Lời Nguyền: cộng dồn theo bậc, thưởng thêm Xu Cổ, sang map chỉ hồi một phần máu', () => {
  const tao = (loi) => { const g = new Game({ seed: 6, loi }); g.addPlayer(0, 'a'); g.start(); return [g, g.players.get(0)]; };
  const [a, p] = tao(0), [b, q] = tao(5); assert.equal(tao(99)[0].loi, 5); const hp = (g, t) => { g.wave = 6; return g.spawn(t, 5, 5).maxHp; }; assert.ok(Math.abs(hp(b, E.LINH) / hp(a, E.LINH) - 1.2) < 0.02); assert.ok(Math.abs(hp(b, E.CHUONG) / hp(a, E.CHUONG) - 1.68) < 0.02);
  p.xu = q.xu = 0; a.congXu(100); b.congXu(100); assert.equal(p.xu, 100); assert.equal(q.xu, 250);
  for (const x of [p, q]) { x.safe = 0; x.hp = x.maxHp = 1000; } a.hurtPlayer(p, 40, 1, 1); b.hurtPlayer(q, 40, 1, 1); assert.ok(Math.abs((1000 - q.hp) / (1000 - p.hp) - 1.25) < 0.1);
  for (const [g, x, con] of [[a, p, 0.2], [b, q, 0]]) { x.maxHp = 50; g.wave = 8; x.hp = 10; x.maxHp = 50; g.nextWave(); assert.equal(g.khu, 1); assert.equal(x.hp, 10 + Math.round(x.maxHp * con)); }
});

test('mọi vũ khí, kể cả huyền thoại, đều gây sát thương và đi qua gói tin', async () => {
  const { STATS, WEAPONS } = await import('../src/sim/data.js');
  WEAPONS.forEach((w, i) => { const g = new Game({ seed: 11 }); g.addPlayer(0, 'a'); g.start(); const p = g.players.get(0); p.weapons = WEAPONS.map((_, k) => (k === i ? 5 : 0)); p.stats = { crit: 1, area: 2, gai: 3 }; let hit = 0; for (let k = 0; k < 30 * 15; k++) { p.hp = p.maxHp; g.pending = 0; g.step(); hit += g.events.filter((e) => e[0] === EV.HURT_E).length; g.events = []; } assert.ok(hit > 0, w.name + ' không trúng con nào'); const s = decodeSnap(encodeSnap(g, [])); assert.deepEqual(s.players[0].weapons, p.weapons); assert.deepEqual(s.players[0].stats, STATS.map((x) => p.stats[x.id] || 0)); });
});

test('rương trùm phải mở mới đi tiếp, trùm chính thì có cổng sang khu mới', () => {
  const g = new Game({ seed: 8 }); g.addPlayer(0, 'a'); g.start(); const p = g.players.get(0); p.safe = 1e9; g.wave = 7; g.nextWave(); haTrum(g); p.x = -15; p.z = -15; g.ruong[0].x = 12; g.ruong[0].z = 12; for (let k = 0; k < 600; k++) { g.pending = 0; g.xp = -1e9; g.step(); } assert.equal(g.wave, 8); assert.equal(g.phase, PH.INTER);
  const xem = sangDot(g, p); assert.deepEqual(xem, { ruong: 1, the: 3, cong: 1 }); assert.equal(g.khu, 1); assert.equal(p.rel.reduce((a, b) => a + b, 0), 1); assert.equal(g.ruong.length, 0);
});

test('Chợ: mua trừ hồn, không đủ thì không mua được, đổi hàng tốn hồn, đóng Chợ mới sang đợt', () => {
  const g = new Game({ seed: 5 }); g.addPlayer(0, 'a'); g.start(); const p = g.players.get(0); p.safe = 1e9; g.nextWave(); g.left = 0; g.enemies = []; g.step(); for (let k = 0; k < 200 && g.phase !== PH.CHO; k++) { g.pending = 0; g.xp = -1e9; g.step(); } assert.equal(g.phase, PH.CHO);
  p.hon = 0; assert.equal(g.mua(0, 0), false); p.hon = 1000; const gia = p.cho.hang[0].gia; assert.ok(g.mua(0, 0)); assert.equal(p.hon, 1000 - gia); assert.equal(g.mua(0, 0), false, 'mua rồi thì thôi'); assert.equal(p.rel.reduce((a, b) => a + b, 0), 1); assert.ok(g.doiCho(0)); assert.ok(p.hon < 1000 - gia); assert.ok(!p.cho.hang[0].mua); g.step(); assert.equal(g.phase, PH.CHO); g.xongCho(0); for (let k = 0; k < 60; k++) g.step(); assert.equal(g.wave, 3);
});

test('thánh vật và Điện Thờ đổi đúng chỉ số, đi qua gói tin', async () => {
  const { THANH_VAT, THO, sachTho, dongDo } = await import('../src/sim/thanhvat.js'); assert.equal(THANH_VAT.length, 22); assert.equal(THO.length, 15); assert.deepEqual(sachTho([99, -3, 'x']).slice(0, 3), [10, 0, 0]); THANH_VAT.forEach((_, i) => { for (const [t] of dongDo(i)) assert.ok(!/NaN|undefined/.test(t), t); });
  const g = new Game({ seed: 5 }), L = THO.map(() => 0); L[0] = 10; L[12] = 2; L[13] = 1; L[14] = 1; g.addPlayer(0, 'a', 0, L); g.start(); const p = g.players.get(0); assert.equal(p.maxHp, Math.round(p.H.hp * 1.2)); assert.equal(p.weapons[0], 2); assert.equal(p.doi, 2);
  g.nhanDo(p, 10); assert.equal(p.maxHp, Math.round((p.H.hp + 25) * 1.2)); const l0 = g.power(p); g.nhanDo(p, 1); assert.ok(g.power(p) > l0); g.nhanDo(p, 20); p.hp = 5; p.safe = 0; g.hurtPlayer(p, 99, 0, 0); assert.ok(!p.down && p.hp >= p.maxHp * 0.45, 'Lông Phượng cứu một lần'); p.safe = 0; p.hp = 5; g.hurtPlayer(p, 99, 0, 0); assert.ok(!p.down, 'Chết Hụt cứu một lần'); p.safe = 0; p.hp = 5; g.hurtPlayer(p, 99, 0, 0); assert.ok(p.down);
  p.hon = 321; const s = decodeSnap(encodeSnap(g, [])).players[0]; assert.deepEqual(s.rel, p.rel); assert.equal(s.hon, 321); assert.equal(s.doi, 2); g.pending = 1; g.deal(); assert.ok(g.doiThe(0)); assert.equal(p.doi, 1);
});

test('chọn xong thánh vật thì cổng trồi lên ngay, không chờ hết giờ chọn thẻ', () => {
  const g = new Game({ seed: 8 }); g.addPlayer(0, 'a'); g.start(); const p = g.players.get(0); g.wave = 7; g.nextWave(); g.boss.alive = false; const di = (n, xong) => { for (let k = 0; k < n && !xong(); k++) { p.safe = 1e9; g.pending = 0; g.xp = -1e9; g.step(); } }; di(9, () => g.ruong.length); const r = g.ruong[0]; p.x = r.x; p.z = r.z; di(120, () => g.phase === PH.CARDS); assert.equal(g.phase, PH.CARDS); g.pick(0, 0); di(60, () => g.cong); assert.ok(g.cong, 'cổng phải hiện trong 2 giây');
});

test('bảy loại quái mới: mỗi con ra đúng chiêu của nó', () => {
  const san = (type, dx = 0, dz = 3) => { const g = new Game({ seed: 11 }); g.addPlayer(0, 'a', 1); g.start(); g.obstacles = []; g.nen.clear(); g.left = 1e9; const p = g.players.get(0); p.weapons = p.weapons.map(() => 0); p.x = p.z = 0; const e = g.spawn(type, dx, dz); e.state = ST.MOVE; e.cd = 0; e.face = Math.PI; return { g, p, e, di: (s, xong = () => false) => { for (let k = 0; k < s * 30 && !xong(); k++) { g.acc = -1e9; g.step(); } } }; };
  { const { g, p, e, di } = san(E.CHUOT); const b = g.spawn(E.CHUOT, 1, 4), xa = g.spawn(E.CHUOT, 14, 0); b.state = xa.state = ST.MOVE; g.hurtEnemy(e, 1e6, p, 0, 1, 0); assert.ok(b.dien > g.time && b.skill === 1, 'con cạnh nổi điên'); assert.ok(!xa.dien); b.x = 16; b.cd = 9; di(3.2); assert.equal(b.skill, 0); }
  { const { g, p, di } = san(E.NHEN, 0, 5); di(4, () => g.hos.some((h) => h.luoi)); assert.ok(g.hos.some((h) => h.luoi), 'nhả lưới'); const h = g.hos[0]; h.cho = 0; p.x = h.x; p.z = h.z; const v = p.speed, hp = p.hp; di(0.2); assert.ok(Math.abs(p.speed - v * 0.6) < 0.01, 'dính lưới đi chậm'); assert.equal(p.hp, hp, 'lưới không gây sát thương'); g.hos = []; di(0.4); assert.ok(Math.abs(p.speed - v) < 0.01); }
  { const { p, e, di } = san(E.BANTAY, 0, 5); di(3, () => p.giu > 0); assert.ok(p.giu > 0 && Math.hypot(e.x, e.z) < 1.5, 'trồi lên dưới chân và giữ lại'); di(0.1); assert.equal(p.speed, 0); di(0.8); assert.ok(p.speed > 3); }
  { const { g, p, e, di } = san(E.BO, 0, 4); di(6, () => !e.alive); assert.ok(!e.alive && p.hp < p.maxHp && g.hos.length === 1, 'nổ, gây sát thương, để lại lửa'); }
  { const { g, p, e } = san(E.SONGSINH); g.hurtEnemy(e, 1e6, p, 0, 1, 0); assert.equal(g.enemies.filter((q) => q.alive && q.type === E.DENLONG).length, 2); }
  { const { g, p, e } = san(E.GUONG, 0, 4); e.state = ST.REST; e.dur = 99; const hp = e.hp; g.ten(p, 0, 10, 1, 0, 4); for (let k = 0; k < 12; k++) g.stepWeapons(1 / 30); assert.equal(e.hp, hp, 'bắn trước mặt bị dội'); assert.equal(g.shots.length, 1); e.face = 0; g.ten(p, 0, 10, 1, 0, 4); for (let k = 0; k < 12; k++) g.stepWeapons(1 / 30); assert.ok(e.hp < hp, 'bắn sau lưng thì trúng'); }
});

test('mọi thuộc tính đánh và thánh vật thêm đạn đều có tác dụng với cả 24 vũ khí', async () => {
  const { Game } = await import('../src/sim/game.js'), { ST, WEAPONS } = await import('../src/sim/data.js'), T = [0, 1, 5, 3, 2];
  const do_ = (w, st, m = {}, N = 8, K = 360) => { let S = 0; for (let r = 0; r < N; r++) {
    const g = new Game({ seed: r * 7 + 3 }); g.addPlayer(0, 'a', 0); g.start(); g.wave = 10; g.obstacles = []; g.nen.clear(); g.enemies = []; const p = g.players.get(0); p.x = p.z = 0; p.weapons = p.weapons.map((_, i) => (i === w ? 3 : 0)); p.H = { ...p.H, power: 1, rate: 0, area: 0 }; p.stats = { ...st }; for (const k in m) p.m[k] += m[k];
    for (let k = 0; k < K; k++) { while (g.enemies.length < 22) { const a = g.R() * 6.28, d = 3 + g.R() * 5, e = g.spawn(T[(g.R() * 5) | 0], p.x + Math.sin(a) * d, p.z + Math.cos(a) * d); e.state = ST.MOVE; e.hp = e.maxHp = 1e6; e.tuoi = 0; } g.acc = -1e9; g.xp = -1e9; g.pending = 0; g.left = 1e9; p.safe = 0; p.hp = p.maxHp = 1e6; p.nl = 0; g.input(0, { seq: k, mx: Math.sin(k * 0.03) * 0.9, mz: Math.cos(k * 0.03) * 0.9 }); const L = g.enemies.map((e) => [e, e.hp]); g.step(); for (const [e, h] of L) { S += Math.max(0, h - e.hp); if (++e.tuoi > 150) e.alive = false; } g.enemies = g.enemies.filter((e) => e.alive); } } return S; };
  const hut = []; WEAPONS.forEach((W, w) => { const n = do_(w, {}); for (const [ten, st, m] of [['sát thương', { dmg: 5 }], ['tốc đánh', { rate: 5 }], ['chí mạng', { crit: 5 }], ['tầm đánh', { area: 5 }], ['thêm đạn', {}, { proj: 1 }]]) { let v = do_(w, st, m) / n; if (v < 1.05) v = do_(w, st, m, 40, 600) / do_(w, {}, {}, 40, 600); /* mẫu ngắn còn may rủi: ô nào thấp thì đo lại kỹ hơn */ if (v < 1.03) hut.push(`${W.name} – ${ten}: ${v.toFixed(2)}`); } }); assert.deepEqual(hut, []);
});

test('thánh vật kén vũ khí chỉ hiện khi đang cầm món hợp', async () => {
  const { THANH_VAT, bocDo } = await import('../src/sim/thanhvat.js'), vk = (L) => Array.from({ length: 24 }, (_, i) => (L.includes(i) ? 1 : 0)), ra = (L) => { const S = new Set(); for (let i = 0; i < 4000; i++) S.add(bocDo(Math.random, 15, 0, [], 0, [], vk(L))); return S; };
  const sam = THANH_VAT.findIndex((d) => d.name === 'Ngọc Sấm'), dongHo = THANH_VAT.findIndex((d) => d.name === 'Đồng Hồ Ngược'), a = ra([0]), b = ra([3, 12]); assert.ok(!a.has(sam) && !a.has(dongHo)); assert.ok(b.has(sam) && b.has(dongHo));
});

test('huyền thoại bậc I mạnh hơn hai vũ khí bậc V sinh ra nó cộng lại', async () => {
  const { Game } = await import('../src/sim/game.js'), { ENEMIES, ST, WEAPONS } = await import('../src/sim/data.js'), T = [0, 1, 5, 3, 2], TRUM = ENEMIES.findIndex((e) => e.boss);
  const do_ = (L, n) => { let S = 0; for (let r = 0; r < 10; r++) {
    const g = new Game({ seed: r * 7 + 3 }); g.addPlayer(0, 'a', 0); g.start(); g.wave = 20; g.obstacles = []; g.nen.clear(); g.enemies = []; const p = g.players.get(0); p.x = p.z = 0; p.weapons = p.weapons.map((_, i) => L[i] || 0); p.H = { ...p.H, power: 1, rate: 0, area: 0, crit: 0 }; g.tinhDo(p);
    for (let k = 0; k < 600; k++) { while (g.enemies.filter((e) => e.alive).length < n) { const a = g.R() * 6.28, d = n < 2 ? 4 : 4 + g.R() * 5, e = g.spawn(n < 2 ? TRUM : T[(g.R() * 5) | 0], p.x + Math.sin(a) * d, p.z + Math.cos(a) * d); e.state = ST.MOVE; if (n < 2) { e.hp = e.maxHp = 1e7; e.def = { ...e.def, speed: 0.9 }; } } g.acc = -1e9; g.xp = -1e9; g.pending = 0; g.left = 1e9; p.safe = 0; p.hp = p.maxHp = 1e6; p.nl = p.khien = 0; g.input(0, { seq: k, mx: Math.sin(k * 0.03) * 0.9, mz: Math.cos(k * 0.03) * 0.9 }); if (n < 2) for (const e of g.enemies) if (e.state !== ST.MOVE && e.state !== ST.RISE) e.state = ST.MOVE; const B = g.enemies.map((e) => [e, Math.max(0, e.hp)]); g.step(); for (const [e, h] of B) S += Math.max(0, h - Math.max(0, e.hp)); } } return S; };
  const kem = []; WEAPONS.forEach((W, i) => { if (W.leg) for (const [ten, n] of [['đám đông', 36], ['ít quái', 8], ['một trùm', 1]]) { const v = do_({ [i]: 1 }, n) / do_({ [W.a]: 5, [W.b]: 5 }, n); if (v < 1.02) kem.push(`${W.name} – ${ten}: ${v.toFixed(2)}`); } }); assert.deepEqual(kem, []);
});
