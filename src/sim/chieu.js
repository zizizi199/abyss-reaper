// Chiêu đặc biệt của sáu nhân vật: một nút bấm, nạp theo thời gian, hạ quái thì nạp nhanh hơn.
import { CHIEU, EV, ST, hpScale } from './data.js';
import { tho } from './thanhvat.js';

/** Sát thương chiêu lớn theo đợt để về sau vẫn đáng bấm. */
const manh = (g, p) => g.power(p) * (1 + (hpScale(g.wave, 1) - 1) * 0.7);
/** Gây sát thương của chiêu: trùm nhận một nửa và không quá 3% máu mỗi lần bấm; không tính vào nạp. */
function danh(g, p, e, dmg, kx, kz, day) {
  if (e.an) return; let d = dmg * manh(g, p); if (e.def.boss) { p.tran ??= new Map(); const con = e.maxHp * 0.03 - (p.tran.get(e.id) || 0); d = Math.min(d * 0.5, con); if (d <= 0) return; p.tran.set(e.id, (p.tran.get(e.id) || 0) + d); }
  p.dangChieu = true; g.hurtEnemy(e, d, p, kx, kz, day, false, 'chieu'); p.dangChieu = false;
}
const quanh = (g, x, z, r) => g.enemies.filter((e) => e.alive && e.state !== ST.RISE && Math.hypot(e.x - x, e.z - z) - e.r < r);
const no = (g, p, x, z, r) => g.ev(EV.CHIEU_NO, p.slot, x, z, p.hero, r);

/** Đánh dấu con mồi: mọi đòn trúng nó đều chí mạng. */
const dauMoi = (g, p, e) => { if (!(e.dau > g.time + 0.5)) g.ev(EV.DAU, e.id, e.x, e.z, 4); e.dau = g.time + 4; };

const GAT = 9; // sức mỗi nhát của Giờ Gặt

const BAT = [
  (g, p, c) => { c.chan = 0; },
  (g, p, c) => { const t = g.dong(p, 9); c.x = t ? t.x : p.x + Math.sin(p.face) * 3.5; c.z = t ? t.z : p.z + Math.cos(p.face) * 3.5; },
  (g, p, c) => { c.n = 0; c.k = 0; c.so = Math.max(1, Math.floor((c.dai - 0.25) / 0.19 + 1e-6)); for (const e of quanh(g, p.x, p.z, c.r).sort((a, b) => b.hp - a.hp).slice(0, 12)) dauMoi(g, p, e); },
  (g, p, c) => { const co = g.allies.filter((a) => a.p === p && !a.than).length; for (let i = co; i < 3; i++) g.goiXuong(p, Math.max(5, c.dai + 1.5)); c.x = p.x; c.z = p.z; },
  (g, p, c) => { c.x = p.x; c.z = p.z; c.nh = 0; for (const e of quanh(g, p.x, p.z, c.r)) { danh(g, p, e, 20, e.x - p.x, e.z - p.z, 13); if (!e.def.boss && e.alive) g.go(e, ST.STUN, 0.45); } no(g, p, p.x, p.z, c.r); },
  (g, p, c) => { c.n = 0; c.hon = 0; c.so = Math.max(1, 1 + Math.floor((c.dai - 0.46) / 0.58 + 1e-6)); } // kéo dài thì thêm nhát,
];
const NHIP = [
  null,
  (g, p, c, dt) => { for (const e of quanh(g, c.x, c.z, c.r)) if (!e.def.boss) { const dx = c.x - e.x, dz = c.z - e.z, d = Math.hypot(dx, dz) || 1, v = Math.min(d, (4.6 - d * 0.5) * dt); e.x += dx / d * v; e.z += dz / d * v; e.cham = g.time + 0.2; } },
  (g, p, c) => { // trăng máu: cứ 0,19 giây một mũi tên khổng lồ rơi xuống, lần lượt từng con mồi đã đánh dấu
    while (c.n < c.so && c.t >= 0.25 + c.n * 0.19) {
      c.n++; const L = quanh(g, p.x, p.z, c.r + 1.5); if (!L.length) break; const M = L.filter((e) => e.dau > g.time), e = (M.length ? M : L)[c.k++ % (M.length || L.length)]; dauMoi(g, p, e); const x = e.x + e.vx * 0.2, z = e.z + e.vz * 0.2; g.ev(EV.TEN_MAU, p.slot, x, z, 1.25);
      g.sau(0.2, () => { for (const q of quanh(g, x, z, 1.25)) { danh(g, p, q, 8, q.x - x, q.z - z, 4); g.choang(q, 0.5); } });
    }
  },
  (g, p, c) => { const L = g.allies.filter((a) => a.p === p && !a.than); if (!L.length) return; for (const e of g.enemies) if (!e.def.boss && Math.hypot(e.x - p.x, e.z - p.z) < c.r) { let b = null, bd = 99; for (const a of L) { const d = Math.hypot(a.x - e.x, a.z - e.z); if (d < bd) { bd = d; b = a; } } e.du = b; e.duDen = g.time + 0.2; } },
  (g, p, c, dt) => { // vòng thánh: đẩy quái ra mép, đạn vào là tắt
    c.nh -= dt; const dau = c.nh <= 0; if (dau) c.nh = 0.5;
    for (const e of g.enemies) { if (!e.alive || e.state === ST.RISE) continue; const dx = e.x - c.x, dz = e.z - c.z, d = Math.hypot(dx, dz) || 1e-3, R = c.r + e.r; if (d > R + 0.35) continue; if (!e.def.boss && d < R) { e.x = c.x + dx / d * R; e.z = c.z + dz / d * R; } if (dau) danh(g, p, e, 4, dx, dz, 3); }
    for (const s of g.shots) if (Math.hypot(s.x - c.x, s.z - c.z) < c.r) s.life = 0;
  },
  (g, p, c) => { // Giờ Gặt: mặc định bốn nhát hái, càng về sau càng rộng; gặt được con nào thì nhát sau mạnh thêm
    while (c.n < c.so && c.t >= 0.12 + c.n * 0.58) {
      const i = c.n++, cuoi = i === c.so - 1, n = c.so > 1 ? i / (c.so - 1) * 3 : 3, R = c.r * (0.7 + n * 0.1); no(g, p, p.x, p.z, R);
      for (const e of quanh(g, p.x, p.z, R)) {
        const dx = e.x - p.x, dz = e.z - p.z, day = cuoi ? 7 : -5; danh(g, p, e, GAT * (1 + Math.min(0.6, c.hon * 0.06)) * (cuoi ? 1.6 : 1), dx, dz, day);
        if (e.alive && !e.def.boss && e.hp < e.maxHp * (0.1 + n * 0.05)) { p.dangChieu = true; g.hurtEnemy(e, e.hp + 1, p, dx, dz, day, true, 'chieu'); p.dangChieu = false; }
        if (!e.alive) c.hon++; else if (!e.def.boss) { if (cuoi) { e.so = g.time + 2; e.soTu = p; if (e.state === ST.WIND) g.go(e, ST.MOVE, 1); } else e.cham = Math.max(e.cham || 0, g.time + 0.7); }
      }
    }
  },
];
const XONG = [
  (g, p, c) => { const d = Math.min(95, 50 + 15 * c.chan); for (const e of quanh(g, p.x, p.z, c.r)) danh(g, p, e, d, e.x - p.x, e.z - p.z, 12); p.safe = Math.max(p.safe, 0.4); no(g, p, p.x, p.z, c.r); },
  (g, p, c) => { for (const e of quanh(g, c.x, c.z, 2)) danh(g, p, e, 28, e.x - c.x, e.z - c.z, 5); no(g, p, c.x, c.z, 2.2); },
  null,
  (g, p) => { const dem = new Map(); for (const a of g.allies.filter((q) => q.p === p && !q.than)) { for (const e of quanh(g, a.x, a.z, 1.7)) { const n = dem.get(e.id) || 0; if (n > 1) continue; dem.set(e.id, n + 1); danh(g, p, e, 32, e.x - a.x, e.z - a.z, 8); } a.life = 0; no(g, p, a.x, a.z, 1.7); } },
  null, null,
];

export function bamChieu(g, p) {
  if (p.nl < 1 || p.chieu || p.down) return false; const C = CHIEU[p.hero]; p.nl = 0; p.tran = null; p.chieu = { t: 0, dai: C.dai, r: C.r * (1 + (p.stats.area || 0) * 0.04 + p.m.area * 0.7) };
  g.ev(EV.CHIEU, p.slot, p.x, p.z, p.hero, p.chieu.r, C.dai); BAT[p.hero](g, p, p.chieu); if (p.hero === 1) g.ev(EV.CHIEU_NO, p.slot, p.chieu.x, p.chieu.z, 101, p.chieu.r, C.dai); g.tinhToc(p); return true;
}
export function stepChieu(g, dt) {
  for (const p of g.players.values()) {
    if (p.down) { p.chieu = null; continue; }
    const c = p.chieu; if (!c) { p.nl = Math.min(1, p.nl + dt / CHIEU[p.hero].nap * (1 + tho(p.tho, 'mach'))); continue; }
    c.t += dt; NHIP[p.hero]?.(g, p, c, dt); if (c.t >= c.dai) { p.chieu = null; XONG[p.hero]?.(g, p, c); g.tinhToc(p); }
  }
}
/** Đòn đánh vào người chơi có bị chiêu chặn bớt không. Trả về hệ số sát thương. */
export function che(g, p) {
  let k = 1; if (p.chieu && p.hero === 0) { p.chieu.chan++; g.ev(EV.BLOCK, p.slot, p.x, p.z); return 0; }
  for (const q of g.players.values()) if (q.chieu && q.hero === 4 && Math.hypot(p.x - q.chieu.x, p.z - q.chieu.z) < q.chieu.r) k = 0.5;
  if (p.hero === 3 && g.allies.filter((a) => a.p === p && !a.than).length) k *= 0.78; // lính xương đỡ bớt cho Morthis
  return k;
}
export const napThem = (p) => { if (!p.dangChieu && !p.chieu) p.nl = Math.min(1, p.nl + 0.3 / CHIEU[p.hero].nap); };
