// Diễn xuất: từ trạng thái luật chơi suy ra dáng đứng, chạy, đánh, trúng đòn, gục của từng nhân vật và quái.
import { X } from './xuong.js';
import { DANG_SK, E, ENEMIES, ST } from '../sim/data.js';
import { VAT, dienVat, xacVat } from './dienvat.js';
import { angDiff } from '../sim/physics.js';

const mix = (a, b, t) => a + (b - a) * t, cl = (t) => Math.min(1, Math.max(0, t)), out = (t) => 1 - (1 - cl(t)) ** 3, sm = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, near = (dt, k) => 1 - Math.exp(-dt * k);
export const TAM = 0.94; // tỉ lệ nhân vật so với số đo gốc

/** Đo sải chân: quãng đường thân đi được sau một vòng động tác nếu bàn chân chạm đất không trượt. */
export function sai(loai, ten) {
  const k = loai.khung; if (k.nhip[ten]) return k.nhip[ten]; const r = loai.tao(ten), c = r.nen.c, n = 40, F = []; for (let i = 0; i <= n; i++) { r.nen.u = i / n; r.tinh(0); F.push([17, 21].map((b) => [r.pos[b * 3 + 1], r.pos[b * 3 + 2]])); }
  let s = 0, m = 0; for (let i = 0; i < n; i++) { const a = F[i][0][0] < F[i][1][0] ? 0 : 1, d = F[i][a][1] - F[i + 1][a][1]; if (d > 0) { s += d; m++; } } return (k.nhip[ten] = Math.max(0.6, s / Math.max(1, m) * n * k.nhanh || 1.2));
}

// đòn đánh theo từng nhân vật: động tác, đoạn dùng, thời gian
const DON = {
  kael: [['chem_a', 0.24, 1, 0.4], ['chem_b', 0.3, 0.95, 0.4]], aldric: [['nang', 0.5, 0.73, 0.72]], khongten: [['nang', 0.17, 0.44, 0.62]],
  seraphine: [['phep', 0, 1, 0.42]], vesna: [['ban', 0, 1, 0.36]], morthis: [['phep', 0, 1, 0.5]],
};
const CAM = { kael: 1, aldric: 1, khongten: 1, vesna: 1, linhcanh: 1, linhxuong: 1, khongdau: 1 }; // cầm vũ khí tay phải
const NGHI = { kael: [0, 1, 0, -0.72], aldric: [0, 1, 0, -1.05], khongten: [0, 1, 0, 1.2] }; // lúc không đánh: kiếm, búa chúc xuống, hái dựng dọc người
const DANG_NGHI = { kael: 'dung_kael' }; // ai có dáng nghỉ riêng: nghiêng hông, xoay vai đã nằm sẵn trong động tác (tools/nhanvat/dang_kael.py)
const AO_DAI = { seraphine: 1, morthis: 1, khongten: 1 }; // áo dài: chạy bước ngắn cho hợp váy
const nam = (r, loai) => { r.them.push([X.ngonT, 0, 0, 1, -0.42]); r.them.push([X.ngonP, 0, 0, 1, CAM[loai.head.ten] ? 1.75 : 0.42]); };

/** Người chơi. h: ghi chép của khung hình trước; p: trạng thái mới. */
export function dienNguoi(h, p, loai, dt, T) {
  const r = h.roi, sp = Math.hypot(p.vx, p.vz), run = sp > 0.5 && !p.down, move = Math.atan2(p.vx, p.vz); r.them.length = 0; const nghi = r.dt.clip[DANG_NGHI[h.ten]] ? DANG_NGHI[h.ten] : 'dung', rieng = nghi !== 'dung';
  const danh = !!r.tren && r.tren.kieu !== 'dau', aim = danh ? h.aim : run ? move : p.face; let legs = run ? move : aim, lui = false;
  if (danh && run) { const d = angDiff(move, aim); if (Math.abs(d) > 1.85) { legs = move + Math.PI; lui = true; } legs += angDiff(legs, aim) * 0.3; }
  h.yaw += angDiff(h.yaw, legs) * near(dt, 17); r.yaw = h.yaw; let tw = angDiff(h.yaw, aim); tw = Math.max(-1.5, Math.min(1.5, tw)); h.xoay = mix(h.xoay || 0, danh ? tw : tw * 0.5, near(dt, 26)); h.nghi = mix(h.nghi ?? 1, danh || p.down || h.quy ? 0 : 1, near(dt, danh ? 30 : 9)); r.ngam = h.yaw + h.xoay;
  // chân: đi, chạy, đứng; nhịp chân bám theo quãng đường thật
  const quy = h.quy = !!p.cuu && !run && !p.down; h.q = mix(h.q || 0, quy ? 1 : 0, near(dt, quy ? 9 : 14)); // quỳ xuống cứu đồng đội
  if (quy) { if (r.nen.c.ten !== 'cuu') { r.tren = null; r.doi('cuu', 0.32, 0.12); h.qt = 0; } h.qt += dt; r.nen.u = 0.16 + 0.3 * (1 - Math.cos(h.qt * 0.85)); h.yaw += angDiff(h.yaw, p.cuu.a) * near(dt, 14); h.xoay *= 1 - near(dt, 20); r.yaw = h.yaw; r.ngam = h.yaw; }
  else if (p.down) { if (!h.nga) { h.nga = true; r.tren = null; r.doi('chet', 0.12); } r.nen.u = Math.min(1, r.nen.u + dt / 1.5); }
  else {
    if (h.nga) { h.nga = false; r.doi(nghi, 0.45); }
    const clip = !run ? nghi : sp > 3.7 && !AO_DAI[h.ten] ? 'chay_nhanh' : 'chay'; if (clip !== r.nen.c.ten) { const u = r.nen.u; r.doi(clip, run ? 0.13 : nghi === 'dung' ? 0.2 : 0.3, r.nen.c.lap && run && r.nen.c.ten !== nghi ? u : 0.05); }
    if (run) r.nen.u += (lui ? -1 : 1) * dt * sp / (sai(loai, clip) * TAM); else r.nen.u += dt / r.nen.c.t;
  }
  r.trenK = run ? 1 : cl((r.trenK ?? 1) - dt * 6) * (run ? 1 : 1);
  // nghiêng người theo gia tốc và đà chạy
  const ax = (p.vx - (h.pvx ?? p.vx)) / Math.max(dt, 0.004), az = (p.vz - (h.pvz ?? p.vz)) / Math.max(dt, 0.004); h.pvx = p.vx; h.pvz = p.vz; const L = p.down ? 0 : 0.012; h.nx = mix(h.nx || 0, p.vx * L + ax * 0.0022, near(dt, 11)); h.nz = mix(h.nz || 0, p.vz * L + az * 0.0022, near(dt, 11)); const nl = Math.hypot(h.nx, h.nz), nk = nl > 0.42 ? 0.42 / nl : 1; r.nghieng[0] = h.nx * nk; r.nghieng[1] = h.nz * nk;
  // thở, ngẩng đầu, đầu nhìn theo hướng ngắm
  h.met = cl((h.met || 0) + (run ? dt * 0.2 : -dt * 0.25)); h.ph = (h.ph || 0) + dt * mix(1.9, 4.6, h.met); const tho = Math.sin(h.ph), v = p.down || quy ? 0 : 1; r.them.push([X.nguc, 1, 0, 0, tho * 0.022 * (1 + h.met) * v], [X.donT, 0, 0, 1, (0.03 + 0.02 * tho) * v], [X.donP, 0, 0, 1, -(0.03 + 0.02 * tho) * v], [X.co, 1, 0, 0, (run ? -0.2 : rieng ? 0 : -0.13) * v], [X.dau, 1, 0, 0, (run ? -0.2 : rieng ? -0.03 : -0.16) * v]); nam(r, loai);
  if (quy) r.them.push([X.lung, 1, 0, 0, 0.26 * h.q], [X.nguc, 1, 0, 0, 0.2 * h.q], [X.dau, 1, 0, 0, 0.12 * h.q]);
  { const e = h.nghi, k = (run ? 0.05 : rieng ? 0 : 0.13) * e; r.them.push([X.tayT, 0, 0, 1, -k], [X.tayP, 0, 0, 1, k]); const g = NGHI[h.ten]; h.chuc = mix(h.chuc ?? 1, run ? 1.08 : 1, near(dt, 10)); if (g) r.them.push([X.banP, g[0], g[1], g[2], g[3] * e * (rieng ? h.chuc : 1)]); if (!run && !rieng) r.them.push([X.hong, 0, 0, 1, 0.035 * e], [X.lung, 0, 0, 1, -0.06 * e], [X.nguc, 0, 1, 0, 0.1 * e]); }
  if (h.giat > 0) { h.giat = Math.max(0, h.giat - dt * 4.5); const g = Math.sin(h.giat * Math.PI) * 0.35; r.them.push([X.nguc, 1, 0, 0, -g], [X.co, 1, 0, 0, g * 0.6]); }
  // cứu đồng đội: nhích lại sát bên để tay chạm tới người
  r.ep = 1; r.x = p.x; r.y = 0; r.z = p.z; if (h.q > 0.01) { if (p.cuu) { h.qx = p.cuu.x; h.qz = p.cuu.z; } r.x += (h.qx - p.x) * h.q; r.z += (h.qz - p.z) * h.q; } r.co = TAM; r.buoc(dt); r.tinh(dt); void T;
}
/** Ra đòn. kieu: 0/1 chém hai bên, 2 búa, 3 hái, 10 niệm phép hoặc bắn. */
export function raDon(h, ten, kieu) {
  if (h.nga || h.quy) return; const r = h.roi, L = DON[ten]; if (kieu >= 10 && r.tren && r.tren.kieu !== 'dau') return; let d;
  if (kieu === 2) d = DON.aldric[0]; else if (kieu === 3) d = DON.khongten[0]; else if (kieu >= 10) d = ten === 'vesna' ? DON.vesna[0] : DON.seraphine[0]; else d = ten === 'kael' || !['chem_a'].includes(L[0][0]) ? DON.kael[kieu ? 1 : 0] : L[0];
  r.danh(d[0], d[3], d[1], d[2], 0.05, 0.17); r.tren.kieu = kieu; r.trenK = 1;
}

// ---------------------------------------------------------------- quái
const DI = { [E.YEUTINH]: 'chay', [E.TUSI]: 'di', [E.LINH]: 'di_linh', [E.CHUONG]: 'di', [E.XUONG]: 'di', [E.BUPBE]: 'chay', [E.NUTU]: 'di', [E.THAPNEN]: 'xac_di', [E.TUONGDA]: 'di_linh', [E.KHONGDAU]: 'di_linh', [E.THANGAT]: 'phep_cho', [E.PHUTHUY]: 'di', [E.CAIBONG]: 'chay', [E.SONGSINH]: 'di' };
/** Đặt dáng theo động tác tại đúng vị trí u, đổi động tác thì trộn mềm. */
const dang = (r, clip, u, fade = 0.12) => { if (r.nen.c.ten !== clip) r.doi(clip, fade, u); else r.nen.u = u; };
const troi = (r, clip, d, fade = 0.16) => { if (r.nen.c.ten !== clip) r.doi(clip, fade, Math.random()); r.nen.u += d; };

export function dienQuai(f, e, t, x, z, face, dt, T, loai) {
  const r = f.roi, type = e.type, st = e.state; r.them.length = 0; f.yaw += angDiff(f.yaw, face) * near(dt, st === ST.WIND || st === ST.HIT ? 24 : 12); r.yaw = f.yaw; r.ngam = null; let y = 0, ep = 1, lx = 0; const co = (f.co || 1) * TAM;
  if (type === E.DOI) return dienDoi(f, e, t, x, z, dt, T, co); if (VAT[type]) return dienVat(f, e, t, x, z, dt, T, co, loai);
  const D = ENEMIES[type], K = D.kieu, bay = type === E.THANGAT; const di = e.ally && f.v > 3.2 ? 'chay' : DI[type] || 'di', walk = () => { if (bay) { troi(r, 'phep_cho', dt / 2.2); lx = Math.min(0.35, f.v * 0.08); } else if (f.v > 0.35) troi(r, di, dt * f.v / (sai(loai, di) * co)); else troi(r, K === 'phep' || K === 'tho' ? 'phep_cho' : 'dung', dt / 2.4, 0.22); };
  if (D.boss) [y, ep, lx] = dienTrum(f, e, t, dt, T, walk);
  else if (st === ST.RISE) { troi(r, 'xac_dung', dt / 1.3); y = -loai.head.cao * co * (1 - out(t)); r.them.push([X.nguc, 1, 0, 0, 0.7 * (1 - sm(t))], [X.co, 1, 0, 0, 0.5 * (1 - sm(t))], [X.donT, 0, 0, 1, 1.1 * Math.sin(t * Math.PI)], [X.donP, 0, 0, 1, -1.1 * Math.sin(t * Math.PI)]); }
  else if (st === ST.WIND) {
    if (K === 'cao') { dang(r, 'cao', 0.02 + 0.18 * out(t * 1.2), 0.1); lx = -0.1 * out(t); }
    else if (K === 'phep' || K === 'tho') { dang(r, 'phep_cho', 0.2 + t * 0.3, 0.2); y = 0.14 * out(t); r.them.push([X.tayP, 0, 0, 1, -0.9 * out(t * 1.5)], [X.nguc, 1, 0, 0, -0.25 * out(t)]); if (K === 'tho') r.them.push([X.tayT, 0, 0, 1, 0.9 * out(t * 1.5)]); }
    else if (K === 'dam' || K === 'nen') dang(r, 'chem_c', 0.02 + 0.13 * out(t * 1.4), 0.12); else dang(r, 'chem', 0.1 + 0.14 * out(t * 1.5), 0.1);
  } else if (st === ST.HIT) {
    if (K === 'cao') { dang(r, 'cao', 0.22 + 0.26 * out(t * 1.4), 0.05); lx = 0.2; }
    else if (K === 'phep' || K === 'tho') { dang(r, 'phep', 0.15 + 0.4 * t, 0.05); y = 0.14; } else if (K === 'dam' || K === 'nen') { dang(r, 'chem_c', 0.2 + 0.16 * out(t * 1.5), 0.05); lx = K === 'nen' ? 0.16 : 0.05; }
    else if (e.ally) dang(r, 'chem_a', 0.25 + 0.7 * t, 0.06); else dang(r, 'chem', 0.24 + 0.16 * out(t * 1.3), 0.05);
  } else if (st === ST.REST) {
    if (K === 'cao') dang(r, 'cao', 0.48 + 0.42 * t, 0.08); else if (K === 'dam' || K === 'nen') dang(r, 'chem_c', 0.36 + 0.42 * t, 0.06); else if (K === 'chem') dang(r, 'chem', 0.4 + 0.35 * t, 0.06); else troi(r, 'dung', dt / 2.4, 0.2);
  } else if (st === ST.STUN) { dang(r, 'dau', 0.15 + 0.75 * t, 0.05); } else walk();
  if (bay && st !== ST.RISE) y += 0.22 + Math.sin(T * 2.6 + f.id) * 0.08;
  // giật lùi khi trúng đòn
  f.gv += (-f.g * 260 - f.gv * 19) * dt; f.g = Math.max(-0.6, Math.min(0.6, f.g + f.gv * dt)); if (Math.abs(f.g) > 0.002) r.them.push([X.nguc, 1, 0, 0, -Math.abs(f.g) * 0.8], [X.lung, 0, 1, 0, f.g * 0.9], [X.co, 1, 0, 0, Math.abs(f.g) * 0.5]);
  r.them.push([X.co, 1, 0, 0, -0.12], [X.dau, 1, 0, 0, -0.12]); if (type !== E.CHUONG) nam(r, loai); if (type === E.LINH || type === E.XUONG || type === E.KHONGDAU) { f.nghi = mix(f.nghi ?? 1, st === ST.MOVE ? 1 : 0, near(dt, 14)); r.them.push([X.banP, 0, 1, 0, (type === E.LINH ? 1.15 : -0.7) * f.nghi]); }
  r.nghieng[0] = Math.sin(r.yaw) * lx; r.nghieng[1] = Math.cos(r.yaw) * lx; r.ep = ep; r.co = co; r.x = x; r.y = y; r.z = z; r.buoc(dt); r.tinh(dt); return y;
}
function dienDoi(f, e, t, x, z, dt, T, co) {
  const r = f.roi, st = e.state; f.vo = (f.vo || f.id) + dt * (st === ST.HIT ? 4 : st === ST.WIND ? 24 : 15); let s = Math.sin(f.vo), d = Math.cos(f.vo - 0.5), up = s * 0.75 + 0.12, gap = Math.max(0, -d) * 0.5 + 0.12, lx = 0.22, y = 1.0 + Math.sin(T * 3 + f.id) * 0.1 - d * 0.05;
  if (st === ST.WIND) { y += 0.5 * out(t); lx = -0.35 * out(t); } else if (st === ST.HIT) { y = mix(1.5, 0.55, Math.sin(cl(t * 1.2) * Math.PI)); up = 0.5; gap = -0.1; lx = 0.75; } else if (st === ST.RISE) y -= 1.6 * (1 - out(t));
  f.gv += (-f.g * 200 - f.gv * 14) * dt; f.g += f.gv * dt; r.them.push([X.tayT, 0, 0, 1, up], [X.cangT, 0, 0, 1, up * 0.35 - gap], [X.banT, 0, 0, 1, -gap * 0.9], [X.tayP, 0, 0, 1, -up], [X.cangP, 0, 0, 1, -up * 0.35 + gap], [X.banP, 0, 0, 1, gap * 0.9], [X.tayT, 0, 1, 0, st === ST.HIT ? 0.7 : 0.1], [X.tayP, 0, 1, 0, st === ST.HIT ? -0.7 : -0.1], [X.dau, 1, 0, 0, -lx * 0.7], [X.hong, 0, 0, 1, f.g]);
  if (r.nen.c.ten !== 'chu_t') r.doi('chu_t', 0.01); r.nghieng[0] = Math.sin(r.yaw) * lx; r.nghieng[1] = Math.cos(r.yaw) * lx; r.co = co; r.x = x; r.y = y; r.z = z; r.buoc(dt); r.tinh(dt); return y;
}
/** Trùm: dáng theo nhóm chiêu (nện, vung trên đầu, ưỡn ngực gầm, nhảy, niệm một tay, giang hai tay, chìm xuống). */
function dienTrum(f, e, t, dt, T, walk) {
  const r = f.roi, s = DANG_SK[e.skill] || '', cao = e.type === E.CHUONG ? 3.2 : 3.4, giang = (k) => r.them.push([X.tayT, 0, 0, 1, 1.05 * k], [X.tayP, 0, 0, 1, -1.05 * k], [X.nguc, 1, 0, 0, -0.22 * k]); let y = 0, ep = 1, lx = 0;
  if (e.state === ST.RISE) { dang(r, 'ran', cl(t * 1.1 - 0.1), 0.2); y = -cao * (1 - out(t)); }
  else if (e.state === ST.WIND) {
    if (s === 'nen') { dang(r, 'chem_c', 0.02 + 0.15 * out(t * 1.2), 0.16); lx = -0.1 * out(t); } else if (s === 'nang') dang(r, 'nang', 0.42 + 0.13 * out(t * 1.1), 0.2); else if (s === 'ran') dang(r, 'ran', 0.4 * out(t), 0.18); else if (s === 'nhay') dang(r, 'nhay', 0.02 + 0.32 * sm(t), 0.14);
    else if (s === 'phep') { dang(r, 'phep_cho', 0.2 + 0.2 * t, 0.16); r.them.push([X.tayP, 0, 0, 1, -0.8 * out(t * 1.4)]); } else if (s === 'giang') { dang(r, 'phep_cho', 0.2 + 0.2 * t, 0.18); giang(out(t * 1.3)); } else { dang(r, 'nhay', 0.02 + 0.2 * sm(t), 0.12); y = -cao * sm((t - 0.35) / 0.65); }
  } else if (e.state === ST.HIT) {
    if (s === 'nen') { const p = e.skill === 13 ? (t * 3.1) % 1 : t; dang(r, 'chem_c', 0.2 + 0.17 * out(p * 1.8), 0.05); lx = 0.18; } else if (s === 'nang') { const p = (t * 3) % 1; dang(r, 'nang', 0.57 + 0.1 * out(p * 3) - 0.09 * sm((p - 0.55) * 2.2), 0.06); }
    else if (s === 'ran') { dang(r, 'ran', 0.42 + 0.2 * t, 0.1); r.them.push([X.nguc, 0, 1, 0, Math.sin(T * 26) * 0.05]); } else if (s === 'nhay') { y = Math.sin(t * Math.PI) * 3.6; if (t < 0.72) dang(r, 'bay', t * 0.4, 0.12); else dang(r, 'dap', 0.02 + (t - 0.72) * 0.3, 0.07); lx = t < 0.5 ? -0.1 : 0.2; }
    else if (s === 'phep') dang(r, 'phep', 0.15 + 0.4 * ((t * 3) % 1), 0.07); else if (s === 'giang') { dang(r, 'phep_cho', 0.4 + 0.3 * t, 0.1); giang(1 + 0.12 * Math.sin(T * 14)); }
  } else if (e.state === ST.REST) { if (s === 'nhay') dang(r, 'dap', 0.1 + 0.75 * t, 0.08); else if (s === 'nang') dang(r, 'nang', 0.67 + 0.3 * t, 0.12); else if (s === 'nen') dang(r, 'chem_c', 0.37 + 0.45 * t, 0.08); else troi(r, 'dung', dt / 2.4, 0.25); }
  else walk(); return [y, ep, lx];
}
/** Xác: ngã theo hướng bị đánh rồi tan thành tro. */
export function dienXac(c, dt) { if (VAT[c.type]) { xacVat(c, dt); return; } const r = c.roi; r.them.length = 0; if (c.type === E.DOI) { r.them.push([X.tayT, 0, 0, 1, 1.1], [X.tayP, 0, 0, 1, -1.1], [X.cangT, 0, 0, 1, 0.8], [X.cangP, 0, 0, 1, -0.8]); r.nghieng[0] = c.vx * 0.12 + c.spin * c.t * 3; r.nghieng[1] = c.vz * 0.12; } else { if (r.nen.c.ten !== 'chet') r.doi('chet', 0.09, 0.12); r.nen.u = Math.min(0.98, r.nen.u + dt / (ENEMIES[c.type].boss ? 2.4 : 1.25)); } r.x = c.x; r.y = c.y; r.z = c.z; r.buoc(dt); r.tinh(dt); }
