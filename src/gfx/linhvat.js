// Linh vật 3D của ba vũ khí: rồng châu Á (Cốt Long Ôn Dịch), đầu lâu (Đầu Lâu Cười), khiên và tường khiên (Khiên Thánh). Dựng hoàn toàn bằng khối trong mã, không tải tệp nào.
import * as THREE from 'three';
import { at } from './arena.js';
import { F } from './fx.js';
import { K, M } from './phep.js';
import { chonTamGiac, gopDinh } from './luoi.js';
import { CHUA, HASH_TOON, LIGHT, chua, PITCH, YAW, time } from './toon.js';

const PI = Math.PI, TAU = PI * 2, cl = (t) => Math.min(1, Math.max(0, t)), ra = (t) => 1 - (1 - cl(t)) ** 3, sm = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, lech = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z), C = (c) => new THREE.Color(c);
// chất liệu: thân đặc, vàng, sáng, thịt hồn có vảy, vải hồn, lửa sợi, xương, kính hồn, hốc tối
export const DAC = 1, VANG = 2, SANG = 3, THIT = 4, VAI = 5, LUA = 6, XUONG = 7, KINH = 8, TOI = 9, NHAN = 10, BANG = 11, NHAM = 12; // NHAN: nhãn cầu, uv là toạ độ trên mặt mắt; BANG: tinh thể băng; NHAM: đá nham thạch nứt sáng

// ---- dựng khối ----
let MIN = 1; // độ mịn khi dựng: khối nhỏ hoặc nhiều bản thì thưa bớt cho nhẹ máy
export const vua = (n, it) => Math.max(it, Math.round(n * MIN)), box = (a, b, c) => new THREE.BoxGeometry(a, b, c), cau = (r, n = 12) => new THREE.SphereGeometry(r, vua(n, 5), Math.max(4, n * MIN * 0.7 | 0)), non = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
/** Ống thon theo đường cong; det: ép dẹt theo trục đứng. */
export function ong(P, r0, r1, n = 10, m = 6, det = 1, mu = 1.2) {
  n = vua(n, 4); m = vua(m, 4);
  const c = new THREE.CatmullRomCurve3(P.map((p) => V3(...p))), g = new THREE.TubeGeometry(c, n, 1, m, false), p = g.attributes.position; for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n), r = mix(r0, r1, (i / n) ** mu); for (let k = 0; k <= m; k++) { const j = i * (m + 1) + k; p.setXYZ(j, q.x + (p.getX(j) - q.x) * r, q.y + (p.getY(j) - q.y) * r * det, q.z + (p.getZ(j) - q.z) * r); } } return g;
}
/** Khối trơn nối các lát cắt [z, y, nửa rộng, nửa cao], lát vuông tròn theo mũ p. */
export function lat(L, m = 12, p = 0.8) {
  m = vua(m, 7);
  const P = [], I = [], s = (v) => Math.sign(v) * Math.abs(v) ** p; for (const [z, y, w, h] of L) for (let k = 0; k < m; k++) { const a = k / m * TAU; P.push(s(Math.cos(a)) * w, y + s(Math.sin(a)) * h, z); }
  for (let i = 0; i < L.length - 1; i++) for (let k = 0; k < m; k++) { const a = i * m + k, b = i * m + (k + 1) % m; I.push(a, b, a + m, b, b + m, a + m); } for (const [i, d] of [[0, 1], [L.length - 1, 0]]) { const c = P.length / 3; P.push(0, L[i][1], L[i][0]); for (let k = 0; k < m; k++) { const a = i * m + k, b = i * m + (k + 1) % m; d ? I.push(c, b, a) : I.push(c, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g;
}
export const phang = (P, day, vat = 0) => new THREE.ExtrudeGeometry(new THREE.Shape(P.map((p) => new THREE.Vector2(...p))), { depth: day, bevelEnabled: vat > 0, bevelThickness: vat, bevelSize: vat, bevelSegments: 1 });

export class Nan {
  constructor() { this.P = []; this.N = []; this.O = []; this.C = []; this.K = []; this.U = []; }
  /** b: khúc xương gắn vào; o.muot: pháp tuyến trơn; o.pha: pha lay động của sợi lửa. */
  add(b, geo, mau, m, vl, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), uv = g.attributes.uv; if (m) g.applyMatrix4(m); g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, c = C(mau), avg = new Map(), key = (i) => `${Math.round(p.getX(i) * 900)},${Math.round(p.getY(i) * 900)},${Math.round(p.getZ(i) * 900)}`;
    for (let i = 0; i < p.count; i++) { const v = avg.get(key(i)) || avg.set(key(i), [0, 0, 0]).get(key(i)); v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); }
    for (let i = 0; i < p.count; i++) { const v = avg.get(key(i)), l = Math.hypot(...v) || 1, q = [v[0] / l, v[1] / l, v[2] / l]; this.P.push(p.getX(i), p.getY(i), p.getZ(i)); this.O.push(...q); if (o.muot) this.N.push(...q); else this.N.push(n.getX(i), n.getY(i), n.getZ(i)); this.C.push(c.r, c.g, c.b, vl); this.K.push(b); this.U.push(...(o.uv ? o.uv(p.getX(i), p.getY(i), p.getZ(i)) : vl === LUA && uv ? [uv.getX(i), o.pha || 0] : [0, 0])); }
  }
  geo() { const g = new THREE.BufferGeometry(), D = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); D('position', this.P, 3); D('normal', this.N, 3); D('outn', this.O, 3); D('tone', this.C, 4); D('khuc', this.K, 1); D('uvk', this.U, 2); return g; }
}

// ---- đầu lâu. Mặt nhìn về +z, cao khoảng 1. ----
const HAM = [0, -0.13, -0.02];
export function dauLau(A, so, ham, M0, mat = '#ffffff', nga = '#efe4cc') {
  const a = (b, g, c, m, v, o) => A.add(b, g, c, M0.clone().multiply(m), v, o), mu = { muot: 1 };
  a(so, cau(0.5, 16).scale(0.90, 0.90, 1.02), nga, at(0, 0.19, -0.06), XUONG, mu); a(so, lat([[-0.10, -0.02, 0.36, 0.20], [0.22, -0.03, 0.35, 0.20], [0.40, -0.04, 0.25, 0.17], [0.47, -0.06, 0.15, 0.12]], 12, 0.75), nga, at(0, 0, 0), XUONG, mu); a(so, lat([[0.10, -0.24, 0.23, 0.09], [0.36, -0.24, 0.20, 0.09], [0.44, -0.24, 0.12, 0.075]], 10, 0.7), nga, at(0, 0, 0), XUONG, mu);
  for (const s of [-1, 1]) {
    a(so, cau(0.175, 10).scale(1.10, 0.95, 0.55), '#0a0608', at(s * 0.205, 0.095, 0.345, s * 0.30, -0.12, s * 0.35), TOI, mu); a(so, phang([[-0.115, -0.035], [-0.02, -0.075], [0.085, -0.04], [0.125, 0.065], [0.02, 0.022]].map(([x, y]) => [x * s, y]), 0.04), mat, at(s * 0.205, 0.105, 0.425, s * 0.30, -0.10), SANG);
    a(so, ong([[s * 0.02, 0.17, 0.46], [s * 0.19, 0.265, 0.46], [s * 0.39, 0.37, 0.27]], 0.090, 0.050, 7, 6), nga, at(0, 0, 0), XUONG, mu); a(so, ong([[s * 0.13, -0.10, 0.43], [s * 0.30, -0.06, 0.34], [s * 0.42, 0.04, 0.10]], 0.075, 0.055, 7, 6), nga, at(0, 0, 0), XUONG, mu); a(so, non(0.042, 0.12, 4), '#0a0608', at(s * 0.035, -0.045, 0.475, 0, 0, s * 0.25), TOI);
    for (let i = 0; i < 3; i++) a(so, box(0.072, i ? 0.105 : 0.12, 0.05), '#fff7e2', at(s * (0.04 + i * 0.078), -0.335 + i * 0.006, 0.435 - i * i * 0.022, s * i * 0.32), XUONG);
  }
  for (const [P, r] of [[[[0.10, 0.62, 0.20], [0.04, 0.50, 0.34], [0.12, 0.42, 0.40], [0.07, 0.33, 0.44]], 0.014], [[[0.12, 0.42, 0.40], [0.22, 0.45, 0.34]], 0.010]]) a(so, ong(P, r, 0.004, 6, 4), '#2a1a18', at(0, 0, 0), TOI); // vết nứt trên trán
  const h = (g, c, m, v, o) => A.add(ham, g, c, (ham === so ? M0.clone().multiply(at(...HAM)) : M0.clone().multiply(new THREE.Matrix4())).multiply(m), v, o); // hàm dưới: gốc ở khớp
  h(ong([[-0.36, 0.06, -0.02], [-0.33, -0.16, 0.10], [-0.17, -0.27, 0.36], [0, -0.285, 0.42], [0.17, -0.27, 0.36], [0.33, -0.16, 0.10], [0.36, 0.06, -0.02]], 0.085, 0.085, 16, 7, 1.15), nga, at(0, 0, 0), XUONG, mu); h(lat([[0.28, -0.29, 0.13, 0.085], [0.42, -0.30, 0.115, 0.08], [0.48, -0.31, 0.07, 0.05]], 10, 0.75), nga, at(0, 0, 0), XUONG, mu);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) h(box(0.070, 0.10, 0.05), '#fff7e2', at(s * (0.038 + i * 0.074), -0.165 + i * 0.008, 0.425 - i * i * 0.022, s * i * 0.32), XUONG); h(box(0.40, 0.03, 0.34), '#0a0608', at(0, -0.225, 0.18), TOI);
}

function hinhDauLau() {
  const A = new Nan(), I = new THREE.Matrix4(); dauLau(A, 0, 1, I, '#5dffb0'); for (const [r, y, z, c, v] of [[0.27, -0.30, 0.10, '#0a0608', TOI], [0.15, -0.34, 0.24, '#1fd98a', SANG]]) A.add(0, cau(r, 10).scale(1, 1.05, 0.9), c, at(0, y, z), v, { muot: 1 });
  for (let i = 0; i < 12; i++) { const v = i / 12 * TAU, r = i % 3 ? 0.34 : 0.10, x = Math.sin(v) * r, z = Math.cos(v) * r * 0.8 - 0.14, l = 0.75 + ((i * 7) % 5) * 0.12; A.add(0, ong([[x, 0.40 - r * 0.4, z], [x * 1.7, 0.66 + l * 0.10, z * 1.2 - 0.12], [x * 1.25, 0.74 + l * 0.42, z - 0.26], [x * 1.7, 0.76 + l * 0.80, z - 0.34]], 0.24, 0.02, 9, 6, 1, 1.0), i % 2 ? '#12b877' : '#2ff0a0', null, LUA, { muot: 1, pha: i * 1.7 }); } // tóc lửa
  for (const s of [-1, 1]) A.add(0, ong([[s * 0.36, 0.10, -0.10], [s * 0.66, 0.10, -0.20], [s * 0.74, 0.38, -0.30], [s * 0.66, 0.72, -0.34]], 0.21, 0.02, 8, 6), '#2ce79a', null, LUA, { muot: 1, pha: s * 2 }); return A.geo();
}

// ---- khiên ----
const VIEN = (k, d = 0) => { const P = [], w = 0.40 * k, t = 0.44 * k; P.push([0, t + 0.12 * k - d]); P.push([w * 0.55, t - 0.02 * k - d], [w, t + 0.02 * k - d], [w, 0]); for (let i = 1; i <= 6; i++) { const u = i / 6; P.push([w * Math.cos(u * PI / 2) ** 0.8 * (1 - 0.05 * u), -0.62 * k * Math.sin(u * PI / 2)]); } P.pop(); P.push([0, -0.66 * k]); const Q = P.slice(1, -1).reverse().map(([x, y]) => [-x, y]); return [...P, ...Q]; };
function motKhien(A, b) {
  A.add(b, phang(VIEN(1), 0.08, 0.025), '#9fc3dc', at(0, 0, -0.06), VANG); A.add(b, phang(VIEN(0.86, 0.01), 0.02), '#0b1f45', at(0, 0, 0.035), DAC); A.add(b, phang(VIEN(0.80, 0.01), 0.05, 0.015), '#0f5fe0', at(0, 0, 0.03), DAC); const m = (g, c, x, y, z, v, r = 0, o) => A.add(b, g, c, at(x, y, z, 0, 0, r), v, o), g = 0.02;
  for (let i = 0; i < 4; i++) { const r = i * PI / 2, d = i % 2 ? 0.20 : 0.30; A.add(b, phang([[-0.055, 0.06], [0.055, 0.06], [0.075, 0.13], [0, 0.10 + d], [-0.075, 0.13]], 0.05, 0.01), '#d6e8f4', at(0, g, 0.075, 0, 0, r), VANG); } // bốn mũi thép tỏa từ ngọc
  m(new THREE.CylinderGeometry(0.19, 0.20, 0.05, 8).rotateY(PI / 8).rotateX(PI / 2), '#12061c', 0, g, 0.095, TOI); m(new THREE.CylinderGeometry(0.105, 0.165, 0.07, 8).rotateY(PI / 8).rotateX(PI / 2), '#1c86ff', 0, g, 0.13, VANG); m(new THREE.CylinderGeometry(0.10, 0.10, 0.02, 8).rotateY(PI / 8).rotateX(PI / 2), '#22eaff', 0, g, 0.168, SANG); for (const s of [-1, 1]) { for (const y of [0.24, -0.17]) m(box(0.022, 0.13, 0.02), '#4fd8ff', s * 0.17, y, 0.10, SANG, s * (y > 0 ? 0.75 : -0.6)); A.add(b, ong([[s * 0.24, 0.45, 0], [s * 0.40, 0.56, 0], [s * 0.44, 0.72, 0.02]], 0.055, 0.006, 5, 6), '#d6e8f4', null, VANG, { muot: 1 }); }
  for (const [x, y] of [[-0.35, 0.36], [0.35, 0.36], [-0.345, 0.05], [0.345, 0.05], [-0.22, -0.40], [0.22, -0.40]]) A.add(b, cau(0.045, 8), '#eaf6ff', at(x, y, 0.055), VANG, { muot: 1 });
  for (let i = 0; i < 3; i++) A.add(b, ong([[(i - 1) * 0.16, -0.42 + Math.abs(i - 1) * 0.12, -0.05], [(i - 1) * 0.21, -0.72, -0.12], [(i - 1) * 0.16, -0.98, -0.10]], 0.085, 0.004, 7, 5), '#3aa8ff', null, LUA, { muot: 1, pha: i * 2.1 });
}
function hinhKhien() { const A = new Nan(); motKhien(A, 0); motKhien(A, 1); return A.geo(); }
/** Trống quỷ: tang trống đỏ, mặt da vẽ mặt quỷ, hai sừng, sáu đai. Khúc: trống, dùi trái, dùi phải. */
function hinhTrong() {
  const A = new Nan(), mu = { muot: 1 }, D = '#1a0c12'; A.add(0, lat([[-0.42, 0, 0.50, 0.50], [-0.22, 0, 0.60, 0.60], [0.02, 0, 0.63, 0.63], [0.22, 0, 0.60, 0.60], [0.36, 0, 0.545, 0.545]], 20, 1), '#b3202f', null, DAC, mu); A.add(0, new THREE.CylinderGeometry(0.50, 0.50, 0.05, 22).rotateX(PI / 2), '#f3dcb8', at(0, 0, 0.375), XUONG); A.add(0, new THREE.TorusGeometry(0.525, 0.055, 6, 22), '#d8323f', at(0, 0, 0.365), DAC, mu);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; A.add(0, box(0.13, 0.17, 0.72), '#4a3548', at(Math.sin(a) * 0.575, Math.cos(a) * 0.575, 0.0, 0, 0, -a), DAC); A.add(0, cau(0.035, 6), '#f0b53a', at(Math.sin(a) * 0.575, Math.cos(a) * 0.575, 0.375), VANG, mu); } for (let i = 0; i < 18; i++) { const a = (i + 0.5) / 18 * TAU; A.add(0, cau(0.026, 5), '#f0b53a', at(Math.sin(a) * 0.605, Math.cos(a) * 0.605, 0.23), VANG, mu); }
  for (const s of [-1, 1]) { A.add(0, phang([[-0.16, 0.10], [-0.11, -0.05], [0.10, -0.09], [0.06, 0.01]].map(([x, y]) => [-x * s, y]), 0.02), D, at(s * 0.19, 0.12, 0.395), TOI); A.add(0, cau(0.028, 6), '#ff9a3c', at(s * 0.20, 0.09, 0.425), SANG, mu); A.add(0, ong([[s * 0.36, 0.42, 0.05], [s * 0.66, 0.60, 0.05], [s * 0.78, 0.92, 0.05], [s * 0.60, 1.16, 0.08]], 0.15, 0.012, 9, 7), '#f3dcb8', null, XUONG, mu); A.add(0, new THREE.TorusGeometry(0.135, 0.03, 5, 10), '#f0b53a', at(s * 0.50, 0.50, 0.05, 0, 0, 0).multiply(new THREE.Matrix4().makeRotationZ(s * -0.95)).multiply(new THREE.Matrix4().makeRotationX(PI / 2)), VANG, mu); }
  A.add(0, phang([[-0.30, -0.06], [-0.18, -0.13], [-0.11, -0.06], [-0.04, -0.14], [0.04, -0.06], [0.11, -0.14], [0.18, -0.06], [0.30, -0.06], [0.17, -0.26], [0.10, -0.20], [0.0, -0.30], [-0.10, -0.20], [-0.17, -0.26]], 0.02), D, at(0, -0.04, 0.395), TOI);
  for (const b of [1, 2]) { A.add(b, new THREE.CylinderGeometry(0.030, 0.036, 0.78, 7).rotateX(PI / 2), '#7a4a2c', at(0, 0, -0.39), DAC, mu); A.add(b, cau(0.095, 9), '#ffe2b0', at(0, 0, -0.80), XUONG, mu); A.add(b, new THREE.CylinderGeometry(0.045, 0.045, 0.16, 7).rotateX(PI / 2), '#d8323f', at(0, 0, -0.06), DAC, mu); } return A.geo();
}
/** Kết giới: hai mươi mảnh kính hồn ghép thành vòm, mỗi mảnh một khúc để vỡ văng ra được. */
const MANH = [];
function hinhVom() {
  const A = new Nan(), g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position; for (let f = 0; f < 20; f++) { const T = [0, 1, 2].map((k) => V3(p.getX(f * 3 + k), p.getY(f * 3 + k), p.getZ(f * 3 + k))), c = T[0].clone().add(T[1]).add(T[2]).multiplyScalar(1 / 3); MANH[f] = c.clone(); const q = new THREE.BufferGeometry(), P = []; T.forEach((v) => P.push(...v.clone().sub(c).multiplyScalar(0.94))); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2)); const V = [0, 1, 2].map((k) => P.slice(k * 3, k * 3 + 3)); A.add(f, q, '#5fd2ff', null, KINH, { uv: (x, y, z) => { const k = V.findIndex((v) => Math.hypot(v[0] - x, v[1] - y, v[2] - z) < 0.01); return [k === 0 ? 1 : 0, k === 1 ? 1 : 0]; } }); } return A.geo();
}
// ---- rồng: 28 đốt sống, rồi đầu, hàm, bốn chân, ngọc ----
const DS = 28, R_DAU = 28, R_HAM = 29, R_CHAN = 30, R_NGOC = 34, NR = 35, BUOC = 0.43, CHAN_O = [6, 16];
const bk = (u) => (u < 0.22 ? mix(0.27, 0.43, sm(u / 0.22)) : 0.38 * (1 - ((u - 0.22) / 0.78) ** 1.7) + 0.05); // bán kính thân
function hinhRong() {
  const A = new Nan(), mu = { muot: 1 }, JADE = '#1f9a66', NGA = '#f1e7cb', V = '#f0b53a';
  { // thân: ống có vảy, da nối giữa hai đốt
    const n = (DS - 1) * 2, m = 14, P = (i, k) => { const u = i / n, r = bk(u), a = k / m * TAU; return { p: [Math.sin(a) * r, Math.cos(a) * r * 1.06, 0], n: [Math.sin(a), Math.cos(a), 0], k: i / 2, u: [i / 2 * BUOC, a] }; }, day = (q) => { A.P.push(...q.p); A.N.push(...q.n); A.O.push(...q.n); const c = C(JADE); A.C.push(c.r, c.g, c.b, THIT); A.K.push(q.k); A.U.push(...q.u); };
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) for (const [a, b] of [[0, 0], [0, 1], [1, 0], [0, 1], [1, 1], [1, 0]]) day(P(i + a, k + b));
  }
  for (let i = 0; i < DS; i++) { const u = i / (DS - 1), r = bk(u), k = r / 0.43; A.add(i, cau(r * 0.30, 5).scale(1, 1, 1.25), NGA, at(0, r * 0.12, 0), XUONG, mu); if (i > 0 && i < 22) A.add(i, new THREE.TorusGeometry(r * 0.74, r * 0.085, 3, 9, PI * 1.62).rotateZ(-PI * 0.31), NGA, at(0, 0, 0, 0, 0.22), XUONG, mu);
    A.add(i, phang([[-0.17 * k, r * 0.92], [0.13 * k, r * 0.92], [0.02 * k, r + 0.16 * k], [-0.24 * k, r + 0.36 * k]], 0.05 * k).rotateY(-PI / 2), V, at(0.025 * k, 0.03, 0), VANG); if (i % 2 === 0 && i < 26) A.add(i, ong([[0, r * 0.95, -0.05], [0.05, r + 0.26 * k, -0.24], [-0.05, r + 0.38 * k, -0.62], [0, r + 0.34 * k, -1.0]], 0.13 * k, 0.004, 7, 5), i % 4 ? '#2fe08c' : '#b8ff6a', null, LUA, { muot: 1, pha: i * 1.3 }); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, q = i % 3; A.add(DS - 1, ong([[0, 0, 0.1], [Math.sin(a) * 0.20, Math.cos(a) * 0.24, -0.35], [Math.sin(a) * 0.34, Math.cos(a) * 0.38 + 0.05, -0.85], [Math.sin(a) * 0.18, Math.cos(a) * 0.24 + 0.1, -1.35 - q * 0.2]], 0.11, 0.004, 8, 5), q ? '#2fe08c' : '#c8ff6a', null, LUA, { muot: 1, pha: i }); } // chùm đuôi lửa
  // đầu
  const d = (g, c, m, v, o = mu) => A.add(R_DAU, g, c, m, v, o);
  d(lat([[-0.42, 0.06, 0.26, 0.26], [-0.10, 0.16, 0.38, 0.30], [0.20, 0.20, 0.38, 0.27], [0.45, 0.16, 0.29, 0.19], [0.78, 0.09, 0.225, 0.135], [1.02, 0.12, 0.25, 0.155], [1.17, 0.11, 0.21, 0.13], [1.25, 0.09, 0.12, 0.08]], 14, 0.78), NGA, null, XUONG); d(ong([[0, 0.45, 0.20], [0, 0.34, 0.55], [0, 0.24, 0.85], [0, 0.30, 1.05]], 0.075, 0.055, 8, 6), V, null, VANG); d(non(0.075, 0.26, 6), V, at(0, 0.38, 1.03, 0, -0.35), VANG);
  for (const s of [-1, 1]) {
    d(ong([[s * 0.10, 0.26, 0.92], [s * 0.20, 0.30, 1.04], [s * 0.20, 0.22, 1.18], [s * 0.10, 0.19, 1.20]], 0.055, 0.045, 7, 6), NGA, null, XUONG); d(cau(0.040, 7), '#0a1208', at(s * 0.155, 0.235, 1.165), TOI); d(cau(0.125, 10), '#0a1208', at(s * 0.285, 0.285, 0.42, s * 0.5), TOI); d(cau(0.098, 10), '#e8ff4a', at(s * 0.320, 0.295, 0.455), SANG); d(box(0.03, 0.15, 0.05), '#0a1208', at(s * 0.40, 0.295, 0.50, s * 0.6), TOI, {});
    d(ong([[s * 0.13, 0.36, 0.68], [s * 0.28, 0.44, 0.46], [s * 0.42, 0.50, 0.18], [s * 0.60, 0.66, -0.12]], 0.085, 0.010, 9, 6), V, null, VANG); // mày vàng vuốt ngược
    d(ong([[s * 0.16, 0.42, -0.02], [s * 0.30, 0.78, -0.22], [s * 0.46, 1.08, -0.58], [s * 0.42, 1.38, -1.00]], 0.090, 0.016, 12, 7), '#fff3d2', null, XUONG); d(ong([[s * 0.30, 0.76, -0.21], [s * 0.42, 0.98, -0.02], [s * 0.42, 1.18, 0.10]], 0.062, 0.008, 7, 6), V, null, VANG); d(ong([[s * 0.45, 1.06, -0.56], [s * 0.66, 1.26, -0.52], [s * 0.72, 1.48, -0.58]], 0.055, 0.008, 7, 6), V, null, VANG); d(ong([[s * 0.44, 1.22, -0.80], [s * 0.26, 1.42, -0.84]], 0.040, 0.008, 5, 5), V, null, VANG); // sừng nai
    for (let i = 0; i < 4; i++) d(ong([[s * 0.34, 0.20 - i * 0.10, -0.12], [s * (0.62 - i * 0.05), 0.24 - i * 0.16, -0.34], [s * (0.78 - i * 0.09), 0.30 - i * 0.22, -0.72]], 0.075, 0.008, 7, 5, 0.6), i % 2 ? NGA : V, null, i % 2 ? XUONG : VANG); // gai má
    for (let i = 0; i < 6; i++) d(non(i === 4 ? 0.045 : 0.030, i === 4 ? 0.27 : 0.12, 6), '#ffffff', at(s * (0.245 - (i > 2 ? 0.03 : 0) + (i > 3 ? 0.02 : 0)), i === 4 ? -0.10 : -0.045, 0.40 + i * 0.135, 0, PI), XUONG, {});
    d(ong([[s * 0.20, 0.10, 1.12], [s * 0.62, 0.22, 1.16], [s * 0.98, 0.04, 0.55], [s * 0.98, 0.26, -0.30], [s * 1.20, 0.06, -1.20], [s * 1.06, 0.22, -2.0]], 0.048, 0.006, 22, 5), '#ffd76a', null, LUA, { muot: 1, pha: s * 1.5 + 4 }); // râu dài
    for (let i = 0; i < 7; i++) { const y = 0.42 - i * 0.12, w = 0.24 + Math.sin(i / 6 * PI) * 0.14; d(ong([[s * w, y, -0.22], [s * (w + 0.22), y + 0.10, -0.62], [s * (w + 0.24), y + 0.02, -1.10], [s * (w + 0.10), y + 0.12, -1.65 - (i % 3) * 0.18]], 0.150, 0.004, 9, 5, 0.8), ['#2fe08c', '#8dffb0', '#17b06c'][i % 3], null, LUA, { muot: 1, pha: i * 1.9 + s }); } // bờm lửa
  }
  for (let i = 0; i < 4; i++) d(ong([[(i - 1.5) * 0.12, 0.44, -0.10], [(i - 1.5) * 0.18, 0.72, -0.48], [(i - 1.5) * 0.16, 0.66, -1.05], [(i - 1.5) * 0.10, 0.80, -1.60]], 0.14, 0.004, 9, 5), i % 2 ? '#8dffb0' : '#2fe08c', null, LUA, { muot: 1, pha: i * 2.3 });
  // hàm dưới, gốc ở khớp (0, -0.02, 0.05)
  const h = (g, c, m, v, o = mu) => A.add(R_HAM, g, c, m, v, o); h(lat([[-0.12, -0.06, 0.29, 0.13], [0.25, -0.09, 0.25, 0.095], [0.70, -0.08, 0.18, 0.075], [0.98, -0.05, 0.155, 0.075], [1.09, -0.03, 0.08, 0.045]], 12, 0.78), NGA, null, XUONG); h(ong([[0, -0.01, 0.05], [0, 0.05, 0.50], [0, 0.03, 0.85], [0, 0.12, 1.12]], 0.105, 0.018, 9, 7, 0.45), '#9cff3a', null, SANG);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) h(non(i === 4 ? 0.040 : 0.026, i === 4 ? 0.22 : 0.10, 6), '#ffffff', at(s * (0.205 - i * 0.014), i === 4 ? 0.07 : 0.03, 0.34 + i * 0.145), XUONG, {}); for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.085; h(ong([[x, -0.12, 0.80 - Math.abs(x) * 0.8], [x * 1.4, -0.42, 0.66], [x * 1.2, -0.72 - (i % 2) * 0.16, 0.34]], 0.075, 0.004, 7, 5), i % 2 ? '#ffd76a' : '#2fe08c', null, LUA, { muot: 1, pha: i * 1.4 }); } // chòm râu cằm
  // chân: vai, cẳng, bàn bốn vuốt
  for (let q = 0; q < 4; q++) { const s = q % 2 ? -1 : 1, b = R_CHAN + q, e = q > 1 ? 0.88 : 1, a = (g, c, v, o = mu) => A.add(b, g, c, new THREE.Matrix4().makeScale(e, e, e), v, o); a(ong([[0, 0.06, 0.05], [s * 0.30, 0.0, -0.10], [s * 0.42, -0.32, -0.24]], 0.20, 0.105, 7, 8), JADE, DAC); a(ong([[s * 0.42, -0.32, -0.24], [s * 0.47, -0.52, 0.02], [s * 0.46, -0.62, 0.24]], 0.115, 0.085, 6, 8), JADE, DAC); a(cau(0.115, 8).scale(1.1, 0.7, 1.2), JADE, DAC); for (let i = 0; i < 4; i++) { const g = (i - 1.5) * 0.52 + (i === 3 ? 1.6 : 0); a(ong([[s * 0.46, -0.62, 0.24], [s * 0.46 + Math.sin(g) * 0.20, -0.58, 0.26 + Math.cos(g) * 0.22], [s * 0.46 + Math.sin(g) * 0.28, -0.78, 0.26 + Math.cos(g) * 0.36]], 0.062, 0.006, 7, 6), V, VANG); } a(ong([[s * 0.44, -0.30, -0.26], [s * 0.52, -0.16, -0.62], [s * 0.48, -0.10, -1.0]], 0.12, 0.004, 7, 5), '#2fe08c', LUA, { muot: 1, pha: q * 2 }); }
  A.add(R_NGOC, cau(0.24, 14), '#d8ff7a', null, SANG, mu); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; A.add(R_NGOC, ong([[Math.sin(a) * 0.16, Math.cos(a) * 0.16, -0.05], [Math.sin(a) * 0.34, Math.cos(a) * 0.34, -0.22], [Math.sin(a) * 0.20, Math.cos(a) * 0.24, -0.62]], 0.10, 0.004, 6, 5), '#5dff9a', null, LUA, { muot: 1, pha: i }); } // long châu
  return A.geo();
}

// ---- tô ----
const VS = `in vec4 tone; in vec3 outn; in float khuc; in vec2 uvk; uniform vec4 uB[NB]; uniform vec2 uView; uniform float uTime, uGam; out vec3 vN, vR, vW; out vec4 vC; out vec2 vU;
  mat4x3 lay(int i) { return transpose(mat3x4(uB[i * 3], uB[i * 3 + 1], uB[i * 3 + 2])); }
  void main(){ int b = int(floor(khuc + .001)); float f = khuc - float(b), mt = floor(tone.a + .5); vec3 p = position; if (mt == 6.) { float w = uvk.x * uvk.x, a = uTime * 5.5 - uvk.x * 5. + uvk.y; p += vec3(sin(a), sin(a * .8 + 1.7) * .8, cos(a * .9) * .5) * w * (.16 + .10 * uGam); } if (mt == 5.) { float w = uvk.x * uvk.x; p.xz *= 1. + w * .16 * sin(atan(p.x, p.z) * 5. + uTime * 6. - uvk.x * 6.); }
    vec4 q = vec4(p, 1.); vW = lay(b) * q; vN = lay(b) * vec4(normal, 0.); vec3 on = lay(b) * vec4(outn, 0.); if (f > .01) { vW = mix(vW, lay(b + 1) * q, f); vN = mix(vN, lay(b + 1) * vec4(normal, 0.), f); on = mix(on, lay(b + 1) * vec4(outn, 0.), f); }
    vR = p + vec3(0., 0., -khuc * .43); vC = tone; vU = uvk; bool thit = mt == 4. || mt == 5. || mt == 8., an = false;
    #ifdef THAN
    an = thit;
    #endif
    #ifdef HON
    an = !thit;
    #endif
    #ifdef MUC
    an = mt == 5. || mt == 8. || mt == 6. || mt == 3.;
    #endif
    #if defined(RIA) && !defined(MUC)
    an = mt == 8. || mt == 9. || mt == 6. || mt == 5.;
    #endif
    #ifdef HAO
    an = mt == 8. || mt == 9. || mt == 6. || mt == 5.; vW += normalize(on) * (.09 + .05 * uGam);
    #endif
    gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.);
    #ifdef HAO
    gl_Position.z += .035;
    #endif
    #ifdef RIA
    vec2 e = (viewMatrix * vec4(on, 0.)).xy; gl_Position.xy += e / max(length(e), .3 * length(on) + .0001) * RIA / uView; gl_Position.z += LUI;
    #endif
    if (an) gl_Position = vec4(2., 2., 2., 1.); }`;
const FS = `precision highp float; ${HASH_TOON} uniform vec3 uEye, uHon, uPhu; uniform float uTan, uHien, uGam; in vec3 vN, vR, vW; in vec4 vC; in vec2 vU; out vec4 o;
  void main(){ if (vW.y < -.02) discard;
    #ifdef RIA
    float mt = floor(vC.a + .5); if (uTan > 0. && noise(vR * 4.6 - vec3(0., uTime * 1.6, 0.)) * .8 + .2 - uTan * 1.25 < 0.) discard; // nét viền chỉ cần nhiễu lúc đang tan
    #else
    float mt = floor(vC.a + .5), s1 = noise(vR * 4.6 - vec3(0., uTime * 1.6, 0.)), g = s1 * .8 + .2 - uTan * 1.25; if (g < 0.) discard;
    #endif
    #ifdef MUC
    float m = uHien * max(0., 1. - uTan * 4.); if (m < .02) discard; o = vec4(uHon * .012 * m, m);
    #elif defined(RIA)
    o = vec4(srgb(uHon) * uHien * (mt == 6. ? .35 : .80), 0.);
    #elif defined(HAO)
    vec3 n = normalize(vN); float f = 1. - abs(dot(n, uEye)), s2 = noise(vW * vec3(3.6, 2.2, 3.6) - vec3(0., uTime * 3.2, 0.)), a = smoothstep(.38, .80, s2 + f * .32 - .10) * (.45 + .4 * uGam) * uHien; o = vec4(srgb(mix(uHon, uPhu, s2 * .5)) * a, 0.);
    #else
    vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float l = dot(n, uLight), e = fwidth(l) + .02, k = smoothstep(.04 - e, .04 + e, l), k2 = smoothstep(.60 - e, .60 + e, l), f = 1. - max(0., dot(n, uEye)); vec3 c = vC.rgb; float a = 1.;
    if (mt == 3.) { c = c * (1.05 + .2 * sin(uTime * 9.)) + .25 * pow(1. - f, 3.); }
    else if (mt == 4.) { // thịt hồn: vảy cá xếp lớp, bụng có nẹp ngà
      float bung = smoothstep(-.42, -.58, cos(vU.y)); vec2 q = vec2(vU.y * 14. / 6.2832, -vU.x * 7.); q.x += .5 * mod(floor(q.y), 2.); vec2 h = fract(q) - vec2(.5, .0); float d = length(h * vec2(1.05, .86)), v = smoothstep(.40, .50, d) * (1. - smoothstep(.50, .60, d)), t = clamp(1. - d * 1.4, 0., 1.);
      vec3 vay = mix(c * .16, c * .75, k * .6 + t * .4) + c * k2 * .6 + mix(uHon, uPhu, k2) * v * (.35 + .65 * k); float nep = smoothstep(.10, .22, abs(fract(vU.x * 5.) - .5)); vec3 ng = vec3(.78, .66, .30) * (.30 + .55 * k) * mix(.35, 1., nep); c = mix(vay, ng, bung); c += uHon * pow(f, 2.2) * .9; a = mix(mix(.40, .82, max(v, k2 * .7)), .90, bung); a = mix(a, 1., pow(f, 1.6)); }
    else if (mt == 5.) { float s2 = noise(vR * vec3(7., 2.2, 7.) + vec3(0., uTime * 2.2, 0.)), m = 1. - vU.x; if (s2 > .30 + m * .95) discard; c = mix(c * .10, c * .85, k * .6 + s2 * .35) + uHon * pow(f, 2.6) * .85; c = mix(c, uPhu, smoothstep(.22 + m * .95, .30 + m * .95, s2) * .8); a = .70 + .28 * m; }
    else if (mt == 6.) { float u = vU.x, s2 = noise(vR * vec3(7., 5., 7.) - vec3(0., uTime * 4., uTime * 1.5)), d = 1.18 - u * .85 - s2; if (d < 0.) discard; c = mix(c * .55, c * 1.1, k * .5 + .5 * (1. - u)); c = mix(c, uPhu, smoothstep(.12, .0, d) * .85 + .25 * k2 * (1. - u)); a = .90 - .30 * u; }
    else if (mt == 8.) { vec3 w = vec3(vU, 1. - vU.x - vU.y); float m = min(w.x, min(w.y, w.z)), vien = smoothstep(.055, .0, m), gan = smoothstep(.46, .5, s1) * smoothstep(.54, .5, s1); float z = .06 + .30 * pow(f, 2.) + vien * .75 + gan * .35 + uGam * .25; o = vec4(srgb(mix(uHon, uPhu, vien)) * z * uHien, z * .30 * uHien); return; }
    else if (mt == 11.) { float v = noise(vR * 7.), ran = smoothstep(.06, .0, abs(noise(vR * 3.1 + 4.) - .5)); c = mix(uHon * .22 + c * .16, c, k * .55 + .28) + vec3(1.) * k2 * .16; c = mix(c, uHon, .22 * (1. - k2)); c += uPhu * (pow(f, 2.2) * .50 + ran * .22) + uHon * v * .14; a = mix(.80, 1., pow(f, 1.2)); }
    else if (mt == 12.) { float nut = abs(noise(vR * 3.4 + noise(vR * 6.) * .5) - .5), sang = smoothstep(.085, .015, nut), ria = smoothstep(.17, .06, nut), nh = .75 + .25 * sin(uTime * 8. + s1 * 9.); c = c * (.30 + .60 * k + .5 * k2); c = mix(c, uHon * 1.05, ria * .75); c = mix(c, uPhu * 1.15, sang) * mix(1., nh + .35, sang); c += uHon * pow(f, 2.2) * (.35 + .8 * uGam); }
    else if (mt == 10.) { // nhãn cầu: lòng tím sẫm nổi gân máu, tròng đỏ hồng tỏa tia, đồng tử khe giãn theo uGam
      float r = length(vU), x = atan(vU.y, vU.x); vec3 v3 = vR * 5.; float gan = smoothstep(.10, .02, abs(noise(v3 + noise(v3 * 1.7) * 1.6) - .5)) * smoothstep(.42, .75, r); vec3 long_ = mix(vec3(.96, .80, .78), vec3(.42, .10, .30), smoothstep(.50, .98, r)); long_ = mix(long_, vec3(.80, .03, .16), gan * .85) * (.38 + .50 * k + .2 * k2);
      float tia = noise(vec3(cos(x) * 7., sin(x) * 7., r * 2.5 - uTime * .6)), tr = r / .62; vec3 trong_ = mix(vec3(1., .80, .30), mix(vec3(1., .10, .30), vec3(.42, .0, .22), smoothstep(.55, 1., tr)), smoothstep(.22, .62, tr + (tia - .5) * .5)); trong_ *= .85 + .35 * tia + uGam * .55; trong_ = mix(trong_, vec3(.06, .0, .05), smoothstep(.86, .96, tr));
      c = r < .62 ? trong_ : long_; float w = mix(.085, .20, uGam) * (1. + .08 * sin(uTime * 17.)), d = abs(vU.x) / w + pow(abs(vU.y) / .50, 2.), dt = smoothstep(1.06, .94, d); c = mix(c, vec3(.015, .0, .03), dt); c = mix(c, vec3(1., .55, .70), dt * smoothstep(.55, .0, d) * smoothstep(.45, 1., uGam)); vec2 h = vU - vec2(-.20, .26); c += vec3(1.) * smoothstep(.105, .075, length(h * vec2(1., 1.25))) + vec3(.5) * smoothstep(.05, .03, length(vU - vec2(.17, -.20))); c += uHon * pow(f, 3.) * .5; }
    else if (mt == 9.) { c = c + uHon * .05 * f; }
    else { float to = mt == 2. ? .40 + .60 * k + .55 * k2 : mt == 7. ? .30 + .46 * k + .30 * k2 : .28 + .62 * k + .55 * k2; vec3 toi = mix(vec3(1.), uHon * .8 + .25, mt == 7. ? .60 : .35); c *= to * mix(toi, vec3(1.), k); c += uHon * pow(f, 2.6) * .55; }
    c = mix(c, uPhu * 1.2, smoothstep(.16, .0, g) * step(.001, uTan)); a *= uHien; o = vec4(srgb(c) * a, a);
    #endif
  }`;

// ---- con mắt vực thẳm. Nhìn về +z, bán kính khoảng 1. Khúc: nhãn cầu, mí trên, mí dưới, vành gai, ba mắt con. ----
function hinhMat() {
  const A = new Nan(), mu = { muot: 1 }, DA = '#2a0f35', DA2 = '#170720', VG = '#c98a3a', nhan = (b, r, n = 26) => A.add(b, new THREE.SphereGeometry(r, vua(n, 10), vua(n * 0.7, 7)), '#ffffff', null, NHAN, { muot: 1, uv: (x, y, z) => (z > 0 ? [x / r, y / r] : [x / r * 9, 9]) });
  nhan(0, 0.80);
  for (const [b, s, n] of [[1, 1, 9], [2, -1, 7]]) { // mí: nửa vỏ cầu giáp đen, mép viền vàng, lông mi là gai cong
    A.add(b, new THREE.SphereGeometry(0.93, 22, 7, 0, TAU, 0, PI / 2).scale(1, s, 1), DA, null, DAC, mu); A.add(b, new THREE.TorusGeometry(0.915, 0.075, 6, 26, PI).rotateX(PI / 2), VG, null, VANG, mu); A.add(b, new THREE.TorusGeometry(0.865, 0.045, 5, 24, PI).rotateX(PI / 2), '#ff2f6a', at(0, -s * 0.02, 0), SANG, mu);
    for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.35, k = 1 - Math.abs(i / (n - 1) - 0.5) * 0.9, l = (s > 0 ? 0.52 : 0.36) * k, sx = Math.sin(a), cz = Math.cos(a); A.add(b, ong([[sx * 0.90, s * 0.03, cz * 0.90], [sx * (1.02 + l * 0.4), s * l * 0.35, cz * (1.02 + l * 0.35)], [sx * (1.05 + l * 0.6), s * l * 1.05, cz * (1.02 + l * 0.3)]], 0.085 * (0.6 + 0.5 * k), 0.006, 6, 5), i % 2 ? '#4a1d55' : '#e8d9c4', null, i % 2 ? DAC : XUONG, mu); }
    for (let l = 0; l < 3; l++) for (let i = 0; i < 5 - l; i++) { const a = (i - (4 - l) / 2) * 0.52, t = 0.55 + l * 0.42, r = 0.93, x = Math.sin(a) * Math.cos(t) * r, y = Math.sin(t) * r, z = Math.cos(a) * Math.cos(t) * r; A.add(b, ong([[x * 0.97, s * y * 0.97, z * 0.97], [x * 1.12, s * y * 1.14, z * 0.86], [x * 1.16, s * y * (1.26 + l * 0.05), z * 0.55 - 0.16]], 0.15 - l * 0.02, 0.012, 5, 5, 0.6), l % 2 ? DA2 : '#3b1648', null, DAC, mu); } // vảy giáp xếp lớp
  }
  for (const s of [-1, 1]) A.add(1, ong([[s * 0.62, 0.66, -0.05], [s * 1.10, 1.02, -0.22], [s * 1.28, 1.55, -0.18], [s * 1.02, 2.02, 0.10]], 0.17, 0.010, 12, 7), '#e8d9c4', null, XUONG, mu), A.add(1, ong([[s * 0.86, 0.36, -0.1], [s * 1.34, 0.52, -0.3], [s * 1.66, 0.92, -0.3]], 0.11, 0.008, 8, 6), '#4a1d55', null, DAC, mu); // hai cặp sừng
  A.add(1, new THREE.OctahedronGeometry(0.15).scale(0.8, 1.35, 0.6), '#ff5c8a', at(0, 0.80, 0.56, 0, -0.75), SANG); A.add(1, new THREE.TorusGeometry(0.17, 0.035, 5, 12), VG, at(0, 0.79, 0.54, 0, -0.75), VANG, mu);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = Math.sin(a), y = Math.cos(a), l = 1.05 + ((i * 7) % 4) * 0.22; A.add(1, ong([[x * 0.45, y * 0.45, -0.70], [x * 0.85, y * 0.80 + 0.05, -1.05], [x * 0.95, y * 0.85 + 0.30, -1.35 - l * 0.2], [x * 1.25, y * 0.9 + 0.65, -1.45 - l * 0.45]], 0.25, 0.012, 9, 5), i % 2 ? '#7a1fd0' : '#d0205c', null, LUA, { muot: 1, pha: i * 1.9 }); } // lửa vực thẳm sau gáy
  // vành gai: ba cung vàng gãy, sáu lưỡi đá chĩa ra, sáu chấm phù văn
  for (let i = 0; i < 3; i++) { A.add(3, new THREE.TorusGeometry(1.62, 0.055, 6, 14, TAU / 3 - 0.42).rotateZ(i * TAU / 3), VG, null, VANG, mu); A.add(3, new THREE.TorusGeometry(1.48, 0.022, 4, 14, TAU / 3 - 0.30).rotateZ(i * TAU / 3 + 0.3), '#ff3f78', null, SANG, mu); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, d = i % 2 ? 0.34 : 0.56; A.add(3, new THREE.OctahedronGeometry(0.15).scale(0.85, d / 0.15, 0.55), i % 2 ? '#4a1d55' : DA2, at(-Math.sin(a) * (1.66 + d * 0.55), Math.cos(a) * (1.66 + d * 0.55), 0, 0, 0, a), DAC); A.add(3, new THREE.OctahedronGeometry(0.075), '#ff5c8a', at(-Math.sin(a) * 1.62, Math.cos(a) * 1.62, 0.06), SANG); }
  for (let b = 4; b < 7; b++) { nhan(b, 0.62, 13); for (let i = 0; i < 4; i++) A.add(b, ong([[0, 0.15, -0.55], [0, 0.72, -0.40], [0, 0.98, 0.10], [0, 0.72, 0.62]], 0.17, 0.02, 7, 5).rotateZ(i * PI / 2 + PI / 4), i % 2 ? '#4a1d55' : '#e8d9c4', null, i % 2 ? DAC : XUONG, mu); A.add(b, ong([[0, 0, -0.5], [0.05, 0.1, -1.1], [-0.05, 0.25, -1.9]], 0.36, 0.02, 7, 5), '#d0205c', null, LUA, { muot: 1, pha: b * 2 }); } // mắt con: bốn vuốt ôm nhãn cầu, đuôi lửa
  return A.geo();
}
/** Tia hủy diệt: ống tròn ba lớp (lõi trắng, vỏ đỏ xoáy, hai dải hư không quấn quanh), chạy dọc +z, dài 1. */
function hinhTia() {
  const P = [], L = [], I = [], N = 14, S = 22, them = (r, k, xoan = 0, rong = TAU) => { const g = P.length / 3; for (let i = 0; i <= S; i++) for (let j = 0; j <= N; j++) { const a = j / N * rong + xoan * i / S; P.push(Math.sin(a), Math.cos(a), i / S); L.push(k, j / N, r); } for (let i = 0; i < S; i++) for (let j = 0; j < N; j++) { const a = g + i * (N + 1) + j; I.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); } };
  them(1.35, 1); them(0.46, 0); them(1.55, 2, TAU * 3.5, 0.95); them(1.55, 3, TAU * 3.5 + PI, 0.95); const p = L.length / 3; for (let i = p - (S + 1) * (N + 1); i < p; i++) { const x = P[i * 3], y = P[i * 3 + 1]; P[i * 3] = -x; P[i * 3 + 1] = -y; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('lop', new THREE.Float32BufferAttribute(L, 3)); g.setIndex(I); return g;
}
const TVS = `in vec3 lop; uniform vec3 uA, uD; uniform float uL, uW, uK, uTime; out vec3 vL, vN, vW; out float vZ;
  void main(){ float z = position.z, mo = smoothstep(0., .05, z), w = uW * lop.z * uK * mix(.35, 1., mo) * (1. + .10 * sin(z * uL * 3.2 - uTime * 26.) + (lop.x > 1.5 ? .18 * sin(z * uL * 1.7 - uTime * 13.) : 0.)); vec3 d = normalize(uD), s = normalize(cross(vec3(0., 1., 0.), d)), u = cross(d, s); float q = lop.x > 1.5 ? -uTime * 11. : 0.; vec2 c = vec2(position.x * cos(q) - position.y * sin(q), position.x * sin(q) + position.y * cos(q));
    vN = s * c.x + u * c.y; vW = uA + d * z * uL + vN * w; vL = lop; vZ = z; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`;
const TFS = `precision highp float; ${HASH_TOON} uniform vec3 uEye; uniform float uL, uK, uPhuT; in vec3 vL, vN, vW; in float vZ; out vec4 o;
  void main(){ float f = abs(dot(normalize(vN), uEye)), l = vL.x, z = vZ * uL, duoi = smoothstep(1., .86, vZ + .10 * noise(vec3(z * 2. - uTime * 14., vL.y * 6., 1.))), dau = smoothstep(0., .02, vZ); vec3 c; float a;
    if (l < .5) { float s = noise(vec3(z * 1.6 - uTime * 24., vL.y * 5., 2.)); c = mix(vec3(1., .30, .50), vec3(1., .95, .92), smoothstep(.45, .95, f + s * .3)); a = smoothstep(.0, .5, f) * duoi; o = vec4(srgb(c) * a * uK, a * uK); return; }
    if (l < 1.5) { float x = vL.y * 6.2832, s = noise(vec3(sin(x + z * .9 - uTime * 6.) * 2., cos(x + z * .9 - uTime * 6.) * 2., z * .8 - uTime * 17.)), g = smoothstep(.42, .72, s); c = mix(vec3(.62, .0, .16), vec3(1., .20, .36), g); a = (.55 + .45 * g) * smoothstep(.0, .55, f) * duoi * dau; o = vec4(srgb(c) * a * uK, a * .80 * uK); return; }
    float m = 1. - abs(vL.y - .5) * 2., s = noise(vec3(z * 2.4 - uTime * 9., vL.y * 3., l)); if (m * 1.5 - s < .12) discard; c = mix(vec3(.10, .0, .20), vec3(.72, .18, 1.), smoothstep(.55, .15, m * 1.5 - s)); a = duoi * dau * uK * uPhuT; o = vec4(srgb(c) * a, a * .92); }`;
class KhoTia {
  constructor(scene) { this.scene = scene; this.L = []; this.i = 0; }
  tao() { this.geo ||= hinhTia(); const u = { uA: { value: V3() }, uD: { value: V3(0, 0, 1) }, uL: { value: 1 }, uW: { value: 0.5 }, uK: { value: 1 }, uPhuT: { value: 1 }, uTime: time, uEye: { value: V3(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH)) } }, m = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: Object.assign(u, CHUA), vertexShader: TVS, fragmentShader: chua(TFS), side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.frustumCulled = false; m.renderOrder = 5; m.visible = false; this.scene.add(m); return { g: m, u }; }
  begin() { this.i = 0; }
  /** Tia từ điểm a tới điểm b, to w, độ mạnh k. */
  lay(a, b, w, k, phu = 1) { const o = this.L[this.i] || (this.L[this.i] = this.tao()); this.i++; o.u.uA.value.copy(a); o.u.uD.value.subVectors(b, a); o.u.uL.value = o.u.uD.value.length(); o.u.uW.value = w; o.u.uK.value = k; o.u.uPhuT.value = phu; }
  end() { this.L.forEach((o, i) => { o.g.visible = i < this.i; }); }
}

/** Kho các bản dựng của một hình; mỗi bản có bộ khúc xương riêng. */
export class Kho3 {
  constructor(scene, view, dung, n, hon, phu, hao = true, min = 1) { Object.assign(this, { min, scene, view, dung, n, hon: C(hon), phu: C(phu), hao, L: [], i: 0 }); }
  /** Mỗi lượt vẽ chỉ cần vài chất liệu (xem các biến an trong VS): chia sẵn để khỏi xử lý phần sẽ bỏ đi. */
  chia(g) { const c = g.attributes.tone.array, vl = (i) => Math.floor(c[i * 4 + 3] + 0.5), bo = (...L) => chonTamGiac(g, vl, (m) => !L.includes(m)); return { THAN: bo(4, 5, 8), HON: chonTamGiac(g, vl, (m) => m === 4 || m === 5 || m === 8), MUC: bo(3, 5, 6, 8), RIA: bo(5, 6, 8, 9) }; }
  tao() {
    if (!this.geo) { MIN = this.min; this.geo = this.chia(gopDinh(this.dung())); MIN = 1; } const B = new Float32Array(this.n * 12), g = new THREE.Group(), u = { uB: { value: B }, uView: this.view, uTime: time, uLight: { value: LIGHT }, uRim: { value: C('#000') }, uEye: { value: V3(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH)) }, uTan: { value: 0 }, uHien: { value: 1 }, uGam: { value: 0 }, uHon: { value: this.hon }, uPhu: { value: this.phu } };
    const lop = (defines, order, them = {}) => { const m = new THREE.Mesh(this.geo[['THAN', 'HON', 'MUC'].find((k) => defines[k]) || 'RIA'], new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: Object.assign(u, CHUA), defines: { NB: this.n * 3, ...defines }, vertexShader: VS, fragmentShader: chua(FS, 0.35), side: THREE.DoubleSide, transparent: true, depthWrite: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, ...them })); m.frustumCulled = false; m.renderOrder = order; g.add(m); };
    lop({ THAN: 1 }, 3); lop({ RIA: '1.8', LUI: '.0012', MUC: 1 }, 3.1, { side: THREE.BackSide }); lop({ HON: 1 }, 3.2, { depthWrite: false, side: this.n === NR ? THREE.FrontSide : THREE.DoubleSide }); lop({ RIA: '4.4', LUI: '.035' }, 3.4, { side: THREE.BackSide, depthWrite: false }); if (this.hao) lop({ HAO: 1 }, 3.6, { side: THREE.BackSide, depthWrite: false }); g.visible = false; this.scene.add(g); return { g, B, u };
  }
  begin() { this.i = 0; }
  lay(tan = 0, hien = 1, gam = 0) { const o = this.L[this.i] || (this.L[this.i] = this.tao()); this.i++; o.u.uTan.value = tan; o.u.uHien.value = hien; o.u.uGam.value = gam; return o; }
  end(nhe) { for (let i = 0; i < this.L.length; i++) { const g = this.L[i].g; g.visible = i < this.i; if (g.children[4]) g.children[4].visible = !nhe; } }
}
export const dat = (B, i, m) => { const e = m.elements, j = i * 12; B[j] = e[0]; B[j + 1] = e[4]; B[j + 2] = e[8]; B[j + 3] = e[12]; B[j + 4] = e[1]; B[j + 5] = e[5]; B[j + 6] = e[9]; B[j + 7] = e[13]; B[j + 8] = e[2]; B[j + 9] = e[6]; B[j + 10] = e[10]; B[j + 11] = e[14]; };
const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), eu = new THREE.Euler(), q1 = new THREE.Quaternion(), v1 = V3(), v2 = V3();
/** Ma trận từ vị trí, góc quay (ngang, dọc, nghiêng) và cỡ. */
export const MT = (out, x, y, z, ry, rx, rz, s) => out.compose(v1.set(x, y, z), q1.setFromEuler(eu.set(rx, ry, rz, 'YXZ')), v2.set(s, s, s));

/** Hàm dưới của đầu lâu; k: độ há 0..1, há thì trễ hẳn xuống cho nhìn rõ từ trên cao. */
const haMieng = (k) => MT(new THREE.Matrix4(), 0, HAM[1] - 0.27 * k, HAM[2] + 0.04 * k, 0, 0.42 * k, 0, 1);
const VETK = C('#8fd6ff');
export class LinhVat {
  constructor(scene, phep, vet, view) { this.phep = phep; this.vet = vet; this.rong_ = new Kho3(scene, view, hinhRong, NR, '#22d07a', '#c4ff66', false, 0.74); this.so = new Kho3(scene, view, hinhDauLau, 2, '#19d488', '#b6ffd8', false, 0.7); this.kh = new Kho3(scene, view, hinhKhien, 2, '#2f9dff', '#c4f0ff', false, 0.8); this.vom = new Kho3(scene, view, hinhVom, 20, '#3fb4ff', '#d8f6ff', false); this.tr = new Kho3(scene, view, hinhTrong, 3, '#ff5a4a', '#ffd9a8', false, 0.9); this.mat_ = new Kho3(scene, view, hinhMat, 7, '#d01a5a', '#ffb0c8', false, 0.8); this.tia = new KhoTia(scene); this.kho = [this.rong_, this.so, this.kh, this.vom, this.tr, this.mat_, this.tia]; this.xoa(); }
  xoa() { this.laus = new Map(); this.lon = []; this.tuong = []; this.go = []; }
  lamNong() { for (const k of this.kho) if (!k.L.length) k.L.push(k.tao()); }
  begin() { for (const k of this.kho) k.begin(); }
  end() { for (const k of this.kho) k.end(this.phep.nhe); }

  // ---- mắt vực thẳm ----
  /** Máy chủ báo tia thứ i đang chiếu theo góc a (L = 0: mới gom năng lượng). */
  chieuMat(h, a, i, L, w) { const m = h.mat ||= { a, mo: 0, gam: 0, T: [], ne: 0 }; if (!L) { m.T.length = 0; m.cho = 0.3; m.dich = a; return; } const t = m.T[i] ||= { a, k: 0 }; t.dich = a; t.L = L; t.w = w; t.con = 0.2; m.cho = 0; if (!i) m.dich = a; }
  mat(h, m, face, T, dt) {
    const ph = this.phep, hx = h.x, hz = h.z; if (m.cho > 0) m.cho -= dt; let on = false, manh = 0; for (const t of m.T) if (t) { if (t.con > 0) { t.con -= dt; on = true; } t.k = cl(t.k + (t.con > 0 ? dt * 10 : -dt * 6)); t.a += lech(t.a, t.dich) * Math.min(1, dt * 14); manh = Math.max(manh, t.k); } const tich = m.cho > 0, dich = on || tich ? m.dich : face; m.a += lech(m.a, dich) * Math.min(1, dt * (on || tich ? 13 : 3.5));
    m.mo += ((on || tich ? 1 : 0.34 + 0.10 * Math.sin(T * 1.3)) - m.mo) * Math.min(1, dt * (on || tich ? 13 : 4)); m.gam += ((on ? 1 : tich ? 0.55 : 0) - m.gam) * Math.min(1, dt * 11); if (!on && !tich && (m.nhay = (m.nhay ?? 2) - dt) < 0) { m.nhay = 2 + Math.random() * 2.5; m.chop = 0.16; } if (m.chop > 0) { m.chop -= dt; m.mo *= 0.55; }
    const co = 0.56 * (1 + 0.10 * m.gam), rung = on ? 0.018 * Math.sin(T * 71) : 0, q = lech(YAW, m.a), yaw = YAW + Math.max(-0.62, Math.min(0.62, q)), giat = 0.16 * m.gam, x = hx - Math.sin(YAW) * 0.55 - Math.sin(m.a) * giat, z = hz - Math.cos(YAW) * 0.55 - Math.cos(m.a) * giat, y = 2.72 + 0.07 * Math.sin(T * 1.9) + rung, ng = mix(-0.34, -0.06, m.gam), k = this.mat_.lay(0, 1, m.gam), G = MT(new THREE.Matrix4(), x, y, z, yaw, ng, rung * 2, co), B = k.B, dua = on || tich ? 0 : 0.22 * Math.sin(T * 0.9) * Math.sin(T * 0.37);
    dat(B, 0, m1.copy(G).multiply(MT(m2, 0, 0, 0, Math.max(-0.34, Math.min(0.34, q * 0.3)) + dua, 0.10 * m.gam, 0, 1))); dat(B, 1, m1.copy(G).multiply(MT(m2, 0, 0, 0, 0, mix(-0.05, -0.88, m.mo), 0, 1))); dat(B, 2, m1.copy(G).multiply(MT(m2, 0, 0, 0, 0, mix(0.05, 0.62, m.mo), 0, 1))); m.quay = (m.quay || 0) + dt * (0.5 + 5.5 * m.gam); dat(B, 3, m1.copy(G).multiply(MT(m2, 0, 0, -0.15, 0, 0, m.quay, 1 + 0.10 * m.gam)));
    // ba mắt con: lúc rảnh bay quanh, lúc bắn dàn thành tam giác làm thấu kính trước mặt
    const sx = Math.sin(m.a), sz = Math.cos(m.a), g = sm(m.gam * 1.4), lx = hx + sx * 1.05, lz = hz + sz * 1.05, ly = 1.25; for (let i = 0; i < 3; i++) { const v = m.quay * 0.9 + T * 0.8 + i / 3 * TAU, R = 0.52, ax = lx + sz * Math.cos(v) * R, ay = ly + Math.sin(v) * R, az = lz - sx * Math.cos(v) * R, u = T * 1.1 + i / 3 * TAU, bx = hx + Math.sin(u) * 1.25, by = 1.75 + 0.18 * Math.sin(T * 2 + i * 2), bz = hz + Math.cos(u) * 1.25; dat(B, 4 + i, MT(m1, mix(bx, ax, g), mix(by, ay, g), mix(bz, az, g), YAW + lech(YAW, m.a) * g * 0.75, -0.2 * (1 - g), 0, 0.26)); }
    ph.dat(K.AN, hx, hz, 1.5, M.mau, 0.30 + 0.5 * m.gam, { q: 0.6, w: 6, seed: 2.2, op: 0.1 }); if (m.gam > 0.05) ph.cao.put(K.NO, lx, ly, lz, 0.34 + 0.22 * m.gam, M.mau, 0.8 * m.gam, { q: 0.22 + 0.05 * Math.sin(T * 40), seed: 2, op: 0 });
    const A = this.va ||= V3(), D = this.vd ||= V3(); if (m.gam > 0.3) { A.set(x + Math.sin(yaw) * 0.5, y - 0.05, z + Math.cos(yaw) * 0.5); D.set(lx, ly, lz); this.tia.lay(A, D, 0.10, cl(m.gam * 1.3 - 0.3), 0); } // mắt mẹ rót xuống thấu kính
    if (tich) for (let i = 0; i < 2; i++) if (Math.random() < dt * 45) { const v = Math.random() * TAU, r = 1.6; ph.parts.add({ x: lx + Math.sin(v) * r, y: ly + (Math.random() - 0.3) * 1.4, z: lz + Math.cos(v) * r, vx: -Math.sin(v) * 5.5, vz: -Math.cos(v) * 5.5, g: 0, life: 0.28, size: 0.10, col: i ? M.tim : M.mau, stretch: 2.6 }); }
    m.T.forEach((t, i) => { if (!t || t.k < 0.02) return; const tx = Math.sin(t.a), tz = Math.cos(t.a), dau = i ? 0.8 : 1; if (i) { D.set(hx + tx * 1.05, ly, hz + tz * 1.05); A.set(x, y - 0.1, z); this.tia.lay(A, D, 0.075, t.k, 0); ph.cao.put(K.NO, D.x, ly, D.z, 0.38, M.mau, 0.8 * t.k, { q: 0.24, seed: i, op: 0 }); A.copy(D); } else A.set(lx, ly, lz); const ex = hx + tx * t.L, ez = hz + tz * t.L; D.set(ex, 0.75, ez); const day = Math.max(0.22, t.w * 0.62) * dau; this.tia.lay(A, D, day * (0.94 + 0.06 * Math.sin(T * 55)), t.k); 
      t.ne = (t.ne || 0) - dt; if (t.ne < 0 && t.con > 0) { t.ne = ph.nhe ? 0.16 : 0.08; const d = 1.6 + Math.random() * (t.L - 2), X = hx + tx * d, Z = hz + tz * d, s = Math.random() * 9; ph.them(0.9, (u) => ph.dat(K.NUT, X, Z, day * 1.7, M.mau, 0.85 * (1 - u), { q: 0.4 + u * 0.4, seed: s, op: 0.7 })); ph.them(0.34, (u) => ph.dung(K.LUA, X, 0, Z, day * 0.9 * (1 - 0.4 * u), 1.5, Math.random() < 0.5 ? M.mau : M.tim, 0.9, { q: u, seed: s })); } // đất nứt cháy dọc đường tia
      if (Math.random() < dt * 60 && t.con > 0) { const d = 1 + Math.random() * (t.L - 1.2), v = (Math.random() - 0.5) * 7; ph.parts.add({ x: hx + tx * d, y: 1, z: hz + tz * d, vx: tz * v, vz: -tx * v, vy: 2, g: 5, life: 0.45, size: 0.09, col: Math.random() < 0.5 ? M.tim : M.mau, stretch: 2.4 }); } if (t.con > 0) ph.cao.put(K.NO, ex, 0.8, ez, 0.5 + 0.2 * Math.random(), M.mau, 0.75 * t.k, { q: 0.2 + 0.25 * Math.random(), seed: i + 4, op: 0 }); });
  }

  // ---- khiên thánh ----
  khien(h, o, T, dt) {
    const ph = this.phep, m = o.m, x = h.x, z = h.z; o.hienN = (o.hienN ?? 0) + ((o.n ? 1 : 0) - (o.hienN ?? 0)) * Math.min(1, dt * 7); o.huc = Math.max(0, (o.huc || 0) - dt * 2.6); ph.dat(K.AN, x, z, 1.25, M.oan, (0.2 + 0.35 * o.hienN) * m, { q: 0.6, w: 5, seed: 0.9, op: 0.05 });
    const bung = Math.sin(o.huc * PI), k = this.kh.lay(0, 0.68 + 0.32 * Math.max(o.hienN, bung), 0); o.goc = (o.goc || 0) + dt * (2.3 + 9 * bung); for (let i = 0; i < 2; i++) { const a = o.goc + i * PI, R = 1.1 + 0.95 * bung, sx = x + Math.sin(a) * R, sz = z + Math.cos(a) * R, y = 0.98 + Math.sin(T * 2.6 + i * 2) * 0.10; dat(k.B, i, MT(m1, sx, y, sz, a, -0.10, Math.sin(T * 2 + i) * 0.08, Math.max(0.001, (0.98 + 0.12 * bung) * m))); this.vet.them(`kh${h.p?.slot ?? h.slot ?? 0}_${i}`, [sx, y + 0.45, sz], [sx, y - 0.55, sz], VETK, bung > 0.15 ? bung * 0.8 : 0); if (m > 0.5 && Math.random() < dt * 7) ph.parts.add({ x: sx, y: y - 0.5, z: sz, vy: -0.3, g: -0.5, life: 0.7, size: 0.08, col: M.oan }); }
    if (o.hienN < 0.05) return;
    const c = cl(o.hienN) * m, v = this.vom.lay(0, 0.55 * c, 0); m2.makeRotationY(T * 0.35); for (let f = 0; f < 20; f++) { v1.copy(MANH[f]).applyMatrix4(m2).multiplyScalar(1.28); m1.copy(m2).scale(v2.set(1.28, 1.28, 1.28)).setPosition(x + v1.x, 0.95 + v1.y, z + v1.z); dat(v.B, f, m1); }
  }
  /** Đỡ đòn: sáu tấm khiên dựng lên thành vòng, đẩy ra ngoài rồi tan. */
  vo(h, r) {
    const ph = this.phep, { x, z } = h; this.tuong.push({ h, x, z, t: 0, r, a: Math.random() * TAU }); ph.cham(x, z, r, M.oan, { nut: 0.7, manh: 1 }); ph.them(0.5, (u) => { ph.dat(K.SONG, x, z, r * (0.3 + 0.9 * ra(u)), M.oan, 1, { q: u, w: 0.4, seed: 1 }); ph.dat(K.SONG, x, z, r * (0.1 + 0.75 * ra(u)), M.trang, 0.6, { q: u, w: 0.18, seed: 2 }); }); ph.tan(12, { kind: F.SHARD, x, y: 0.9, z, col: M.oan, size: 0.12, life: 0.7, g: 12, op: 1, spin: 9 }, r * 2.2, 5); ph.rung?.(0.35);
  }
  stepTuong(T, dt) {
    for (const o of this.tuong) { o.t += dt; const t = o.t, len = ra(t / 0.12), day = ra((t - 0.07) / 0.30), tan = sm((t - 0.36) / 0.30), R = mix(0.85, o.r * 0.92, day), S = 1.18 * len;
      for (let q = 0; q < 3; q++) { const k = this.kh.lay(tan, 1 - 0.3 * tan, 0); for (let i = 0; i < 2; i++) { const a = o.a + (q * 2 + i) / 6 * TAU; dat(k.B, i, MT(m1, o.x + Math.sin(a) * R, 0.80 * S - 0.10 * (1 - len), o.z + Math.cos(a) * R, a, -0.12 + 0.22 * day, 0, Math.max(0.001, S))); } } }
    this.tuong = this.tuong.filter((o) => o.t < 0.66);
  }

  // ---- trống da quỷ ----
  /** Một hồi trống. h: người đánh; to: nhịp thứ ba, trống lớn hơn. */
  danhTrong(h, to) { this.go = this.go.filter((o) => o.h !== h); this.go.push({ h, to, t: 0 }); }
  stepTrong(T, dt) {
    for (const o of this.go) { o.t += dt; const t = o.t, n = o.to ? 3 : 2, nh = 0.13, dai = o.to ? 0.95 : 0.75, tan = sm((t - dai + 0.26) / 0.26), S = (o.to ? 1.10 : 0.86) * (0.6 + 0.4 * ra(t / 0.09)), i = Math.floor(t / nh), dap = i < n ? Math.exp(-(t - i * nh) * 22) : Math.exp(-(t - (n - 1) * nh) * 14), x = o.h.x - Math.sin(YAW) * 1.5, z = o.h.z - Math.cos(YAW) * 1.5, y = (o.to ? 1.95 : 1.70) + 0.06 * Math.sin(T * 4), k = this.tr.lay(tan, 1, dap); MT(m2, x, y, z, YAW, -0.38 - 0.10 * dap, 0, S * (1 + 0.13 * dap)); dat(k.B, 0, m2);
      for (const s of [-1, 1]) { const luot = (i % 2 ? 1 : -1) === s || i >= n, gan = i < n && luot ? Math.abs(Math.cos(cl((t - i * nh) / nh) * PI / 2)) : 0.12; dat(k.B, s < 0 ? 1 : 2, m1.copy(m2).multiply(MT(new THREE.Matrix4(), s * 0.62, 0.34 + 0.42 * (1 - gan), 1.02, s * 0.52, mix(0.75, -0.42, gan), 0, 1.05))); } }
    this.go = this.go.filter((o) => o.t < (o.to ? 0.95 : 0.75));
  }

  // ---- đầu lâu cười ----
  nay(id, x0, z0, x1, z1, s, n) { const nho = n >= 10, o = this.laus.get(id) || {}; Object.assign(o, { x0, z0, x1, z1, s, n: nho ? 0 : n, nho, t: 0, cham: 0 }); this.laus.set(id, o); }
  stepLau(T, dt) {
    const ph = this.phep; for (const [id, o] of this.laus) {
      o.t += dt; const u = cl(o.t / o.s), n = o.n, S = o.nho ? 0.44 : 0.66 + n * 0.035, cao = (o.nho ? 0.75 : 1.0) + Math.hypot(o.x1 - o.x0, o.z1 - o.z0) * 0.16, x = mix(o.x0, o.x1, u), z = mix(o.z0, o.z1, u), y = 0.45 * S + Math.sin(u * PI) * cao, r = o.nho ? 0.85 : 1.05 + n * 0.14, di = Math.atan2(o.x1 - o.x0, o.z1 - o.z0);
      if (u >= 1 && !o.cham) { o.cham = 1; ph.them(0.45, (v) => { ph.cao.put(K.NO, o.x1, 0.6, o.z1, r * 0.85, M.hon, 0.9, { q: 0.05 + v * 0.9, seed: n, op: 0.4 }); ph.dat(K.SONG, o.x1, o.z1, r * (0.35 + 0.95 * ra(v)), M.hon, 1, { q: v, w: 0.4, seed: n }); }); const X = o.x1, Z = o.z1; ph.them(1, (v) => ph.dat(K.NUT, X, Z, r * 0.9, M.hon, 1, { q: v, seed: n * 1.3, op: 0.9 })); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + n; ph.them(0.42, (v) => ph.dung(K.LUA, X + Math.sin(a) * r * 0.7, 0, Z + Math.cos(a) * r * 0.7, 0.22 * Math.min(1, v * 9), 1.4, M.hon, 1, { q: v, seed: i + n })); } ph.tan(9 + n, { x: X, y: 0.5, z: Z, col: M.hon, size: 0.11, life: 0.55, g: 7, stretch: 2.2 }, r * 3.4, 5); ph.rung?.(0.06 + n * 0.02); ph.tieng?.('cuoi', 0.6); }
      if (o.t > o.s + 0.09) { this.laus.delete(id); this.lon.push({ x: o.x1, z: o.z1, t: 0, S }); this.no(o.x1, o.z1, r); continue; } // không còn cú nảy nào nữa: cú cuối
      const nen = u > 0.9 ? 1 - (u - 0.9) * 2.4 : 1, ha = u < 0.86 ? 0.30 + 0.34 * Math.abs(Math.sin(T * 17)) * sm(u * 5) + 0.18 * Math.sin(u * PI) : 0.52 * (1 - (u - 0.86) / 0.14), yaw = YAW + Math.max(-1, Math.min(1, lech(YAW, di))) * 0.75, k = this.so.lay(0, 1, 0.5 + 0.5 * Math.sin(u * PI)); MT(m2, x, y * nen, z, yaw, mix(-0.45, 0.42, u), Math.sin(u * 7 + n * 2) * 0.22, S); dat(k.B, 0, m2); dat(k.B, 1, m1.copy(m2).multiply(haMieng(ha * 1.7)));
      ph.dat(K.AN, o.x1, o.z1, r, M.hon, 0.55 * u, { q: 0.6, w: 3, seed: 0.5, op: 0.05 }); for (let i = 1; i < 5; i++) { const v = u - i * 0.07; if (v < 0) break; ph.cao.put(K.NO, mix(o.x0, o.x1, v), 0.45 * S + Math.sin(v * PI) * cao + 0.15, mix(o.z0, o.z1, v), S * (0.72 - i * 0.12), M.hon, 0.8 - i * 0.16, { q: 0.25 + i * 0.13, seed: i, op: 0.12 }); } if (Math.random() < dt * 22) ph.parts.add({ x: x + (Math.random() - 0.5) * 0.6, y: y + 0.3, z: z + (Math.random() - 0.5) * 0.6, vy: 0.9, g: -1.4, drag: 1, life: 0.6, size: 0.10, col: M.hon });
    }
    for (const o of this.lon) { o.t += dt; const t = o.t, tan = sm((t - 0.24) / 0.26), S = o.S * (1 + 0.28 * ra(t / 0.12)), cuoi = Math.abs(Math.sin(t * 22)), g = this.so.lay(tan, 1 - 0.2 * tan, 0.6); MT(m2, o.x, 0.5 * S + 0.25 * ra(t / 0.3), o.z, YAW, -0.15, Math.sin(t * 22) * 0.06, S); dat(g.B, 0, m2); dat(g.B, 1, m1.copy(m2).multiply(haMieng(0.1 + 0.9 * cuoi))); }
    this.lon = this.lon.filter((o) => o.t < 0.5);
  }
  /** Cú cuối: đầu lâu cười thêm một tràng ngắn rồi tan. */
  no(x, z, r) { const ph = this.phep; ph.them(0.5, (u) => ph.dat(K.SONG, x, z, r * (0.4 + 0.95 * ra(u)), M.hon, 0.9, { q: u, w: 0.35, seed: 4 })); ph.tan(8, { x, y: 0.6, z, col: M.hon, size: 0.10, life: 0.6, g: 7, stretch: 2.2 }, r * 2.6, 5); ph.rung?.(0.16); }

  // ---- rồng ----
  /** o: { x, z, a, t, con, co, tan (1 còn nguyên, 0 tan hết), D: vệt đầu đã qua [x, y, z] mới nhất trước } */
  rong(o, T, dt) {
    const ph = this.phep, co = o.co * 1.05, t = o.t, D = o.D ||= []; o.y = o.con > 0 ? (t < 0.42 ? mix(-1.4, 2.15, ra(t / 0.42)) : mix(o.y, 1.55 + 0.55 * Math.sin((t - 0.42) * 3.9 + 1.2), Math.min(1, dt * 7))) : o.y + (o.len = (o.len || 2) + dt * 16) * dt; const l = D[0]; if (!l || Math.hypot(l[0] - o.x, l[1] - o.y, l[2] - o.z) > 0.10) { D.unshift([o.x, o.y, o.z]); if (D.length > 170) D.pop(); }
    const k = this.rong_.lay(1 - o.tan, 1, t < 0.9 ? 1 : 0.25 + 0.25 * Math.sin(T * 3)), P = o.P ||= Array.from({ length: DS + 1 }, () => V3()), sx = Math.cos(o.a), sz = -Math.sin(o.a); let di = 0, j = 0, cu = [o.x, o.y, o.z];
    for (let i = 0; i <= DS; i++) { const can = i * BUOC * co; let A = j ? D[j - 1] : cu, B = D[j]; while (B) { const d = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); if (di + d >= can) { const f = d ? (can - di) / d : 0; P[i].set(mix(A[0], B[0], f), mix(A[1], B[1], f), mix(A[2], B[2], f)); break; } di += d; j++; A = B; B = D[j]; } if (!B) { const e = D[D.length - 1] || cu; P[i].set(e[0], e[1] - (can - di), e[2]); } } // chưa ra hết thì phần đuôi còn dưới đất
    for (let i = 1; i <= DS; i++) { const w = Math.min(1, i / 6), u = i / DS, s = Math.sin(i * 0.52 - T * 6.5) * 0.34 * w * co, A = P[i - 1], B = P[i], dx = A.x - B.x, dz = A.z - B.z, q = Math.hypot(dx, dz); if (q > 0.02) { o.nx = dz / q; o.nz = -dx / q; } else { o.nx ??= sx; o.nz ??= sz; } (o.S ||= [])[i] = [o.nx * s, Math.cos(i * 0.40 - T * 5) * 0.16 * w * (1 - u * 0.4), o.nz * s]; } for (let i = 1; i <= DS; i++) { P[i].x += o.S[i][0]; P[i].y += o.S[i][1]; P[i].z += o.S[i][2]; }
    const Z = V3(), Y = V3(), X = V3(), up = V3(0, 1, 0), khung = (i, out, s) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(DS, i + 1)]; Z.subVectors(a, b).normalize(); if (Math.abs(Z.y) > 0.985) up.set(Math.sin(o.a) * -1, 0.1, Math.cos(o.a) * -1); else up.set(0, 1, 0); X.crossVectors(up, Z).normalize(); Y.crossVectors(Z, X); out.makeBasis(X.multiplyScalar(s), Y.multiplyScalar(s), Z.multiplyScalar(s)).setPosition(P[i]); }; const B = k.B, FR = this.fr ||= Array.from({ length: DS }, () => new THREE.Matrix4()); for (let i = 0; i < DS; i++) { khung(i, FR[i], co); dat(B, i, FR[i]); }
    const ho = t < 0.9 ? 0.55 : 0.20 + 0.22 * Math.abs(Math.sin(T * 4.2)), dau = m2.copy(FR[0]).multiply(MT(m1, 0, 0.05, 0.22, Math.sin(T * 6.5) * 0.10, 0.10 + 0.06 * Math.sin(T * 4), Math.sin(T * 3.1) * 0.10, 1.12)); dat(B, R_DAU, dau); dat(B, R_HAM, m1.copy(dau).multiply(MT(new THREE.Matrix4(), 0, -0.02, 0.05, 0, ho, 0, 1)));
    for (let q = 0; q < 4; q++) { const s = q % 2 ? -1 : 1, i = CHAN_O[q >> 1], r = bk(i / (DS - 1)); dat(B, R_CHAN + q, new THREE.Matrix4().copy(FR[i]).multiply(MT(m1, s * r * 0.70, -r * 0.30, 0, 0, Math.sin(T * 7 + q * 1.7) * 0.42 - 0.15, 0, 1.15))); } const nx = Math.sin(o.a), nz = Math.cos(o.a), ny = Math.max(0.35, o.y + 0.12 + 0.12 * Math.sin(T * 5)), px = o.x + nx * 2.35 * co, pz = o.z + nz * 2.35 * co; MT(m1, px, ny, pz, o.a, 0, T * 4, co * (0.9 + 0.12 * Math.sin(T * 8)) * cl(t * 3)); dat(B, R_NGOC, m1);
    // ánh ngọc, bóng dưới đất, dịch bệnh để lại
    ph.cao.put(K.NO, px, ny, pz, 0.55 * co, M.doc, 0.55 * o.tan, { q: 0.35, seed: 3, op: 0 }); for (let i = 1; i < DS; i += 3) { const p = P[i]; if (p.y < 0.1) continue; ph.phu(p.x, p.z, bk(i / DS) * 2.0 * co, 0.42 * o.tan); if (i % 6 === 1) ph.dat(K.XOAY, p.x, p.z, 1.15 * co * (1 - i / DS * 0.5), M.lucdiep, 0.5 * o.tan, { q: 0.4, w: 3, seed: i, op: 0.4 }); }
    if (Math.random() < dt * 60) ph.parts.add({ x: px + (Math.random() - 0.5) * 0.5, y: ny + (Math.random() - 0.5) * 0.5, z: pz + (Math.random() - 0.5) * 0.5, vx: nx * 3, vz: nz * 3, vy: 0.8, g: -0.5, drag: 2.5, life: 0.6, size: 0.12, col: Math.random() < 0.5 ? M.lucdiep : M.doc, stretch: 1.5 }); if (Math.random() < dt * 34) { const p = P[2 + (Math.random() * (DS - 4) | 0)]; if (p.y > 0.2) ph.parts.add({ kind: F.PUFF, x: p.x, y: 0.25, z: p.z, vy: 0.5, g: -0.2, drag: 1, size: 0.32, grow: 0.7, life: 0.9, col: M.doc, op: 0.4, alpha: 0.4 }); }
  }
}
