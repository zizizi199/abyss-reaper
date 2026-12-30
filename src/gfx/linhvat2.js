// Hình 3D của năm huyền thoại: thánh kiếm (Đại Kiếm Phán Quyết), lõi bão (Bão Từ Băng Giá), Tử Thần và hồn binh (Đạo Quân Tử Thần, Kinh Gọi Hồn), thiên thạch (Thiên Thạch Băng Hỏa), bầy quạ (Bầy Quạ Huyết Lôi). Dựng bằng khối trong mã, không tải tệp nào.
import * as THREE from 'three';
import { at } from './arena.js';
import { F } from './fx.js';
import { K, M } from './phep.js';
import { TOWARD, YAW } from './toon.js';
import { DAC, VANG, SANG, VAI, LUA, XUONG, TOI, BANG, NHAM, Nan, Kho3, MT, V3, box, cau, dat, dauLau, lat, non, ong, phang } from './linhvat.js';

const PI = Math.PI, TAU = PI * 2, cl = (t) => Math.min(1, Math.max(0, t)), ra = (t) => 1 - (1 - cl(t)) ** 3, vao = (t) => cl(t) ** 3, sm = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, lech = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const mu = { muot: 1 }, ng = (i, k = 0.618) => (i * k) % 1, m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), v1 = V3(), v2 = V3(), v3 = V3(), KHONG = new THREE.Matrix4().makeScale(0, 0, 0);

/** Khối nối các lát ngang [y, rộng, dày], tiết diện là đa giác hinh (x, z). */
function loft(L, hinh) {
  const n = hinh.length, P = [], I = []; for (const [y, w, t] of L) for (const [x, z] of hinh) P.push(x * w, y, z * t); for (let i = 0; i < L.length - 1; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n; I.push(a, a + n, b, b, a + n, b + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g;
}
/** Tinh thể sáu cạnh nhọn hai đầu, chân ở gốc toạ độ khi goc = 1. */
const tinh = (r, h, goc = 0) => { const g = new THREE.CylinderGeometry(r, r * 0.82, h * 0.55, 6, 1, true).translate(0, h * 0.275, 0), a = new THREE.ConeGeometry(r, h * 0.45, 6, 1, true).translate(0, h * 0.775, 0), P = [], t = (q) => { q = q.toNonIndexed(); P.push(...q.attributes.position.array); }; t(g); t(a); if (!goc) t(new THREE.ConeGeometry(r * 0.82, h * 0.3, 6, 1, true).rotateX(PI).translate(0, -h * 0.15, 0)); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return o; };
/** Tảng đá sần sùi. */
const da = (r, min, s) => { const g = new THREE.IcosahedronGeometry(r, min), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, k = 1 + 0.20 * Math.sin(x * 5.1 + s) * Math.cos(y * 4.3 - s * 1.7) + 0.14 * Math.sin(z * 8.3 + x * 3.1 + s * 2.3); p.setXYZ(i, x * r * k, y * r * k, z * r * k); } return g; };

// ---- thánh kiếm. Mũi ở gốc toạ độ, chuôi hướng lên +y. Khúc: kiếm lớn, bốn kiếm con, bảy phiến đá. ----
const THOI = [[1, 0], [0.62, 0.62], [0.24, 0.86], [0.14, 0.40], [-0.14, 0.40], [-0.24, 0.86], [-0.62, 0.62], [-1, 0], [-0.62, -0.62], [-0.24, -0.86], [-0.14, -0.40], [0.14, -0.40], [0.24, -0.86], [0.62, -0.62]], TRAM = [[1, 0], [0, 1], [-1, 0], [0, -1]];
function hinhKiem() {
  const A = new Nan(), T = '#b9c3e2', VG = '#e8a934', a = (g, c, m, v, o) => A.add(0, g, c, m, v, o);
  a(loft([[0, 0.001, 0.001], [0.30, 0.17, 0.05], [0.72, 0.30, 0.085], [1.30, 0.335, 0.10], [2.50, 0.36, 0.115], [2.95, 0.40, 0.12], [3.12, 0.56, 0.12], [3.24, 0.40, 0.12], [3.42, 0.30, 0.12]], THOI), T, null, VANG);
  for (const s of [-1, 1]) for (const [x, w] of [[0.305, 0.030]]) a(loft([[0.70, 0.02, 0.02], [0.9, w, 0.030], [2.8, w, 0.036], [2.95, 0.01, 0.01]], TRAM), '#ffcf66', at(s * x, 0, 0), SANG); // hai mép lưỡi rực sáng
  for (const s of [-1, 1]) { a(box(0.085, 2.05, 0.012), '#ff7a18', at(0, 1.90, s * 0.052), SANG); for (let i = 0; i < 6; i++) { const y = 1.02 + i * 0.34; a(box(0.17, 0.028, 0.014), '#ffe9a0', at(0, y, s * 0.098, 0, 0, i % 2 ? 0.6 : -0.6), SANG); a(new THREE.OctahedronGeometry(0.052), '#fff3c8', at(0, y + 0.14, s * 0.095), SANG); } }
  for (const s of [-1, 1]) { // chắn tay: cánh thiên thần bằng vàng, mỗi bên năm lông
    a(ong([[0, 3.50, 0], [s * 0.45, 3.42, 0], [s * 0.92, 3.52, 0], [s * 1.22, 3.86, 0]], 0.13, 0.02, 10, 7), VG, null, VANG, mu);
    for (let i = 0; i < 5; i++) { const l = 0.95 - i * 0.12, g = -s * (0.42 + i * 0.27); a(loft([[0, 0.05, 0.03], [l * 0.35, 0.085, 0.035], [l * 0.8, 0.06, 0.025], [l, 0.002, 0.002]], TRAM), i % 2 ? '#fff2cf' : VG, at(s * (0.98 - i * 0.17), 3.50 + 0.02 * i, 0.01 * i, 0, 0, g), VANG); }
    a(ong([[s * 0.16, 3.40, 0], [s * 0.36, 3.14, 0.02], [s * 0.60, 2.96, 0]], 0.075, 0.006, 7, 6), VG, null, VANG, mu);
  }
  for (const s of [-1, 1]) { a(new THREE.TorusGeometry(0.185, 0.045, 6, 18), VG, at(0, 3.50, s * 0.12), VANG, mu); a(new THREE.OctahedronGeometry(0.155, 1).scale(1, 1.15, 0.5), '#ff5a1e', at(0, 3.50, s * 0.14), SANG); }
  a(new THREE.CylinderGeometry(0.085, 0.10, 0.86, 9), '#3a1230', at(0, 4.02, 0), DAC, mu); for (let i = 0; i < 6; i++) a(new THREE.TorusGeometry(0.10, 0.022, 5, 10).rotateX(PI / 2 + 0.25), VG, at(0, 3.68 + i * 0.135, 0), VANG, mu); a(cau(0.15, 10), VG, at(0, 4.52, 0), VANG, mu); a(new THREE.OctahedronGeometry(0.10).scale(1, 1.7, 1), '#ffb03a', at(0, 4.74, 0), SANG);
  for (let b = 1; b < 5; b++) { const q = (g, c, m, v, o) => A.add(b, g, c, m, v, o); q(loft([[0, 0.001, 0.001], [0.22, 0.10, 0.03], [1.25, 0.13, 0.045], [1.36, 0.10, 0.045]], TRAM), T, null, VANG); q(box(0.035, 0.85, 0.075), '#ff9a2e', at(0, 0.80, 0), SANG); q(ong([[-0.36, 1.52, 0], [-0.14, 1.38, 0], [0.14, 1.38, 0], [0.36, 1.52, 0]], 0.05, 0.03, 7, 5), VG, null, VANG, mu); q(new THREE.CylinderGeometry(0.035, 0.04, 0.34, 6), '#3a1230', at(0, 1.57, 0), DAC); q(cau(0.065, 6), VG, at(0, 1.78, 0), VANG, mu); }
  for (let b = 5; b < 12; b++) { const w = 0.34 + 0.16 * ng(b), h = 0.72 + 0.4 * ng(b, 0.37); A.add(b, phang([[-w, 0], [-w * 0.8, h * 0.6], [-w * 0.15, h], [w * 0.7, h * 0.78], [w, 0.1]], 0.20, 0.03), '#4b4166', at(0, 0, -0.1), DAC); A.add(b, box(w * 1.1, 0.035, 0.27), '#ffab3a', at(0, h * 0.32, 0, 0, 0, 0.35 - 0.5 * ng(b)), SANG); }
  return A.geo();
}

// ---- lõi bão. Khúc 0–13: băng nhận bay quanh; 14, 15: hai vành từ trường. ----
const BN = 14;
function hinhBao() {
  const A = new Nan(); for (let b = 0; b < BN; b++) { A.add(b, tinh(0.135, 0.62), '#9fe4ff', at(0, -0.06, 0), BANG); for (let i = 0; i < 3; i++) { const g = i / 3 * TAU + 0.4; A.add(b, tinh(0.06, 0.34), '#d8f6ff', at(Math.sin(g) * 0.11, -0.04, Math.cos(g) * 0.11, g, 0.75), BANG); } A.add(b, new THREE.OctahedronGeometry(0.075), '#7dd0ff', at(0, 0.02, 0), SANG); }
  for (const [b, r, n, gay] of [[BN, 1, 4, 0.30], [BN + 1, 0.70, 3, 0.55]]) for (let i = 0; i < n; i++) {
    const cung = TAU / n - gay, g0 = i * TAU / n; A.add(b, new THREE.TorusGeometry(r, 0.030, 6, 18, cung).rotateX(PI / 2).rotateY(-g0), '#5a86c8', null, VANG, mu); A.add(b, new THREE.TorusGeometry(r - 0.055, 0.011, 4, 18, cung).rotateX(PI / 2).rotateY(-g0), '#7fe6ff', null, SANG, mu);
    for (let j = 0; j < 5; j++) { const a = g0 + cung * (j + 0.5) / 5, x = Math.cos(a), z = Math.sin(a), l = (j % 2 ? 0.17 : 0.28) * (b === BN ? 1 : 0.8); A.add(b, tinh(0.036, l, 1), '#bdf0ff', m1.clone().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), V3(x * 0.95, 0.32, z * 0.95).normalize())).setPosition(x * r, 0.015, z * r), BANG); } for (const e of [0, cung]) { const a = g0 + e; A.add(b, new THREE.OctahedronGeometry(0.058), '#c8f4ff', at(Math.cos(a) * r, 0, Math.sin(a) * r), SANG); }
  } return A.geo();
}
/** Rừng tinh thể trồi lên lúc nổ băng: 5 cụm trong, 10 cụm ngoài. */
const NT = 15;
function hinhTru() { const A = new Nan(); for (let b = 0; b < NT; b++) for (let i = 0; i < 5; i++) { const g = i * 2.4 + b, d = i ? 0.17 : 0, h = i ? 0.55 + 0.35 * ng(i + b) : 1.55; A.add(b, tinh(i ? 0.10 : 0.19, h, 1), i % 2 ? '#d5f5ff' : '#7fd4ff', at(Math.sin(g) * d, -0.05, Math.cos(g) * d, g, i ? 0.42 : 0.05), BANG); } return A.geo(); }

// ---- Tử Thần đồng minh. Khúc: áo choàng và thân, đầu, lưỡi hái với hai tay. Nhìn về +z. Cố ý không có vàng, sừng hay hào quang để khỏi lẫn với Susano'o. ----
const BAC_ = '#c3d6d2', NGA = '#fbf3da', NGOC = '#19c9b0', VAN = '#f0b93c';
function hinhThan() {
  const A = new Nan(), a = (b, g, c, m, v, o) => A.add(b, g, c, m, v, o), ao = (y0, y1) => ({ muot: 1, uv: (x, y) => [cl((y0 - y) / (y0 - y1)), 0] });
  a(0, new THREE.LatheGeometry([[0.14, 1.62], [0.34, 1.50], [0.40, 1.20], [0.36, 0.95], [0.46, 0.55], [0.66, 0.12], [0.92, -0.22]].map((p) => new THREE.Vector2(...p)), 22).scale(1, 1, 0.80), '#0e7f80', null, VAI, ao(1.62, -0.35)); a(0, new THREE.LatheGeometry([[0.20, 1.56], [0.52, 1.40], [0.66, 1.12], [0.74, 0.72]].map((p) => new THREE.Vector2(...p)), 18, PI * 0.72, PI * 1.56).scale(1, 1, 0.86), '#083f4c', null, VAI, ao(1.9, 0.35));
  for (const s of [-1, 1]) { a(0, lat([[-0.20, 0, 0.16, 0.10], [0, 0.03, 0.25, 0.15], [0.20, 0, 0.15, 0.09]], 10), NGA, at(s * 0.50, 1.46, 0, 0, 0, -s * 0.35), XUONG, mu); for (let i = 0; i < 3; i++) a(0, ong([[s * (0.42 + i * 0.11), 1.53 - i * 0.05, (i - 1) * 0.10], [s * (0.52 + i * 0.15), 1.78 - i * 0.07, (i - 1) * 0.15], [s * (0.72 + i * 0.13), 1.95 - i * 0.12, (i - 1) * 0.20]], 0.06, 0.004, 6, 5), i === 1 ? BAC_ : NGA, null, i === 1 ? VANG : XUONG, mu); }
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) a(0, ong([[0, 1.36 - i * 0.12, 0.33], [s * 0.17, 1.38 - i * 0.12, 0.36], [s * 0.29, 1.30 - i * 0.12, 0.24]], 0.034, 0.018, 6, 5), NGA, null, XUONG, mu); a(0, box(0.05, 0.50, 0.05), NGA, at(0, 1.18, 0.34), XUONG); a(0, new THREE.OctahedronGeometry(0.10).scale(1, 1.3, 0.7), '#8dfff0', at(0, 1.44, 0.39), SANG); a(0, new THREE.TorusGeometry(0.385, 0.045, 6, 20).rotateX(PI / 2).scale(1, 1, 0.82), BAC_, at(0, 0.90, 0), VANG, mu); a(0, phang([[-0.10, 0], [0.10, 0], [0.07, -0.62], [0, -0.78], [-0.07, -0.62]], 0.03), BAC_, at(0, 0.90, 0.33, 0, 0.10), VANG);
  for (let i = 0; i < 7; i++) { const g = PI + (i - 3) * 0.34, l = 0.8 + 0.3 * ng(i); a(0, ong([[Math.sin(g) * 0.34, 1.25, Math.cos(g) * 0.30], [Math.sin(g) * 0.75, 0.95, Math.cos(g) * 0.75], [Math.sin(g) * 1.05, 0.95 + l * 0.2, Math.cos(g) * 1.1], [Math.sin(g) * 1.25, 1.15 + l * 0.5, Math.cos(g) * 1.35]], 0.22, 0.01, 9, 5), i % 2 ? NGOC : '#0c8f9a', null, LUA, { muot: 1, pha: i * 1.3 }); }
  // đầu: sọ, mũ trùm hở mặt, vương miện xương
  dauLau(A, 1, 1, new THREE.Matrix4().makeScale(0.50, 0.50, 0.50).setPosition(0, 0.02, 0.03), '#6dffe8', NGA); const mt = new THREE.SphereGeometry(0.40, 18, 11, PI * 0.5 + 0.66, TAU - 1.32, 0, PI * 0.80); a(1, mt.clone().scale(1, 1.12, 1.05), '#0a3946', at(0, 0.06, -0.05), DAC, mu); a(1, ong([[-0.24, -0.24, 0.24], [-0.33, 0.04, 0.24], [-0.23, 0.36, 0.20], [0, 0.50, 0.17], [0.23, 0.36, 0.20], [0.33, 0.04, 0.24], [0.24, -0.24, 0.24]], 0.045, 0.045, 16, 6), BAC_, null, VANG, mu);
  a(1, ong([[0, 0.34, 0.02], [0, 0.62, -0.10], [0, 0.78, -0.34], [0, 0.70, -0.62]], 0.24, 0.012, 9, 8), '#0a3946', null, DAC, mu); for (const s of [-1, 1]) a(1, ong([[s * 0.30, -0.10, -0.05], [s * 0.38, -0.36, -0.10], [s * 0.30, -0.62, -0.16]], 0.10, 0.02, 7, 6, 1), '#0a3946', null, DAC, mu); // chóp mũ trùm rũ về sau, hai tà vải bên má
  // lưỡi hái: cán xương, lưỡi trăng khuyết lớn, hai bàn tay
  const c = (g, m0, m, v, o) => a(2, g, m0, m, v, o); c(ong([[0.62, -1.05, 0.10], [0.50, -0.30, 0.16], [0.56, 0.60, 0.12], [0.44, 1.55, 0.10]], 0.050, 0.050, 14, 7), '#2b3350', null, DAC, mu); for (const y of [-0.75, 0.05, 0.75, 1.30]) c(new THREE.TorusGeometry(0.06, 0.024, 5, 10).rotateX(PI / 2), BAC_, at(0.52, y, 0.13), VANG, mu);
  const L = [], n = 14; for (let i = 0; i <= n; i++) { const u = i / n, g = 0.25 + u * 2.15, R = 1.45; L.push([0.42 - Math.sin(g) * R + 0.36, 0.55 + Math.cos(g) * R - 0.42]); } for (let i = n; i >= 0; i--) { const u = i / n, g = 0.25 + u * 2.15, R = 1.45 - 0.44 * Math.sin(Math.min(1, (1 - u) * 1.15 + 0.02) * PI * 0.62); L.push([0.42 - Math.sin(g) * R + 0.36, 0.55 + Math.cos(g) * R - 0.42]); }
  c(phang(L, 0.05, 0.014), '#e9fff9', at(0, 0, 0.08), VANG); c(ong(L.slice(0, n + 1).filter((_, i) => i % 2 === 0).map(([x, y]) => [x, y, 0.105]), 0.030, 0.012, 20, 5), '#4dffe0', null, SANG, mu); c(new THREE.OctahedronGeometry(0.13).scale(1, 1.3, 0.8), '#6dffe8', at(0.44, 1.55, 0.11), SANG); c(ong([[0.46, 1.50, 0.10], [0.72, 1.72, 0.10], [1.02, 1.70, 0.10]], 0.075, 0.005, 7, 6), BAC_, null, VANG, mu); c(ong([[0.62, -1.02, 0.10], [0.80, -1.18, 0.10], [0.84, -1.42, 0.10]], 0.06, 0.004, 6, 5), '#e9fff9', null, VANG, mu);
  for (const [P, y] of [[[[-0.52, 0.42, -0.42], [-0.40, 0.02, -0.05], [0.10, -0.18, 0.22], [0.48, -0.16, 0.18]], -0.16], [[[0.54, 0.42, -0.42], [0.82, 0.16, -0.10], [0.72, 0.34, 0.14], [0.55, 0.42, 0.16]], 0.42]]) { c(ong(P, 0.105, 0.045, 9, 7), '#0f8f8c', null, DAC, mu); c(cau(0.085, 7).scale(1, 0.85, 1), NGA, at(0.53, y, 0.16), XUONG, mu); for (let i = 0; i < 3; i++) c(ong([[0.47, y + 0.05 - i * 0.05, 0.20], [0.55, y + 0.05 - i * 0.05, 0.26], [0.63, y + 0.05 - i * 0.05, 0.18]], 0.022, 0.014, 5, 4), NGA, null, XUONG, mu); }
  return A.geo();
}
/** Hồn binh: tử thần con, sọ trong mũ trùm, áo choàng rách, hái nhỏ. Khúc: thân, tay hái. */
function hinhBinh() {
  const A = new Nan(), a = (b, g, c, m, v, o) => A.add(b, g, c, m, v, o), V = (g, c, y0, y1) => a(0, g, c, null, VAI, { muot: 1, uv: (x, y) => [cl((y0 - y) / (y0 - y1)), 0] }); dauLau(A, 0, 0, new THREE.Matrix4().makeScale(0.37, 0.37, 0.37).setPosition(0, 1.12, 0.05), '#6dffe8', NGA);
  a(0, new THREE.SphereGeometry(0.29, 14, 9, PI * 0.5 + 0.70, TAU - 1.40, 0, PI * 0.80).scale(1, 1.12, 1.05), '#0b5560', at(0, 1.16, -0.02), DAC, mu); a(0, ong([[0, 1.38, 0], [0, 1.58, -0.10], [0, 1.64, -0.30]], 0.15, 0.01, 7, 7), '#0b5560', null, DAC, mu);
  V(new THREE.LatheGeometry([[0.10, 0.98], [0.26, 0.90], [0.27, 0.66], [0.34, 0.34], [0.48, 0.02]].map((p) => new THREE.Vector2(...p)), 16).scale(1, 1, 0.85), '#0e7f80', 0.98, -0.06); for (let i = 0; i < 2; i++) for (const s of [-1, 1]) a(0, ong([[0, 0.84 - i * 0.10, 0.22], [s * 0.12, 0.85 - i * 0.10, 0.23], [s * 0.19, 0.79 - i * 0.10, 0.15]], 0.024, 0.012, 5, 4), NGA, null, XUONG, mu);
  a(1, ong([[0, 0, 0], [0.08, -0.16, 0.08], [0.03, -0.20, 0.30]], 0.080, 0.045, 7, 6), '#0b5560', null, DAC, mu); a(1, cau(0.06, 7), NGA, at(0.03, -0.20, 0.32), XUONG, mu); a(1, ong([[0.05, -0.62, 0.34], [0.03, 0, 0.34], [0.03, 0.62, 0.34]], 0.030, 0.026, 8, 6), '#2b3350', null, DAC, mu);
  const L = [], n = 8; for (let i = 0; i <= n; i++) { const g = 0.2 + i / n * 1.9; L.push([0.10 - Math.sin(g) * 0.56, 0.08 + Math.cos(g) * 0.56]); } for (let i = n; i >= 0; i--) { const u = i / n, g = 0.2 + u * 1.9, R = 0.56 - 0.17 * Math.sin(Math.min(1, (1 - u) * 1.15 + 0.02) * PI * 0.62); L.push([0.10 - Math.sin(g) * R, 0.08 + Math.cos(g) * R]); } a(1, phang(L, 0.03, 0.008), '#e9fff9', at(0, 0, 0.32), VANG); a(1, ong(L.slice(0, n + 1).map(([x, y]) => [x, y, 0.335]), 0.018, 0.006, 12, 4), '#4dffe0', null, SANG, mu); return A.geo();
}

// ---- thiên thạch. Khúc: khối chính, sáu mảnh văng, tám mũi trồi quanh hố. ----
function hinhThach(bang) {
  const A = new Nan(), a = (b, g, c, m, v, o) => A.add(b, g, c, m, v, o);
  if (bang) { a(0, da(0.44, 1, 2), '#5fc4ff', null, BANG); for (let i = 0; i < 13; i++) { const y = 1 - (i + 0.5) / 13 * 2, g = i * 2.4, r = Math.sqrt(1 - y * y), d = V3(Math.sin(g) * r, y, Math.cos(g) * r); a(0, tinh(0.13 + 0.05 * ng(i), 0.62 + 0.42 * ng(i, 0.37), 1), i % 2 ? '#d8f6ff' : '#86d8ff', new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d)).setPosition(d.x * 0.28, d.y * 0.28, d.z * 0.28), BANG); } a(0, cau(0.30, 8), '#aef0ff', null, SANG, mu); }
  else { a(0, da(0.66, 3, 1.3), '#4a2a26', null, NHAM); for (let i = 0; i < 6; i++) { const g = i * 1.05, y = -0.2 + 0.5 * ng(i); a(0, da(0.24, 1, i), '#5a322a', at(Math.sin(g) * 0.55, y, Math.cos(g) * 0.55), NHAM); } }
  for (let i = 0; i < 12; i++) { const g = i / 12 * TAU, l = 2.2 + 1.7 * ng(i), k = i % 2 ? 0.40 : 0.20, n = i % 3 ? 0.17 : 0.24; a(0, ong([[Math.sin(g) * 0.50, 0.28, Math.cos(g) * 0.50], [Math.sin(g) * 0.56, 0.85, Math.cos(g) * 0.56], [Math.sin(g) * k, 1.65, Math.cos(g) * k], [Math.sin(g) * 0.08, l + 0.6, Math.cos(g) * 0.08]], n, 0.008, 9, 5), bang ? (i % 2 ? '#2f9dff' : '#8fe4ff') : i % 2 ? '#ff4a0a' : '#ffa21e', null, LUA, { muot: 1, pha: i * 1.7 }); }
  for (let b = 1; b < 7; b++) a(b, bang ? tinh(0.13, 0.5) : da(0.24, 1, b * 1.7), bang ? '#a8e8ff' : '#4a2a26', null, bang ? BANG : NHAM); for (let b = 7; b < 15; b++) { if (bang) for (let i = 0; i < 3; i++) a(b, tinh(i ? 0.10 : 0.17, i ? 0.62 : 1.25, 1), i ? '#d8f6ff' : '#7fd4ff', at((i - 1) * 0.15 * (i ? 1 : 0), 0, i ? 0.06 : 0, i * 2.1, i ? 0.4 : 0), BANG); else { a(b, loft([[0, 0.30, 0.22], [0.35, 0.24, 0.18], [0.72, 0.11, 0.10], [0.98, 0.002, 0.002]], [[1, 0.2], [0.4, 1], [-0.6, 0.8], [-1, -0.1], [-0.3, -1], [0.7, -0.7]]), '#3f2422', null, NHAM); } } return A.geo();
}

// ---- bầy quạ. Mỗi con ba khúc: thân, cánh trái, cánh phải. Con đầu là Quạ Chúa. ----
const NQ = 9;
function hinhQua() {
  const A = new Nan(), DEN = '#120710', DO = '#ff2348', CANH = [[0, 0.10], [0.30, 0.24], [0.62, 0.28], [0.98, 0.16], [1.30, -0.06], [1.10, -0.10], [1.14, -0.30], [0.90, -0.24], [0.90, -0.46], [0.66, -0.34], [0.62, -0.54], [0.42, -0.38], [0.34, -0.52], [0.18, -0.34], [0, -0.26]];
  for (let q = 0; q < NQ; q++) { const b = q * 3, to = !q, a = (k, g, c, m, v, o) => A.add(b + k, g, c, m, v, o); a(0, lat([[-0.42, 0.02, 0.03, 0.02], [-0.22, 0, 0.12, 0.10], [0.05, 0, 0.165, 0.15], [0.26, 0.05, 0.11, 0.11], [0.38, 0.12, 0.105, 0.105], [0.50, 0.12, 0.05, 0.05]], to ? 12 : 8, 1), DEN, null, DAC, mu); a(0, lat([[0.46, 0.115, 0.045, 0.045], [0.60, 0.09, 0.025, 0.025], [0.70, 0.05, 0.006, 0.006]], 7, 1), to ? VAN : '#6a4a52', null, VANG, mu);
    for (const s of [-1, 1]) { a(0, new THREE.OctahedronGeometry(to ? 0.036 : 0.040), '#ffd24a', at(s * 0.078, 0.155, 0.43), SANG); a(0, phang([[0, 0], [s * 0.05, -0.38], [s * 0.15, -0.46], [s * 0.13, 0]], 0.016).rotateX(PI / 2), DEN, at(s * 0.02, 0.02, -0.30, 0, 0.06), DAC); const k = s > 0 ? 1 : 2; a(k, phang(CANH.map(([x, y]) => [s * x, y]), 0.026).rotateX(-PI / 2).scale(1, 1, -1), DEN, null, DAC); for (const [x0, y0, x1, y1] of [[0.42, 0.13, 1.20, -0.05], [0.30, -0.10, 0.86, -0.36]]) { const l = Math.hypot(x1 - x0, y1 - y0); a(k, loft([[0, 0.004, 0.006], [l * 0.6, 0.018, 0.008], [l, 0.001, 0.001]], TRAM), DO, at(s * x0, 0.024, -y0, Math.atan2(s * (x1 - x0), -(y1 - y0)), PI / 2, 0), SANG); } }
    if (to) { for (const s of [-1, 1]) A.add(b, ong([[s * 0.05, 0.20, 0.34], [s * 0.13, 0.36, 0.28], [s * 0.10, 0.50, 0.36]], 0.030, 0.003, 6, 5), VAN, null, VANG, mu); a(0, new THREE.OctahedronGeometry(0.040), '#ff2348', at(0, 0.225, 0.42), SANG); for (let i = 0; i < 5; i++) a(0, ong([[(i - 2) * 0.05, 0, -0.35], [(i - 2) * 0.12, 0.02, -0.72], [(i - 2) * 0.17, 0.10, -1.15]], 0.09, 0.004, 7, 5), i % 2 ? '#ff2348' : '#8a0f3a', null, LUA, { muot: 1, pha: i * 1.4 }); }
  } return A.geo();
}

export class LinhVat2 {
  constructor(scene, phep, vet, view) {
    this.phep = phep; this.vet = vet; const k = (f, n, h, p, m) => new Kho3(scene, view, f, n, h, p, false, m); Object.assign(this, { kiem_: k(hinhKiem, 12, '#ff9a2e', '#fff0c0', 0.85), bao_: k(hinhBao, BN + 2, '#3fa8ff', '#d8f8ff', 0.8), tru_: k(hinhTru, NT, '#3fa8ff', '#e8fcff', 1), than_: k(hinhThan, 3, '#12c8b0', '#c8fff2', 0.85), binh_: k(hinhBinh, 2, '#12c8b0', '#c8fff2', 0.62), lua_: k(() => hinhThach(false), 15, '#ff5a14', '#ffd060', 0.8), bang_: k(() => hinhThach(true), 15, '#3fa8ff', '#e0faff', 0.8), qua_: k(hinhQua, NQ * 3, '#c8123a', '#ff9a90', 0.8) });
    this.kho = [this.kiem_, this.bao_, this.tru_, this.than_, this.binh_, this.lua_, this.bang_, this.qua_]; this.xoa();
  }
  xoa() { this.kiem = []; this.quet = []; this.tru = []; this.thach = []; }
  lamNong() { for (const k of this.kho) if (!k.L.length) k.L.push(k.tao()); }
  begin() { for (const k of this.kho) k.begin(); }
  end() { for (const k of this.kho) k.end(this.phep.nhe); }
  step(T, dt) { this.kiem = this.kiem.filter((o) => this.veKiem(o, T, o.t += dt)); this.quet = this.quet.filter((o) => this.veQuet(o, o.t += dt)); this.tru = this.tru.filter((o) => this.veTru(o, o.t += dt)); this.thach = this.thach.filter((o) => this.veThach(o, T, o.t += dt)); }

  // ---- thánh kiếm ----
  giangKiem(x, z, r, cho) { if (this.kiem.length < 6) this.kiem.push({ x, z, r, cho, t: 0, g: ng(x * 3.1 + z) * TAU }); }
  veKiem(o, T, t) {
    const { x, z, r, cho } = o, het = cho + 1.05; if (t > het) return false; const len = Math.max(0, cho - 0.42), roi = 0.13; if (t < len) return true; const k = this.kiem_.lay(cl((t - cho - 0.55) / 0.5), Math.min(1, (t - len) * 9), t < cho ? 1 : 0.35), B = k.B, co = r * 0.40, u = cl((t - cho + roi) / roi), treo = 6.2 + 0.25 * Math.sin((t - len) * 9), y = u < 1 ? mix(treo, 0, vao(u)) : -0.42 * ra((t - cho) * 11), rung = t > cho && t < cho + 0.22 ? 0.05 * Math.sin(t * 95) * (1 - (t - cho) / 0.22) : 0;
    dat(B, 0, MT(m1, x, y, z, YAW + (1 - ra((t - len) / 0.4)) * 5, 0.05 + rung, 0.07 + rung, co));
    for (let i = 0; i < 4; i++) { const g = o.g + i / 4 * TAU + PI / 4, tc = cho + 0.05 + i * 0.045, w = cl((t - tc + 0.12) / 0.12), d = r * 0.78, bx = x + Math.sin(g) * d, bz = z + Math.cos(g) * d; if (t < len + 0.1) dat(B, 1 + i, KHONG); else { const h = w < 1 ? mix(4.6, 0, vao(w)) : -0.22 * r * 0.4; v1.set(-Math.sin(g) * 0.42, 1, -Math.cos(g) * 0.42).negate(); dat(B, 1 + i, MT(m1, bx + Math.sin(g) * h * 0.30, h, bz + Math.cos(g) * h * 0.30, g, 0.30, 0, co * 1.05)); } }
    for (let i = 0; i < 7; i++) { const g = o.g + i / 7 * TAU, e = ra((t - cho) * 7) * (1 - sm((t - cho - 0.62) / 0.4)), d = r * (0.24 + 0.16 * (i % 2)); dat(B, 5 + i, t < cho ? KHONG : MT(m1, x + Math.sin(g) * d, -0.65 * (1 - e), z + Math.cos(g) * d, g, 0.55 + 0.25 * ng(i), (ng(i, 0.37) - 0.5) * 0.7, r * 0.36)); } return true;
  }
  /** Nhát chém tròn: chính thanh thánh kiếm quét một vòng quanh người. */
  quetKiem(h, a, r) { this.quet.push({ h, a, r, s: (this.dao = -(this.dao || 1)), t: 0 }); }
  veQuet(o, t) { const D = 0.40; if (t > D + 0.12) return false; const k = this.kiem_.lay(cl((t - D + 0.05) / 0.17), Math.min(1, t * 14), 1), g = o.a - o.s * PI * 0.9 + o.s * TAU * 1.08 * sm(t / D), dx = Math.sin(g), dz = Math.cos(g), s = (o.r - 0.35) / 4.8; v2.set(-dx, 0, -dz); v1.set(dz, 0, -dx); v3.crossVectors(v1, v2); m1.makeBasis(v1.multiplyScalar(s * 1.25), v2.multiplyScalar(s), v3.multiplyScalar(s * 1.25)).setPosition(o.h.x + dx * o.r, 0.95, o.h.z + dz * o.r); dat(k.B, 0, m1); for (let i = 1; i < 12; i++) dat(k.B, i, KHONG); if (Math.random() < 0.7) this.phep.parts.add({ x: o.h.x + dx * o.r * 0.8, y: 0.95, z: o.h.z + dz * o.r * 0.8, vx: dz * o.s * 3, vz: -dx * o.s * 3, vy: 1.2, g: 1, life: 0.5, size: 0.1, col: M.thanh, stretch: 1.8 }); return true; }

  // ---- bão từ băng giá ----
  bao(h, n, R, goc, T) {
    const k = this.bao_.lay(0, 1, 0.4), B = k.B, x = h.x, z = h.z; for (let i = 0; i < BN; i++) { if (i >= n) { dat(B, i, KHONG); continue; } const a = goc + i / n * TAU, y = 0.92 + 0.16 * Math.sin(T * 3.4 + i * 1.9); dat(B, i, MT(m1, x + Math.sin(a) * R, y, z + Math.cos(a) * R, a + PI / 2, 0.95, T * 6 + i, 1.12)); }
    dat(B, BN, MT(m1, x, 0.42, z, T * 1.1, 0.13 * Math.sin(T * 1.3), 0.13 * Math.cos(T * 1.3), R * 0.80)); dat(B, BN + 1, MT(m1, x, 1.0, z, -T * 1.9, 0.30 * Math.sin(T * 1.7 + 2), 0.30 * Math.cos(T * 1.7 + 2), R * 0.66));
    const ph = this.phep; ph.dat(K.XOAY, x, z, R * 1.35, M.bang, 0.6, { q: 0.4, w: 3, seed: 1, op: 0.12 }); ph.dat(K.XOAY, x, z, R * 0.95, M.dien, 0.35, { q: 0.4, w: 5, seed: -1, op: 0 }); for (let i = 0; i < 3; i++) ph.cao.put(K.CHEM, x, 0.7 + i * 0.22, z, R * (1.02 + i * 0.07), i === 1 ? M.dien : M.bang, 0.34, { flat: 1, rot: goc + i * 2.1, w: 1.5, q: 0.4, op: 0.04, seed: 1 + i });
    for (let i = 0; i < n; i++) if ((i + Math.floor(T * 9)) % 3 === 0) { const a = goc + i / n * TAU, b = goc + (i + 1) / n * TAU, X = x + Math.sin(a) * R, Z = z + Math.cos(a) * R, X2 = x + Math.sin(b) * R, Z2 = z + Math.cos(b) * R, l = Math.hypot(X2 - X, Z2 - Z); ph.cao.put(K.SET, (X + X2) / 2, 0.95, (Z + Z2) / 2, 0.40, M.dien, 1, { flat: 1, rot: Math.atan2(X2 - X, Z2 - Z), len: l / 0.8, q: 0.2, op: 0.2, seed: i }); }
    if (Math.random() < 0.6) { const a = Math.random() * TAU, d = R * (0.5 + 0.8 * Math.random()); ph.parts.add({ kind: Math.random() < 0.4 ? F.SHARD : F.STAR, x: x + Math.sin(a) * d, y: 0.2 + Math.random() * 1.6, z: z + Math.cos(a) * d, vx: Math.cos(a) * 3.4, vz: -Math.sin(a) * 3.4, vy: 0.5, g: 0, drag: 1.2, life: 0.7, size: 0.08, col: M.bang, op: 0.6, spin: 5 }); }
  }
  noBang(x, z, r) { if (this.tru.length < 6) this.tru.push({ x, z, r, t: 0, g: ng(x + z * 2.3) * TAU }); }
  veTru(o, t) { if (t > 1.25) return false; const k = this.tru_.lay(cl((t - 0.78) / 0.42), 1, t < 0.15 ? 1 : 0.2), r = o.r; for (let i = 0; i < NT; i++) { const trong = i < 5, g = o.g + (trong ? i / 5 : (i - 5) / 10) * TAU + 0.2 * ng(i), d = r * (trong ? 0.42 : 0.80 + 0.12 * ng(i, 0.37)), e = ra((t - d / r * 0.17) * 8); dat(k.B, i, e <= 0 ? KHONG : m1.copy(MT(m2, o.x + Math.sin(g) * d, -0.5 * (1 - e), o.z + Math.cos(g) * d, g, 0.42 + 0.18 * ng(i), 0, 1)).scale(v1.set(1, e, 1).multiplyScalar((trong ? 0.72 : 1.05) * (0.85 + 0.35 * ng(i, 0.73)) * r / 4.2))); } if (!o.vo && t > 0.8) { o.vo = 1; for (let i = 0; i < 12; i++) { const g = i / 12 * TAU, d = r * 0.8; this.phep.tan(2, { kind: F.SHARD, x: o.x + Math.sin(g) * d, y: 0.8, z: o.z + Math.cos(g) * d, col: M.bang, size: 0.14, life: 0.6, g: 11, op: 0.85, spin: 9 }, 3.4, 3.6); } } return true; }

  // ---- Tử Thần, hồn binh ----
  /** f: trạng thái giữ riêng cho từng linh hồn. st: 'moc' đang hiện, 'danh' đang chém, còn lại là bay. t: tiến độ 0..1. */
  than(f, x, z, face, st, t, T, dt) {
    const o = f.l2 ||= { yaw: face, x, z, ng: 0 }, vx = dt > 0 ? (x - o.x) / dt : 0, vz = dt > 0 ? (z - o.z) / dt : 0; o.x = x; o.z = z; o.yaw += lech(o.yaw, st === 'danh' ? face : YAW + Math.max(-0.9, Math.min(0.9, lech(YAW, face)))) * Math.min(1, dt * 9); const toc = Math.min(1, Math.hypot(vx, vz) / 9); o.ng += (toc - o.ng) * Math.min(1, dt * 6);
    const hien = st === 'moc' ? t : 1, danh = st === 'danh', q = danh ? sm(t * 1.25) * TAU * 1.12 : 0, gio = danh ? Math.sin(cl(t * 1.6) * PI) : 0, co = 0.92 * (1 + 0.14 * gio), y = 0.38 + 0.09 * Math.sin(T * 2.1) + 0.12 * gio - (1 - hien) * 0.8, k = this.than_.lay(1 - hien, 1, danh ? 1 : 0.25), G = MT(new THREE.Matrix4(), x, y, z, o.yaw + q, 0.34 * o.ng * (danh ? 0 : 1), 0, co), B = k.B, c = Math.sin(T * 2.1 + 0.8);
    dat(B, 0, G); dat(B, 1, m1.copy(G).multiply(MT(m2, 0, 1.86 + 0.02 * c, 0.05, danh ? 0 : 0.18 * Math.sin(T * 0.8), 0.10 + 0.05 * c - 0.2 * o.ng, 0, 1.06))); dat(B, 2, m1.copy(G).multiply(MT(m2, 0, 1.06 + 0.02 * c, 0.34, danh ? -0.9 : 0, danh ? 1.15 * gio : 0.06 * c, danh ? -0.5 * gio : 0.05 * c, 1)));
    const ph = this.phep; ph.dat(K.AN, x, z, 1.35, M.hon, 0.55 * hien, { q: 0.6, w: 5, seed: 1.4, op: 0.1 }); if (danh) { v1.set(-0.55, 0.35, 0.1).applyMatrix4(m2.fromArray([B[24], B[28], B[32], 0, B[25], B[29], B[33], 0, B[26], B[30], B[34], 0, B[27], B[31], B[35], 1])); v2.set(-0.95, -0.55, 0.1).applyMatrix4(m2); this.vet.them('tt' + f.id, v2.toArray(), v1.toArray(), VETH, 0.9); f.vetT = 1; } else if (f.vetT) { f.vetT = 0; this.vet.them('tt' + f.id, [x, 1, z], [x, 1.2, z], VETH, 0); }
    if (Math.random() < dt * 22) { const a = Math.random() * TAU; ph.parts.add({ kind: F.GLOW, x: x + Math.sin(a) * 0.7, y: 0.2 + Math.random() * 1.2, z: z + Math.cos(a) * 0.7, vy: 1.1, g: -0.5, life: 0.8, size: 0.13, col: M.hon }); }
  }
  binh(f, x, z, face, st, t, T, dt) {
    const o = f.l2 ||= { yaw: face, x, z, ng: 0 }, toc = dt > 0 ? Math.min(1, Math.hypot(x - o.x, z - o.z) / dt / 5) : 0; o.x = x; o.z = z; o.yaw += lech(o.yaw, face) * Math.min(1, dt * 12); o.ng += (toc - o.ng) * Math.min(1, dt * 7); const hien = st === 'moc' ? t : 1, danh = st === 'danh', u = danh ? cl(t * 1.5) : 0, k = this.binh_.lay(1 - hien, 1, danh ? 0.8 : 0.1), y = 0.16 + 0.07 * Math.sin(T * 3 + f.id) - (1 - hien) * 0.7, G = MT(new THREE.Matrix4(), x + Math.sin(o.yaw) * 0.25 * Math.sin(u * PI), y, z + Math.cos(o.yaw) * 0.25 * Math.sin(u * PI), o.yaw + (danh ? mix(-0.55, 0.45, sm(u * 1.4)) : 0), 0.32 * o.ng, 0, 1.06);
    dat(k.B, 0, G); dat(k.B, 1, m1.copy(G).multiply(MT(m2, -0.34, 0.98, 0.02, danh ? mix(-1.3, 1.4, sm((u - 0.12) * 1.8)) : -0.10, danh ? mix(-0.5, 0.9, sm(u * 1.6)) : 0.05 * Math.sin(T * 3), danh ? mix(0.2, 0.9, sm(u * 1.6)) : 0.08, 1))); this.phep.phu(x, z, 0.8, 0.5 * hien); if (Math.random() < dt * 7) this.phep.parts.add({ kind: F.GLOW, x, y: 0.3, z, vy: 0.7, g: -0.3, life: 0.6, size: 0.12, col: M.hon });
  }

  // ---- thiên thạch ----
  roiThach(x, z, r, cho, bang) { if (this.thach.length < 14) this.thach.push({ x, z, r, cho, bang, t: 0, s: ng(x * 1.7 + z * 3.3) * 9 }); }
  veThach(o, T, t) {
    const bay = 0.46, D = 1.35, { x, z, r, cho } = o, s = t - cho; if (s > D) return false; if (s < -bay) return true; const k = (o.bang ? this.bang_ : this.lua_).lay(cl((s - 0.85) / 0.45), 1, s < 0 ? 1 : 0.3), B = k.B, co = r * 0.44, dx = 0.42, dz = -0.12;
    if (s < 0) { const h = 11 * (-s / bay); v1.set(dx, 1, dz).normalize(); m1.makeRotationFromQuaternion(QT.setFromUnitVectors(v2.set(0, 1, 0), v1)).multiply(m2.makeRotationY(T * 7)).scale(v3.setScalar(co)).setPosition(x + h * dx, 0.5 + h, z + h * dz); dat(B, 0, m1); if (Math.random() < 0.8) this.phep.parts.add({ kind: F.PUFF, x: x + (h + 1.2) * dx, y: 1.4 + h, z: z + (h + 1.2) * dz, vy: 0.4, g: 0, size: 0.3, grow: 0.8, life: 0.5, col: o.bang ? M.dien : M.than, op: 0.6, alpha: 0.45 }); } else dat(B, 0, KHONG);
    for (let i = 0; i < 6; i++) { if (s < 0) { dat(B, 1 + i, KHONG); continue; } const g = o.s + i / 6 * TAU, v = r * (1.1 + 0.7 * ng(i)), vy = 5.5 + 2.5 * ng(i, 0.37), y = 0.4 + vy * s - 9.5 * s * s; dat(B, 1 + i, y < -0.4 ? KHONG : MT(m1, x + Math.sin(g) * v * Math.min(s, 0.95), Math.max(0.08, y), z + Math.cos(g) * v * Math.min(s, 0.95), g + s * 9, s * 11, s * 7, co * (0.75 + 0.5 * ng(i, 0.73)))); }
    for (let i = 0; i < 8; i++) { const g = o.s * 1.3 + i / 8 * TAU + 0.25 * ng(i), e = ra(s * 9 - 0.12), d = r * (0.52 + 0.16 * (i % 2)); dat(B, 7 + i, s < 0.02 ? KHONG : m1.copy(MT(m2, x + Math.sin(g) * d, -0.3 * (1 - e), z + Math.cos(g) * d, g, 0.62 + 0.2 * ng(i), 0, co * (0.85 + 0.45 * ng(i, 0.37)))).scale(v1.set(1, e, 1))); } return true;
  }

  // ---- bầy quạ huyết lôi ----
  bayQua(b, T, mo) {
    const k = this.qua_.lay(cl(1 - mo), 1, 0.6), B = k.B, con = (i, x, y, z, yaw, liec, vo, s) => { const G = MT(new THREE.Matrix4(), x, y, z, yaw, -0.08, liec, s); dat(B, i * 3, G); for (const q of [1, 2]) dat(B, i * 3 + q, m1.copy(G).multiply(MT(m2, (q === 1 ? 1 : -1) * 0.10, 0.06, 0.05, 0, 0, (q === 1 ? 1 : -1) * vo, 1))); };
    { const a = T * 2.3, d = b.r * 0.42; con(0, b.x + Math.sin(a) * d, 2.15 + 0.16 * Math.sin(T * 3), b.z + Math.cos(a) * d, a + PI / 2, -0.34, 0.12 + 0.62 * Math.sin(T * 8.5), 1.30); }
    for (let i = 1; i < NQ; i++) { const cao = 0.55 + ((i * 3) % 8) * 0.21, v = 5.0 - cao * 0.9, a = T * v + i * 1.93, d = b.r * (0.62 + 0.40 * ng(i)) * (0.80 + cao * 0.24); con(i, b.x + Math.sin(a) * d, cao + 0.10 * Math.sin(T * 5 + i * 2), b.z + Math.cos(a) * d, a + PI / 2, -0.55, 0.10 + 0.75 * Math.sin(T * 17 + i * 1.7), 0.60); }
    const ph = this.phep; ph.dat(K.XOAY, b.x, b.z, b.r * 1.35, M.mau, mo, { q: 0.4, w: 3, seed: 1, op: 0.75 }); for (const [y, r] of [[0.45, 0.80], [1.55, 1.16]]) ph.cao.put(K.CHEM, b.x, y, b.z, b.r * r, M.mau, 0.62 * mo, { flat: 1, rot: T * (7 - y) + y * 3, w: 2.2, q: 0.36, op: 0.15, seed: 1 + y });
    if (Math.random() < 0.4) { const a = Math.random() * TAU; ph.parts.add({ kind: F.SHARD, x: b.x + Math.sin(a) * b.r, y: 0.6 + Math.random() * 1.6, z: b.z + Math.cos(a) * b.r, vx: Math.cos(a) * 3, vz: -Math.sin(a) * 3, vy: 0.5, g: 2, drag: 1.6, life: 0.8, size: 0.1, col: LONG_DEN, op: 1, spin: 6 }); } if (Math.random() < 0.16) { const a = T * 2.3; ph.set(b.x + Math.sin(a) * b.r * 0.42, b.z + Math.cos(a) * b.r * 0.42, b.x + (Math.random() - 0.5) * b.r * 2.2, b.z + (Math.random() - 0.5) * b.r * 2.2, 0, M.mau, 0.45); }
  }
}
const VETH = new THREE.Color('#7dffe6'), QT = new THREE.Quaternion(), LONG_DEN = new THREE.Color('#1a0a14');
void TOWARD; void non; void TOI;
