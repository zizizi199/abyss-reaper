// Chiêu của tám trùm. Mỗi chiêu là một mục trong CHIEU_TRUM: wind (giây báo trước), hit (giây ra đòn), dau (lúc bắt đầu báo trước), no (lúc ra đòn), nhip (mỗi nhịp).
// Mọi đòn đều có báo trước trên sân và có chỗ để chạy tới, vì người chơi không có lướt.
import { ARENA, angDiff, collideStatic } from './physics.js';
import { E, EV, SK, ST, TAM_CHUONG } from './data.js';

const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
/** Bộ chiêu theo giai đoạn máu: [trên một nửa, dưới một nửa]. Dùng lần lượt nên học được nhịp. */
export const BO_CHIEU = {
  [E.DAOHUYET]: [[SK.NEN, SK.MUA, SK.HO], [SK.HO, SK.NEN, SK.GOI, SK.MUA]],
  [E.CHUONG]: [[SK.CHUONG, SK.NEN, SK.LUA, SK.GIAM], [SK.CHUONG, SK.GIAM, SK.LUA, SK.NEN]],
  [E.CHETCHIM]: [[SK.QUAT, SK.LAN, SK.TIA], [SK.LAN, SK.QUAT, SK.TIA, SK.VONG]],
  [E.PHUTHUY]: [[SK.XOAY, SK.QUAT, SK.MUA], [SK.NGUYET, SK.XOAY, SK.VONG, SK.GOI, SK.MUA]],
  [E.CAIBONG]: [[SK.LAN, SK.TRAO, SK.QUAT], [SK.LAN, SK.TRAO, SK.VONG, SK.TRAO]],
  [E.PHONGCAM]: [[SK.PHIM, SK.CHUONG, SK.LUA], [SK.PHIM, SK.CHUONG, SK.MUA, SK.LUA]],
  [E.KEGACLO]: [[SK.KEO, SK.NEN, SK.HO], [SK.LO, SK.KEO, SK.NEN, SK.HO, SK.MUA]],
  [E.CHUATE]: [[SK.XOAY, SK.TIA, SK.MUA, SK.GOI], [SK.TIA, SK.XOAY, SK.GIAM, SK.MUA]],
  [E.CHUATE2]: [[SK.TRAO, SK.LUA, SK.MUA], [SK.VONG, SK.TRAO, SK.MUA, SK.LUA, SK.TIA]],
};
const LINH_GOI = { [E.DAOHUYET]: [E.XUONG, 5], [E.PHUTHUY]: [E.DOI, 6], [E.CHUATE]: [E.THANGAT, 5] };
const MAU_DAN = { [E.CHUONG]: 1, [E.CHETCHIM]: 2, [E.PHUTHUY]: 3, [E.CAIBONG]: 0, [E.PHONGCAM]: 4, [E.KEGACLO]: 1, [E.CHUATE]: 0, [E.CHUATE2]: 1 };

const ban = (g, e, x, z, a, v, k = 0.55, them) => g.shoot(x, z, a, v, e.def.dmg * k, MAU_DAN[e.type] ?? 1, them);
/** Tia thẳng qua (x, z) theo hướng a: vạch đỏ báo trước rồi giáng xuống. */
export const tia = (g, e, x, z, a, w, cho, k = 1) => {
  const L = ARENA * 2.6, x0 = x - sin(a) * L / 2, z0 = z - cos(a) * L / 2; g.ev(EV.LINE, Math.round(w * 100), x0, z0, a, L, cho);
  g.sau(cho, () => { g.ev(EV.TIA, Math.round(w * 100), x0, z0, a, L); for (const q of g.players.values()) if (Math.abs((q.x - x) * cos(a) - (q.z - z) * sin(a)) < w + q.r * 0.4) g.hurtPlayer(q, e.def.dmg * k, x, z); }, e);
};
/** Vùng tròn báo trước rồi nện. */
const nen = (g, e, x, z, r, cho, k = 1, xong) => { g.ev(EV.WARN, e.id, x, z, r, cho); g.sau(cho, () => { g.slam(x, z, r, e.def.dmg * k); xong?.(); }, e); };
const quanh = (g, p, i, xa) => { if (!i) return { x: p.x + p.vx * 0.3, z: p.z + p.vz * 0.3 }; const a = g.R() * TAU, d = 1.6 + g.R() * xa, k = ARENA - 1; return { x: Math.max(-k, Math.min(k, p.x + sin(a) * d)), z: Math.max(-k, Math.min(k, p.z + cos(a) * d)) }; };

export const CHIEU_TRUM = {
  [SK.NEN]: { wind: 0.85, hit: 0.5, dau: (g, e, p, c) => { e.tx = e.x + sin(c.to) * 2.4; e.tz = e.z + cos(c.to) * 2.4; g.ev(EV.WARN, e.id, e.tx, e.tz, 2.7, c.wind); if (c.rage) for (const s of [-1, 1]) nen(g, e, e.x + sin(c.to + s * 1.05) * 3.4, e.z + cos(c.to + s * 1.05) * 3.4, 1.7, c.wind + 0.35, 0.8); }, no: (g, e) => g.slam(e.tx, e.tz, 2.7, e.def.dmg), khoa: true },
  [SK.CHUONG]: { wind: 0.9, hit: (r) => (r ? 1.7 : 1.15), dau: (g, e, p, c) => { e.khe = c.to + TAU / 6 + (g.R() - 0.5) * 0.5; g.ev(EV.KHE, e.id, e.x, e.z, e.khe, c.wind, c.rage ? 4 : 3); }, // khe: giữa khe hở, nên một vùng đỏ luôn chĩa vào người chơi
    nhip: (g, e, p, c) => { const n = c.rage ? 4 : 3; while (e.step < n && e.t >= e.step * 0.42) { e.step++; const khe = angDiff(0, e.khe); g.rings.push({ x: e.x, z: e.z, r: 1, khe, dmg: e.def.dmg * 0.65, hit: new Set() }); g.ev(EV.RING, e.id, e.x, e.z, 7.2, TAM_CHUONG, khe); } } },
  [SK.LUA]: { wind: 0.7, hit: (r) => (r ? 1.9 : 1.4), nhip: (g, e, p, c) => { const n = c.rage ? 6 : 4; while (e.step < n && e.t >= e.step * 0.3) { const m = 14 + g.players.size; for (let i = 0; i < m; i++) ban(g, e, e.x, e.z, i / m * TAU + e.step * 0.17, 5.2 + (e.step % 2) * 1.1, 0.6); e.step++; } } },
  [SK.GIAM]: { wind: 0.55, hit: 1, no: (g, e, p) => { e.jx = e.x; e.jz = e.z; e.tx = p.x + p.vx * 0.25; e.tz = p.z + p.vz * 0.25; g.ev(EV.WARN, e.id, e.tx, e.tz, 3.1, 1.0); }, nhip: (g, e, p, c) => { const q = Math.min(1, c.k); e.x = e.jx + (e.tx - e.jx) * q; e.z = e.jz + (e.tz - e.jz) * q; if (c.k >= 1) g.slam(e.x, e.z, 3.1, e.def.dmg * 1.15); } },
  // từng loạt đạn hình quạt nhắm thẳng người chơi, giữa hai loạt có nhịp để bước ngang
  [SK.QUAT]: { wind: 0.6, hit: (r) => (r ? 1.9 : 1.4), nhip: (g, e, p, c) => { const n = c.rage ? 4 : 3; while (e.step < n && e.t >= e.step * 0.44) { const m = (c.rage ? 9 : 7), a = Math.atan2(p.x - e.x, p.z - e.z), lech = e.step % 2 ? 0.1 : 0; for (let i = 0; i < m; i++) ban(g, e, e.x, e.z, a + (i - (m - 1) / 2) * 0.2 + lech, 6.4 + (i % 2) * 0.7); e.step++; } } },
  // hoa đạn xoay: đi theo chiều xoay là thoát
  [SK.XOAY]: { wind: 0.75, hit: (r) => (r ? 3 : 2.5), dau: (g, e, p, c) => { e.goc = c.to; e.chieu = g.R() < 0.5 ? -1 : 1; }, nhip: (g, e, p, c) => { const tay = c.rage ? 4 : 3; while (e.t >= e.step * 0.13 && e.step < c.hit / 0.13) { for (let k = 0; k < tay; k++) ban(g, e, e.x, e.z, e.goc + e.chieu * e.step * 0.2 + k * TAU / tay, 5.4, 0.5); e.step++; } } },
  // mưa đòn rơi quanh người chơi
  [SK.MUA]: { wind: 0.7, hit: (r) => (r ? 1.7 : 1.3), nhip: (g, e, p, c) => { const n = c.rage ? 11 : 7; while (e.step < n && e.t >= e.step * 0.14) { const ps = g.alive(), q = quanh(g, ps[e.step % ps.length] || p, e.step % 4, 4.2); nen(g, e, q.x, q.z, 1.65, 0.95, 0.9); e.step++; } } },
  [SK.GOI]: { wind: 0.8, hit: 0.5, no: (g, e) => { const [t, n] = LINH_GOI[e.type] || [E.XUONG, 4]; for (let i = 0; i < n && g.enemies.length < 40; i++) { const a = i / n * TAU + g.R(), q = { x: e.x + sin(a) * 3, z: e.z + cos(a) * 3, r: 0.5 }; collideStatic(q, g.obstacles); g.spawn(t, q.x, q.z); } } },
  [SK.TIA]: { wind: 0.5, hit: (r) => (r ? 1.7 : 1.2), nhip: (g, e, p, c) => { const n = c.rage ? 5 : 3; while (e.step < n && e.t >= e.step * 0.3) { const ps = g.alive(), q = ps[e.step % ps.length] || p; tia(g, e, q.x, q.z, c.to + e.step * 1.17, 0.75, 1.0); e.step++; } } },
  // huyệt, than hồng: vùng nguy hiểm nằm lại trên sân
  [SK.HO]: { wind: 0.7, hit: 0.6, no: (g, e, p, c) => { const n = c.rage ? 5 : 3; for (let i = 0; i < n; i++) { const q = quanh(g, p, i, 4.5); g.ho(q.x, q.z, 1.5, 1.0, 6.5, e.def.dmg * 0.42, e.type === E.KEGACLO ? 2 : 3); } } },
  // biến mất rồi trồi lên sát người chơi
  [SK.LAN]: { wind: 0.45, hit: 0.3, no: (g, e, p, c) => {
    const t = 1.05, a = g.R() * TAU, q = { x: p.x + p.vx * 0.35 + sin(a) * 0.8, z: p.z + p.vz * 0.35 + cos(a) * 0.8, r: e.r }; collideStatic(q, g.obstacles); g.ev(EV.WARN, e.id, q.x, q.z, 2.6, t); e.x = q.x; e.z = q.z; g.go(e, ST.RISE, t); e.cd = 0.9 + t;
    g.sau(t, () => { g.slam(q.x, q.z, 2.6, e.def.dmg); const m = c.rage ? 18 : 12, o = g.R() * TAU; for (let i = 0; i < m; i++) ban(g, e, q.x, q.z, o + i / m * TAU, 5.6); }, e);
  } },
  // vòng đạn treo quanh người chơi rồi khép lại, luôn hở một cửa
  [SK.VONG]: { wind: 0.7, hit: 0.7, no: (g, e, p, c) => { const n = 16, hoi = g.R() * TAU; for (let i = 0; i < n; i++) { const a = hoi + i / n * TAU; if (i < 3) continue; const x = p.x + sin(a) * 4.6, z = p.z + cos(a) * 4.6; ban(g, e, x, z, a + Math.PI, 0.01, 0.6, { treo: 1.05 + (c.rage ? 0 : i * 0.02), v2: 5 }); } } },
  // ba nhát vuốt nối nhau, mỗi nhát bước lên một bước
  [SK.TRAO]: { wind: 0.4, hit: (r) => (r ? 1.95 : 1.5), nhip: (g, e, p, c) => { const n = c.rage ? 4 : 3; while (e.step < n && e.t >= e.step * 0.48) { e.step++; const a = Math.atan2(p.x - e.x, p.z - e.z); e.dir = a; e.face = a; nen(g, e, e.x + sin(a) * 2.1, e.z + cos(a) * 2.1, 2.1, 0.42, 0.85); } const v = Math.hypot(p.x - e.x, p.z - e.z) > 1.8 && c.k < 0.85 ? 3.4 : 0; return [sin(e.dir) * v, cos(e.dir) * v]; } },
  // phím đàn: sân chia thành dải, các dải vang lên lần lượt
  [SK.PHIM]: { wind: 0.8, hit: (r) => (r ? 3.4 : 2.6), dau: (g, e) => { e.goc = g.R() < 0.5 ? 0 : Math.PI / 2; e.chieu = (g.R() * 3) | 0; }, nhip: (g, e, p, c) => { const n = c.rage ? 6 : 4; while (e.step < n && e.t >= e.step * 0.54) { const w = ARENA * 2 / 12, a = e.goc + (c.rage && e.step > 2 ? Math.PI / 2 : 0), k = (e.chieu + e.step) % 3; for (let i = 0; i < 12; i++) if (i % 3 === k) { const d = -ARENA + (i + 0.5) * w; tia(g, e, cos(a) * d, -sin(a) * d, a, w * 0.5, 0.9, 0.9); } g.ev(EV.RING, 9999, e.x, e.z, 20, 2.2, 0); e.step++; } } },
  // nguyệt thực: cả sân dính đòn, chỉ ba quầng trăng là an toàn
  [SK.NGUYET]: { wind: 0.6, hit: 3.1, no: (g, e, p) => {
    const S = [], T = 2.8; for (let i = 0; i < 40 && S.length < 3; i++) { const a = g.R() * TAU, d = 2.5 + g.R() * 4.5, q = { x: p.x + sin(a) * d, z: p.z + cos(a) * d, r: 1.4 }; if (Math.abs(q.x) > ARENA - 2 || Math.abs(q.z) > ARENA - 2) continue; collideStatic(q, g.obstacles); if (S.every((s) => Math.hypot(s.x - q.x, s.z - q.z) > 3.5)) S.push(q); }
    for (const s of S) g.ev(EV.AN, 0, s.x, s.z, 1.7, T); g.sau(T, () => { g.ev(EV.AN, 1, e.x, e.z, 0, 0); for (const q of g.players.values()) if (!S.some((s) => Math.hypot(s.x - q.x, s.z - q.z) < 1.85)) g.hurtPlayer(q, e.def.dmg * 1.7, e.x, e.z); }, e);
  } },
  // xích móc: trúng thì bị kéo về phía trùm
  [SK.KEO]: { wind: 0.85, hit: 0.55, dau: (g, e, p, c) => { e.goc = c.to; g.ev(EV.LINE, 60, e.x, e.z, c.to, 11, c.wind); }, no: (g, e) => {
    g.ev(EV.KEO, e.id, e.x, e.z, e.goc, 11); for (const q of g.players.values()) { const dx = q.x - e.x, dz = q.z - e.z, f = dx * sin(e.goc) + dz * cos(e.goc), s = Math.abs(dx * cos(e.goc) - dz * sin(e.goc)); if (f > 0 && f < 11 && s < 0.85 && g.hurtPlayer(q, e.def.dmg * 0.6, e.x, e.z)) { const l = Math.max(0, f - 2.6) / 8; for (let i = 0; i < 8; i++) g.sau(i / 30, () => { q.x -= sin(e.goc) * l; q.z -= cos(e.goc) * l; collideStatic(q, g.obstacles); }, e); } }
  }, khoa: true },
  // đóng cửa lò: ngoài vòng lửa đều cháy, phải đánh trong vòng
  [SK.LO]: { wind: 0.9, hit: 0.6, no: (g, e) => { const x = Math.max(-12, Math.min(12, e.x)), z = Math.max(-12, Math.min(12, e.z)); g.lo = { x, z, r: 6.2, cho: 1.6, life: 7.5, nh: 0, dmg: e.def.dmg * 0.4 }; g.ev(EV.LO, 0, x, z, 6.2, 7.5, 1.6); } },
};

/** Suy nghĩ của trùm mỗi nhịp. Trả về vận tốc mong muốn. */
export function nghiTrum(g, e, p, dist, to, dt) {
  const rage = e.hp < e.maxHp * 0.5, nhanh = (rage ? 0.8 : 1) * (g.wave > 14 ? 0.94 : 1), C = CHIEU_TRUM[e.skill], hit = C ? (typeof C.hit === 'function' ? C.hit(rage) : C.hit) : 0, c = { rage, to, dist, wind: C ? C.wind * nhanh : 0, hit, k: e.t / e.dur };
  if (e.state === ST.MOVE) {
    e.face += Math.max(-3.4 * dt, Math.min(3.4 * dt, angDiff(e.face, to)));
    if (e.cd <= 0) {
      const bo = BO_CHIEU[e.type][rage ? 1 : 0]; if (e.rage !== rage) { e.rage = rage; e.luot = 0; } let k = bo[e.luot++ % bo.length]; if (k === SK.NEN && dist > 5) k = bo[e.luot++ % bo.length]; if (k === SK.LO && g.lo) k = bo[e.luot++ % bo.length];
      const M = CHIEU_TRUM[k]; e.skill = k; e.dir = to; e.step = 0; c.wind = M.wind * nhanh; g.go(e, ST.WIND, c.wind); M.dau?.(g, e, p, c);
    }
    const xa = e.def.xa || 0; let dir = e.face, v = dist > 2 + e.r * 0.5 ? e.def.speed * (rage ? 1.25 : 1) : 0;
    if (xa) { if (dist < xa - 1) dir = to + Math.PI; else if (dist < xa + 1) { dir = to + Math.PI / 2 * e.bias; v *= 0.7; } } // trùm đánh xa: giữ khoảng cách, lượn quanh
    dir = g.steer(e, dir); return [sin(dir) * v, cos(dir) * v];
  }
  if (e.state === ST.WIND) { e.face = C.khoa ? e.dir : e.face + angDiff(e.face, to) * Math.min(1, dt * 5); if (e.t >= e.dur) { g.go(e, ST.HIT, hit); C.no?.(g, e, p, c); } return [0, 0]; }
  if (e.state === ST.HIT) { const v = C.nhip?.(g, e, p, c); if (c.k >= 1) g.go(e, ST.REST, rage ? 0.5 : 0.8); return v || [0, 0]; }
  if (e.t >= e.dur) { g.go(e, ST.MOVE, 1); e.cd = (rage ? 0.6 : 1.15) + g.R() * 0.6; }
  return [0, 0];
}
