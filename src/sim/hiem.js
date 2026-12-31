// Hiểm họa riêng của từng khu. Hầm Mộ không có; ba khu sau mỗi khu một kiểu làm khó, đều báo trước và đều có chỗ để tránh.
//  1 Thánh Đường Ngập Nước: triều dâng, lội nước thì chậm và bị tay chết đuối túm chân; ba bệ đá khô là an toàn.
//  2 Nhà Hát Phong Cầm: sàn là phím đàn, từng dải vang lên theo nhịp; xen kẽ là đèn tắt, chỉ còn thấy quanh mình.
//  3 Đáy Vực: đất nứt thành khe lửa cắt đường chạy; lâu lâu vòng lửa khép lại.
import { ARENA, collideStatic } from './physics.js';
import { DAT, EV, dmgScale } from './data.js';
import { tia } from './trum.js';

const TAU = Math.PI * 2, bien = (v, m = ARENA - 1.2) => Math.max(-m, Math.min(m, v));
const GIA = (g) => ({ id: 0, alive: true, def: { dmg: DAT.dmg * dmgScale(g.wave) } });

export function vaoDot(g) { g.dat = { cho: DAT.dau, n: 0, lut: null, tay: 0 }; }

export function stepDat(g, dt) {
  const d = g.dat; if (!d || !g.khu) return; const trum = !!g.boss;
  if (d.lut) stepLut(g, d, dt);
  d.cho -= g.loi >= 4 ? dt * 1.5 : dt; if (d.cho > 0) return; const n = d.n++;
  if (g.khu === 1) { trieu(g, d); d.cho = DAT.trieu.nghi * (trum ? 1.4 : 1); }
  else if (g.khu === 2) {
    if (n % 2 || g.wave === 23) { g.ev(EV.DENTAT, 0, 0, 0, DAT.den.dai); d.cho = DAT.den.dai + (trum ? 9 : 4); }
    else { dan(g); d.cho = DAT.dan.nghi * (trum ? 1.5 : 1); }
  } else if (n % 4 === 3 && !trum && !g.lo) { // vòng lửa khép lại
    const p = tam(g), x = bien(p.x, 9), z = bien(p.z, 9); g.lo = { x, z, r: DAT.lua.r, cho: 1.8, life: 1.8 + DAT.lua.dai, nh: 0, dmg: GIA(g).def.dmg * DAT.lua.dmg }; g.ev(EV.LO, 0, x, z, DAT.lua.r, 1.8 + DAT.lua.dai, 1.8); d.cho = 1.8 + DAT.lua.dai + 1;
  } else { for (const p of g.alive()) nut(g, p, n % 2 ? 0.4 : 3.2); d.cho = DAT.khe.nghi * (trum ? 1.6 : 1); }
}
const tam = (g) => { const L = g.alive(); return L.length ? { x: L.reduce((a, p) => a + p.x, 0) / L.length, z: L.reduce((a, p) => a + p.z, 0) / L.length } : { x: 0, z: 0 }; };

/** Triều dâng: chọn ba bệ khô, một bệ ở gần, hai bệ ở xa hơn. */
function trieu(g, d) {
  const p = tam(g), T = DAT.trieu, be = [], a0 = g.R() * TAU;
  for (let i = 0; i < 3; i++) for (let k = 0; k < 24; k++) {
    const a = a0 + i * TAU / 3 + (g.R() - 0.5) * 1.4, r = (i ? 7 : 3.4) + g.R() * 2.5, q = { x: bien(p.x + Math.sin(a) * r, ARENA - 3.6), z: bien(p.z + Math.cos(a) * r, ARENA - 3.6), r: 1.1 }; collideStatic(q, g.obstacles);
    if (k < 23 && (be.some((b) => Math.hypot(b.x - q.x, b.z - q.z) < 7) || g.obstacles.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < o.reach + 0.9 || (o.tall && Math.hypot(o.x - q.x - 1.6, o.z - q.z - 1.6) < 2.2)))) continue; be.push({ x: q.x, z: q.z }); break;
  }
  d.lut = { t: -T.cho, be }; d.tay = 1; be.forEach((b, i) => g.ev(EV.TRIEU, i, b.x, b.z, T.r, T.cho, T.dai));
}
function stepLut(g, d, dt) {
  const L = d.lut, T = DAT.trieu; L.t += dt; if (L.t >= T.dai) { d.lut = null; return; } if (L.t < 0) return;
  const uot = g.alive().filter((p) => !L.be.some((b) => Math.hypot(b.x - p.x, b.z - p.z) < T.r)); for (const p of uot) p.lut = g.time + 0.15;
  d.tay -= dt; if (d.tay > 0 || L.t > T.dai - 1) return; d.tay = T.tay;
  for (const p of uot) { // tay chết đuối trồi lên dưới chân
    const x = bien(p.x + p.vx * 0.3), z = bien(p.z + p.vz * 0.3), dmg = GIA(g).def.dmg * 0.7; g.ev(EV.WARN, 0, x, z, 1.1, 0.95);
    g.sau(0.95, () => { g.ev(EV.SLAM, 0, x, z, 1.1); for (const q of g.players.values()) if (Math.hypot(q.x - x, q.z - z) < 1.1 + q.r * 0.5 && g.hurtPlayer(q, dmg, x, z)) q.giu = g.time + 0.3; });
  }
}
/** Khúc đàn: sàn chia 12 dải, mỗi nhịp một phần ba số dải vang lên; càng về sau càng nhiều nhịp. */
function dan(g) {
  const e = GIA(g), goc = g.R() < 0.5 ? 0 : Math.PI / 2, lech = (g.R() * 3) | 0, w = ARENA * 2 / 12, le = (g.R() - 0.5) * w, so = DAT.dan.nhip + Math.floor((g.wave - 16) / 2);
  for (let s = 0; s < so; s++) g.sau(s * DAT.dan.cach, () => { const a = s >= 4 ? Math.PI / 2 - goc : goc, k = (lech + s) % 3; for (let i = 0; i < 12; i++) if (i % 3 === k) { const v = -ARENA + (i + 0.5) * w + le; tia(g, e, Math.cos(a) * v, -Math.sin(a) * v, a, w * 0.48, 1.05, 0.85); } });
}
/** Đất nứt: một khe lửa chạy ngang cách người chơi xa mét về phía đang chạy: lúc chặn trước mặt, lúc nứt ngay dưới chân. */
function nut(g, p, xa) {
  const v = Math.hypot(p.vx, p.vz), h = v > 1 ? Math.atan2(p.vx, p.vz) : g.R() * TAU, cx = p.x + Math.sin(h) * xa, cz = p.z + Math.cos(h) * xa, a = h + Math.PI / 2 + (g.R() - 0.5) * 0.7, n = DAT.khe.o + (g.wave > 26 ? 2 : 0), dmg = GIA(g).def.dmg * DAT.khe.dmg;
  for (let i = 0; i < n; i++) { const d = (i - (n - 1) / 2) * 1.9, x = cx + Math.sin(a) * d + (g.R() - 0.5) * 0.7, z = cz + Math.cos(a) * d + (g.R() - 0.5) * 0.7; if (Math.abs(x) < ARENA && Math.abs(z) < ARENA) g.ho(x, z, 1.15, 1.0 + Math.abs(d) * 0.05, DAT.khe.dai, dmg, 2); }
}
