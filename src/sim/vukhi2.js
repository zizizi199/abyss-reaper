// Sáu vũ khí thêm ngày 30/12. Cặp phòng thủ: Khiên Thánh (18), Trống Da Quỷ (19), ghép thành Susano'o Giáng Thế (22). Cặp dịch bệnh: Sương Ôn Dịch (20), Đầu Lâu Cười (21), ghép thành Cốt Long Ôn Dịch (23).
import { EV, ST, suc } from './data.js';
import { ARENA } from './physics.js';

const TAU = Math.PI * 2, xa = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), song = (e) => e.alive && e.state !== ST.RISE, yeu = (v) => (v === 1 ? 0.8 : 1);
const goc = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const moiId = (g) => (g.nextId = (g.nextId % 65000) + 1);
/** Thời gian đứng của lớp chắn Khiên Thánh: 3 giây ở bậc I, tăng đều tới 6,5 giây ở bậc V. */
export const khienDai = (kh) => 2.125 + Math.max(1, kh) * 0.875;

export function xoaVk2(g) { g.laus = []; g.rongs = []; }

/** Sóng thánh bậc V của Khiên Thánh: nổ khi lớp chắn tắt hoặc vỡ. */
function songThanh(g, p, kh, A) {
  const r = 3.5 * A; phaDan(g, p, r); g.ev(EV.V5, 18, p.x, p.z, r, p.slot);
  g.vong(p, p.x, p.z, r, (26 + kh * 15) * yeu(kh) * suc(18, kh, p) * 1.35, { day: 9, choang: 0.3, nguon: 18 });
}

/** Nhát chữ thập bậc V của Susano'o: hai đường cắt vuông góc quanh đích. */
function chuThap(g, p, x, z, a0, L, W, dmg) {
  g.ev(EV.V5, 22, x, z, L, a0); g.dapNen(x, z, L);
  const s1 = Math.sin(a0), c1 = Math.cos(a0), s2 = Math.sin(a0 + Math.PI / 2), c2 = Math.cos(a0 + Math.PI / 2);
  for (const e of [...g.enemies]) {
    if (!song(e)) continue; const dx = e.x - x, dz = e.z - z;
    const hit1 = Math.abs(dx * s1 + dz * c1) < L + e.r && Math.abs(dx * c1 - dz * s1) < W + e.r;
    const hit2 = Math.abs(dx * s2 + dz * c2) < L + e.r && Math.abs(dx * c2 - dz * s2) < W + e.r;
    if (!hit1 && !hit2) continue;
    const cr = g.R() < g.crit(p) ? g.cx(p) : 1;
    g.hurtEnemy(e, dmg * g.power(p) * (0.9 + g.R() * 0.2) * cr, p, dx, dz, 8, cr > 1, 22);
    g.choang(e, 0.4);
  }
}

/** Mỗi nhịp, từng người: tới lượt vũ khí nào thì ra đòn. */
export function danhVk2(g, p, A, dan_) {
  const [kh, tr, su, la, qu, ro] = p.weapons.slice(18), cd = p.cd, gan = (r) => g.enemies.some((e) => song(e) && xa(e, p) - e.r < r), huong = (t) => Math.atan2(t.x - p.x, t.z - p.z), vung = (t) => g.ev(EV.CAST, p.slot, p.x, p.z, huong(t), 4);
  if (kh || qu) stepKhien(g, p, kh, qu, A, dan_); else p.khien = 0;
  if (tr && cd[19] <= 0) {
    const R = (2.9 + tr * 0.16) * A;
    if (gan(R * 0.8)) {
      cd[19] = 2.9 - tr * 0.12; p.nhipTrong = ((p.nhipTrong || 0) + 1) % 3; const to = p.nhipTrong === 0, r = to ? R * 1.3 : R, gocD = (13 + tr * 6) * yeu(tr) * suc(19, tr, p);
      g.ev(EV.TRONG, p.slot, p.x, p.z, r, to ? 1 : 0); g.vong(p, p.x, p.z, r, gocD * (to ? 1.5 : 1), { day: to ? 12 : 5, choang: to ? 0.4 : 0, nguon: 19 });
      if (to && tr >= 5) for (const [k, t0, mr, md] of [[1, 0.22, 1.15, 0.65], [2, 0.44, 1.35, 0.55]]) g.sau(t0, () => { if (!p.down && g.players.has(p.slot)) { const r2 = r * mr; g.ev(EV.V5, 19, p.x, p.z, r2, k); g.vong(p, p.x, p.z, r2, gocD * md, { day: 7 + k * 2, nguon: 19 }); } });
      g.vongLai(p, dan_, 0.3, () => { const r2 = R * 1.3; g.ev(EV.TRONG, p.slot, p.x, p.z, r2, 0); g.vong(p, p.x, p.z, r2, gocD * 0.5, { day: 3, nguon: 19 }); });
    }
  }
  if (su && cd[20] <= 0) { const L = g.gan(p, 7.5 * A, 12).filter((e) => !(e.benhDen > g.time + 0.5)).slice(0, 1 + (su >> 1) + dan_), du = Math.min(dan_, 1 + (su >> 1) + dan_ - L.length); if (L.length) { cd[20] = 2.9 - su * 0.13; vung(L[0]); const rong = (A - 1) * 4, N = new Set(L); if (rong > 0.05) for (const e of L) for (const q of g.enemies) if (song(q) && !(q.benhDen > g.time + 0.5) && xa(q, e) - q.r < rong) N.add(q); for (const e of N) nhiem(g, e, p, (7 + su * 2.6) * yeu(su) * suc(20, su, p) * (1 + du * 0.5), 2 + (su > 3), p, 20, su >= 5); } }
  if (la && cd[21] <= 0) { const t = g.gan(p, 7.5 * A, 1)[0]; if (t) { cd[21] = 2.5 - la * 0.11; vung(t); for (let i = 0; i < 1 + dan_; i++) nay(g, { id: moiId(g), p, x: p.x, z: p.z, con: 3 + (la + 1 >> 1), n: 0, dmg: (8 + la * 2.2) * yeu(la) * suc(21, la, p), A, tu: new Set(), v5: la >= 5, nho: false }, i ? g.gan(p, 7.5 * A, 1 + i)[i] || t : t); } }
  if (qu && cd[22] <= 0) {
    const t = g.dong(p, 5.2 * A);
    if (t) {
      cd[22] = 2.3 - qu * 0.09; vung(t); p.tayQuy = !p.tayQuy; p.demQuy = ((p.demQuy || 0) + 1) % 3;
      const tx = t.x + t.vx * 0.3, tz = t.z + t.vz * 0.3, o = { day: 5, choang: 0.3, nguon: 22 }, gocQ = (86 + qu * 21) * suc(22, qu, p), a0 = huong(t);
      dam(g, p, tx, tz, 1.8 * A, gocQ, p.tayQuy ? 1 : 0, o);
      if (qu >= 5 && p.demQuy === 0) g.sau(0.55, () => { if (!p.down && g.players.has(p.slot)) chuThap(g, p, tx, tz, a0, 2.8 * A, 0.95 * A, gocQ * 1.15); });
      g.vongLai(p, dan_, 0.42, (i) => { const q = g.themCho(p, 5.2 * A, t.alive ? [t] : [], i).at(-1); if (q) dam(g, p, q.x, q.z, 1.8 * A, gocQ * 0.5, p.tayQuy ? 0 : 1, { day: 3, nguon: 22 }); });
    }
  }
  if (ro && cd[23] <= 0) { const t = g.dong(p, 9); if (t) { cd[23] = 6.4 - ro * 0.22; const a = huong(t) + Math.PI + (g.R() - 0.5) * 1.6; vung(t); for (let i = 0; i <= Math.min(2, dan_); i++) { const x = p.x + Math.sin(a + i * 2.1) * 4, z = p.z + Math.cos(a + i * 2.1) * 4; g.rongs.push({ id: moiId(g), p, x, z, a: Math.atan2(t.x - x, t.z - z), life: 3.5 + ro * 0.14, dmg: (84 + ro * 7) * suc(23, ro, p) * (i ? 0.6 : 1), bao: 0, doi: i * 0.35, dich: t, than: [], hit: new Map(), A: A * (i ? 0.72 : 1), v5: ro >= 5 }); } } }
}

const phaDan = (g, p, r) => { for (const s of g.shots) if (Math.hypot(s.x - p.x, s.z - p.z) < r) s.life = 0; };
/** Chiến thần vung đao sau một nhịp. tay: 0, 1 đòn thường, 2 đòn trả quanh người. */
function dam(g, p, x, z, r, dmg, tay, o) { const cho = tay === 2 ? 0.3 : 0.38; g.ev(EV.DAM, p.slot, x, z, r, cho, tay); g.sau(cho, () => { g.dapNen(x, z, r); g.vong(p, x, z, r, dmg, { nguon: 22, ...o }); }); }

/** Số khiên tối đa theo bậc. */
export const khienToiDa = (kh, qu) => (qu ? 1 + (qu > 4) : kh ? 1 : 0);
/** Lớp chắn dựng lên vài giây rồi nghỉ (Susano'o thì giữ tới khi bị đánh); khiên hồn quay quanh người còn húc nhẹ vào quái đứng sát. */
function stepKhien(g, p, kh, qu, A, dan_) {
  const max = khienToiDa(kh, qu); if (qu && !p.khienQuy) { p.khien = max; p.khienMax = max; p.khienBao = 0; p.khienMoc = 1; } p.khienQuy = qu;
  if (p.khienMax !== max) { p.khien = Math.max(1, Math.min(max, (p.khien || 0) + (p.khienMax ? 0 : 1))); p.khienMax = max; p.khienMoc = 1; p.khienBao = 0; p.khienCon = khienDai(kh); }
  const v = g.nhip * g.haste(p);
  if (p.khien < max) { p.khienMoc -= v / (qu ? 34 - qu * 1.4 : 16 - kh); if (p.khienMoc <= 0) { p.khien++; p.khienMoc = 1; p.khienBao = 0; p.khienCon = khienDai(kh); } }
  if (kh && !qu && p.khien && (p.khienCon = (p.khienCon ?? khienDai(kh)) - g.nhip) <= 0) { p.khien = 0; p.khienMoc = 1; p.khienBao = 0; if (kh >= 5) songThanh(g, p, kh, A); } // lớp chắn chỉ đứng vài giây, không bị đánh cũng tự tắt
  p.khienBao -= g.nhip; if (p.khienBao <= 0) { p.khienBao = 2; g.ev(EV.KHIEN, p.slot, p.x, p.z, p.khien, qu ? 1 : 0, 0); }
  if (kh) { p.khienHuc = (p.khienHuc || 0) - v; if (p.khienHuc <= 0) { p.khienHuc = 0.8; p.khienDem = ((p.khienDem || 0) + 1) % 3; const to = p.khienDem === 0; g.vong(p, p.x, p.z, (to ? 2.4 : 1.5) * A, (16 + kh * 11) * yeu(kh) * suc(18, kh, p) * (to ? 1.2 : 1), { day: to ? 5 : 1.5, nguon: 18 }); g.vongLai(p, dan_, 0.3, () => { g.ev(EV.KHIEN, p.slot, p.x, p.z, p.khien, qu ? 1 : 0, -1); g.vong(p, p.x, p.z, 1.8 * A, (16 + kh * 11) * yeu(kh) * suc(18, kh, p) * 0.5, { day: 1.5, nguon: 18 }); }); if (to) g.ev(EV.KHIEN, p.slot, p.x, p.z, p.khien, qu ? 1 : 0, -1); } } // khiên luôn húc quái, kể cả lúc lớp chắn chưa mọc lại; nhịp thứ ba quét rộng
}
/** Gọi khi người chơi sắp ăn đòn. Trả về true nếu khiên đã đỡ thay. */
export function doDon(g, p) {
  if (!p.khien) return false; const kh = p.weapons[18], qu = p.weapons[22]; if (!kh && !qu) return false; p.khien--; p.safe = 0.15; p.khienBao = 2; g.ev(EV.KHIEN, p.slot, p.x, p.z, p.khien, qu ? 1 : 0, 1); const A = g.tam(p);
  if (qu) { phaDan(g, p, 4); dam(g, p, p.x, p.z, 3.5 * A, (70 + qu * 22) * suc(22, qu, p), 2, { day: 10, choang: 0.3, nguon: 22 }); }
  else if (kh >= 5) songThanh(g, p, kh, A);
  else { phaDan(g, p, 2.6); g.vong(p, p.x, p.z, 2.5 * A, (26 + kh * 15) * yeu(kh) * suc(18, kh, p), { day: 9, choang: 0.25, nguon: 18 }); }
  return true;
}

function nhiem(g, e, p, dmg, lan, tu, nguon = 20, v5 = false) { if (!song(e)) return; const s = 4.5; g.ev(EV.BENH, e.id, tu.x, tu.z, e.x, e.z, s); e.benhDen = g.time + s; e.benhDmg = Math.max(dmg, e.benhDen > g.time ? e.benhDmg || 0 : 0); e.benhP = p; e.benhLan = lan; e.benhN = 0.3; e.benhNguon = nguon; if (v5) e.benhV5 = true; }
/** Gọi khi một con đang nhiễm bệnh chết: lây sang hai con gần nhất chưa nhiễm. */
export function lanBenh(g, e) { if (e.benhLan <= 0) return; const L = g.enemies.filter((q) => q !== e && song(q) && !(q.benhDen > g.time) && xa(q, e) < 3.4 * g.tam(e.benhP)).sort((a, b) => xa(a, e) - xa(b, e)).slice(0, 2); for (const q of L) nhiem(g, q, e.benhP, e.benhDmg, e.benhLan - 1, e, e.benhNguon ?? 20, !!e.benhV5); }
/** Sương Ôn Dịch bậc V: quái chết vì nhiễm bệnh thì nổ độc một lần, không nổ dây chuyền. */
export function noDoc(g, e) {
  if (!e.benhV5 || g.dangDoc || !e.benhP) return;
  const r = 2.4 * g.tam(e.benhP); g.dangDoc = true; g.ev(EV.V5, 20, e.x, e.z, r);
  g.vong(e.benhP, e.x, e.z, r, e.benhDmg * 3.8, { day: 4, nguon: 20 });
  g.dangDoc = false;
}

/** Đầu lâu nhảy tới con tiếp theo (hoặc một điểm cố định cho đầu lâu con bậc V). */
function nay(g, s, t, tx, tz) {
  const gx = t ? t.x : tx, gz = t ? t.z : tz, d = Math.hypot(gx - s.x, gz - s.z);
  s.x0 = s.x; s.z0 = s.z; s.t = 0; s.dai = Math.max(0.22, Math.min(0.42, d / 11)); s.dich = t || null;
  const x = t ? t.x + t.vx * s.dai : tx, z = t ? t.z + t.vz * s.dai : tz; s.x1 = x; s.z1 = z;
  g.ev(EV.DAULAU, s.id, s.x, s.z, x, z, s.dai + (s.nho ? 100 : s.n * 10)); g.laus.push(s);
}

/** Mỗi nhịp, cả sân: những thứ đang diễn ra. */
export function stepVk2(g, dt) {
  for (const e of [...g.enemies]) if (e.alive && e.benhDen > g.time) { e.benhN -= dt; if (e.benhN <= 0) { e.benhN = 0.5; const cr = g.R() < g.crit(e.benhP) ? g.cx(e.benhP) : 1; g.hurtEnemy(e, e.benhDmg * g.power(e.benhP) * cr, e.benhP, 0, 1, 0, cr > 1, e.benhNguon ?? 20); } }
  const L = g.laus; g.laus = []; for (const s of L) {
    s.t += dt; if (s.t < s.dai) { g.laus.push(s); continue; } s.x = s.x1; s.z = s.z1; s.n++; if (s.dich) s.tu.add(s.dich.id);
    const r = (s.nho ? 0.85 : 0.95 + s.n * 0.14) * s.A;
    g.vong(s.p, s.x, s.z, r, s.dmg * (1 + (s.n - 1) * 0.14), { day: s.nho ? 3.5 : 5, nguon: 21 });
    let t = null;
    if (s.n < s.con) { let bd = 5; for (const e of g.enemies) { const d = xa(e, s) + (s.tu.has(e.id) ? 4 : 0); if (song(e) && d < bd && d > 0.4) { bd = d; t = e; } } }
    if (t) { nay(g, s, t); continue; }
    if (s.v5 && !s.nho) { // cú nảy cuối bậc V: tách thành ba đầu lâu nhỏ
      g.ev(EV.V5, 21, s.x, s.z, 1.5 * s.A);
      const muc = g.enemies.filter((e) => song(e) && e !== s.dich && xa(e, s) < 5.5 * s.A).sort((a, b) => xa(a, s) - xa(b, s)).slice(0, 3);
      const goc0 = g.R() * TAU;
      for (let i = 0; i < 3; i++) {
        const q = muc[i], a = goc0 + i * TAU / 3, d = 2.4 * s.A;
        nay(g, { id: moiId(g), p: s.p, x: s.x, z: s.z, con: 1, n: 0, dmg: s.dmg * 0.55, A: s.A * 0.82, tu: new Set(), v5: false, nho: true }, q, Math.max(-ARENA + 1, Math.min(ARENA - 1, s.x + Math.sin(a) * d)), Math.max(-ARENA + 1, Math.min(ARENA - 1, s.z + Math.cos(a) * d)));
      }
    }
  }
  for (const r of g.rongs) { // rồng xương: lượn từ đám này sang đám khác
    r.life -= dt; r.doi -= dt; r.bao -= dt; if (r.doi <= 0 || !r.dich?.alive || xa(r, r.dich) < 0.8) { r.doi = 0.7; const cu = r.dich; let t = null, bn = -1; for (const e of g.gan(r.p, 10, 20)) { let n = 0; for (const q of g.enemies) if (xa(q, e) < 1.8) n++; if (e === cu) n -= 50; n -= Math.abs(goc(r.a, Math.atan2(e.x - r.x, e.z - r.z))) * 1.2 + xa(e, r) * 0.15; if (n > bn || !t) { bn = n; t = e; } } r.dich = t; }
    const D = r.dich || r.p, m = r.life < 0.7 ? 0 : goc(r.a, Math.atan2(D.x - r.x, D.z - r.z)); r.a += Math.max(-4.6 * dt, Math.min(4.6 * dt, m)); r.x += Math.sin(r.a) * 9.5 * dt; r.z += Math.cos(r.a) * 9.5 * dt; const k = ARENA - 0.5; if (Math.abs(r.x) > k || Math.abs(r.z) > k) { r.x = Math.max(-k, Math.min(k, r.x)); r.z = Math.max(-k, Math.min(k, r.z)); r.a += goc(r.a, Math.atan2(-r.x, -r.z)) * 0.25; }
    r.than.unshift([r.x, r.z]); if (r.than.length > 22) r.than.pop();
    for (const e of [...g.enemies]) if (song(e) && !(r.hit.get(e.id) > g.time)) { let i = -1; for (let q = 0; q < r.than.length; q += 3) if (Math.hypot(e.x - r.than[q][0], e.z - r.than[q][1]) - e.r < (q ? 0.8 : 1.15) * r.A) { i = q; break; } if (i < 0) continue; r.hit.set(e.id, g.time + 0.42); const cr = g.R() < g.crit(r.p) ? g.cx(r.p) : 1; if (!(e.benhDen > g.time)) nhiem(g, e, r.p, r.dmg * 0.22, 1, r, 23, false); g.hurtEnemy(e, r.dmg * (i ? 0.7 : 1.15) * g.power(r.p) * (0.9 + g.R() * 0.2) * cr, r.p, Math.cos(r.a), -Math.sin(r.a), 4, cr > 1, 23); }
    if (r.bao <= 0) { r.bao = 0.066; g.ev(EV.RONG, r.id, r.x, r.z, r.a, r.life, r.A); }
    if (r.life <= 0 && r.v5) { // Cốt Long bậc V: long châu nổ, gieo dịch cả vùng
      const px = Math.max(-ARENA + 1, Math.min(ARENA - 1, r.x + Math.sin(r.a) * 2.1 * r.A)), pz = Math.max(-ARENA + 1, Math.min(ARENA - 1, r.z + Math.cos(r.a) * 2.1 * r.A)), R = 3.6 * r.A;
      g.ev(EV.V5, 23, px, pz, R);
      g.vong(r.p, px, pz, R, r.dmg * 2.1, { day: 7, nguon: 23 });
      for (const e of [...g.enemies]) if (song(e) && Math.hypot(e.x - px, e.z - pz) - e.r < R) nhiem(g, e, r.p, r.dmg * 0.28, 2, { x: px, z: pz }, 23, false);
    }
  }
  g.rongs = g.rongs.filter((r) => r.life > 0);
}
