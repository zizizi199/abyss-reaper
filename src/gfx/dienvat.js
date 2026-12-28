// Động tác của quái không mang dáng người, tính thẳng bằng công thức. Cây xương từng con xem tools/nhanvat/vat.py.
import { E, ST } from '../sim/data.js';

const mix = (a, b, t) => a + (b - a) * t, cl = (t) => Math.min(1, Math.max(0, t)), out = (t) => 1 - (1 - cl(t)) ** 3, sm = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, near = (dt, k) => 1 - Math.exp(-dt * k), TAU = Math.PI * 2;
export const VAT = { [E.CHUOT]: chuot, [E.NHEN]: nhen, [E.BANTAY]: tay, [E.GUONG]: guong, [E.BO]: bo, [E.DENLONG]: den };
/** Quãng đường mỗi vòng bước chân, tính bằng mét. */
const SAI = { [E.CHUOT]: 0.95, [E.NHEN]: 1.05, [E.BANTAY]: 1.1, [E.BO]: 1.15 };
const X = (q, b, a) => q.push([b, 1, 0, 0, a]), Y = (q, b, a) => q.push([b, 0, 1, 0, a]), Z = (q, b, a) => q.push([b, 0, 0, 1, a]);

/** Trả về độ cao chân so với mặt sân. s: { st: trạng thái, t: tiến độ, v: tốc độ, ph: nhịp bước, T: giờ, id, cao } */
export function dienVat(f, e, t, x, z, dt, T, co, loai) {
  const r = f.roi, q = r.them, st = e.state, v = f.v; f.ph = (f.ph ?? f.id * 1.7) + dt * v / (SAI[e.type] || 1) / co * TAU; f.dv = mix(f.dv || 0, v, near(dt, 5)); f.di = mix(f.di || 0, v > 0.35 && st !== ST.STUN ? 1 : 0, near(dt, 10));
  const s = { st, t, v: f.dv, k: f.di, ph: f.ph, T: T + f.id * 1.37, cao: loai.head.cao * co, y: 0, lx: 0, ep: 1 }; VAT[e.type](q, s, f);
  f.gv += (-f.g * 220 - f.gv * 16) * dt; f.g = Math.max(-0.5, Math.min(0.5, f.g + f.gv * dt)); if (Math.abs(f.g) > 0.002) q.push([0, 0, 0, 1, f.g * 0.8], [0, 1, 0, 0, -Math.abs(f.g) * 0.5]); if (st === ST.STUN) q.push([0, 1, 0, 0, -0.35 * Math.sin(t * Math.PI)]);
  r.nghieng[0] = Math.sin(r.yaw) * s.lx; r.nghieng[1] = Math.cos(r.yaw) * s.lx; r.ep = s.ep; r.co = co; r.x = x; r.y = s.y; r.z = z; r.tinh(dt); return s.y;
}
const troi = (s, h) => { if (s.st === ST.RISE) s.y = -h * (1 - out(s.t)); };

function chuot(q, s) { // phi nước đại: hai chân trước rồi hai chân sau
  const { st, t, k, ph, T } = s, a = Math.sin(ph), b = Math.sin(ph + 2.3); let cui = 0.04 * Math.sin(T * 5), dau = 0.12 * Math.sin(T * 3.1) * (1 - k);
  if (st === ST.WIND) { cui = 0.28 * out(t * 1.4); dau = -0.3 * out(t); s.lx = -0.12 * out(t); s.y = 0; } else if (st === ST.HIT) { const p = Math.sin(cl(t * 1.3) * Math.PI); s.y = 0.22 * p; s.lx = 0.35 * p; cui = -0.2 * p; dau = 0.45 * p; }
  X(q, 0, -0.16 * a * k + cui * 0.4); X(q, 1, 0.2 * b * k + cui); X(q, 2, -0.16 * b * k - cui * 0.8 + dau); s.y += Math.max(0, Math.sin(ph + 0.8)) * 0.07 * k;
  for (const [i, w] of [[6, 0], [8, 0.5], [10, 2.5], [12, 3]]) { const w1 = Math.sin(ph + w); X(q, i, -0.85 * w1 * k - (st === ST.WIND && i < 10 ? 0.3 * out(t) : 0)); X(q, i + 1, 0.7 * Math.max(0, Math.cos(ph + w)) * k); }
  for (let i = 3; i < 6; i++) Y(q, i, 0.35 * Math.sin(T * 6 - i * 1.1 + ph * 0.3)); Z(q, 14, 0.12 * Math.sin(T * 9)); Z(q, 15, -0.12 * Math.sin(T * 9 + 1)); troi(s, s.cao);
}
/** Chân nhiều đốt: hai nhóm chân thay phiên nhấc. n: số cặp, w: biên độ quét, h: biên độ nhấc. */
function chan(q, n, k, ph, w, h) { for (let i = 0; i < n; i++) for (const sd of [1, -1]) { const b = 2 + 4 * i + (sd > 0 ? 0 : 2), p = ph + ((i + (sd > 0 ? 0 : 1)) % 2) * Math.PI + i * 0.35, len = Math.max(0, Math.cos(p)); Y(q, b, -sd * w * Math.sin(p) * k); Z(q, b, sd * h * len * k); Z(q, b + 1, -sd * h * 0.7 * len * k); } }
function nhen(q, s) {
  const { st, t, k, ph, T } = s; chan(q, 4, k, ph, 0.32, 0.4); let ng = 0, tr = 0; // ng: ngửa thân, tr: hai chân trước giơ lên
  if (st === ST.WIND) { ng = 0.42 * out(t * 1.3); tr = out(t * 1.5); s.y = 0.12 * out(t); } else if (st === ST.HIT) { ng = mix(0.42, -0.3, out(t * 2)); tr = 1 - out(t * 2); s.lx = 0.12; } else if (st === ST.REST) ng = -0.3 * (1 - sm(t * 1.6));
  X(q, 0, -ng + 0.03 * Math.sin(T * 2.6)); for (const [b, sd] of [[2, 1], [4, -1]]) { Z(q, b, sd * 0.75 * tr); X(q, b, -0.55 * tr); Z(q, b + 1, sd * (0.35 * tr + 0.1 * Math.sin(T * 20) * tr)); } for (const b of [6, 8, 10, 12, 14, 16]) X(q, b, ng * 0.8);
  X(q, 1, 0.09 * Math.sin(T * 2.1)); Z(q, 1, 0.12 * Math.sin(T * 1.3)); s.y += 0.03 * Math.abs(Math.sin(ph)) * k; troi(s, s.cao);
}
function tay(q, s, f) { // năm ngón thay nhau bước; lặn xuống đất rồi trồi lên chộp
  const { st, t, k, ph, T } = s, H = s.cao * 1.15; let xoe = 0, nam = 0;
  if (st === ST.WIND) { const p = t < 0.5 ? sm(t * 2.1) : 1; s.y = -H * p; nam = p * 0.5; X(q, 0, 0.3 * Math.sin(p * Math.PI)); } else if (st === ST.HIT) { const p = out(t * 2.2); s.y = mix(-H, 0.35, p); xoe = 1; X(q, 0, -0.75 * p); } else if (st === ST.REST) { const p = sm(t * 1.7); s.y = 0.35 * (1 - p); nam = Math.sin(Math.min(1, t * 1.6) * Math.PI) * 1; xoe = 1 - sm(t * 6); X(q, 0, -0.75 * (1 - p)); }
  for (let i = 0; i < 5; i++) { const b = 2 + 3 * i, p = ph + i * 2.51, len = Math.max(0, Math.cos(p)) * k, go = (1 - k) * 0.13 * Math.max(0, Math.sin(T * 5 - i * 0.7)); X(q, b, -0.38 * Math.sin(p) * k - 0.42 * len - go - 0.75 * xoe + 0.35 * nam); X(q, b + 1, 0.35 * len + go * 0.5 - 0.35 * xoe + 0.75 * nam); X(q, b + 2, 0.3 * len - 0.2 * xoe + 0.6 * nam); Y(q, b, (i - 2) * 0.16 * xoe); }
  X(q, 17, 0.3 * Math.sin(ph) * k + 0.5 * xoe); X(q, 1, 0.07 * Math.sin(T * 2.3) - 0.1 * Math.sin(ph * 2) * k); Z(q, 18, 0.35 * Math.sin(T * 4 + ph)); X(q, 18, 0.25 * Math.sin(T * 3.1)); s.y += st === ST.MOVE ? 0.04 * Math.abs(Math.sin(ph)) * k : 0; troi(s, H); void f;
}
function guong(q, s) {
  const { st, t, T } = s; s.y = 0.12 + 0.1 * Math.sin(T * 1.7); s.lx = Math.min(0.3, s.v * 0.1); Z(q, 0, 0.05 * Math.sin(T * 1.1)); let no = 0;
  if (st === ST.WIND) { s.lx = -0.28 * out(t * 1.4); s.y += 0.22 * out(t); no = 0.5 * out(t); Z(q, 0, 0.03 * Math.sin(T * 40) * t); } else if (st === ST.HIT) { s.lx = 0.3 * out(t * 2); s.y += 0.2; no = 1; } else if (st === ST.REST) s.y += 0.2 * (1 - t);
  for (let i = 1; i < 4; i++) { const w = Math.sin(T * 2.7 + i * 1.3); X(q, i, 0.14 * w + s.v * 0.14 + 0.3 * no); X(q, i + 3, 0.22 * Math.sin(T * 2.7 + i * 1.3 - 0.9) + s.v * 0.12 + 0.3 * no); Z(q, i, (i - 2) * 0.25 * no); } if (st === ST.RISE) s.y -= s.cao * (1 - out(t));
}
function bo(q, s) {
  const { st, t, k, ph, T } = s; chan(q, 3, k, ph, 0.34, 0.3); Z(q, 0, 0.05 * Math.sin(ph) * k); X(q, 1, 0.06 * Math.sin(ph * 2) * k + 0.05 * Math.sin(T * 2.2)); s.y = 0.05 * Math.abs(Math.sin(ph)) * k;
  if (st === ST.WIND) { const r = t * t; s.ep = 1 + 0.16 * r + 0.05 * Math.sin(T * (18 + 40 * t)) * t; s.y = 0.06 * r; X(q, 0, -0.16 * out(t * 2)); Z(q, 0, 0.05 * Math.sin(T * 55) * t); X(q, 1, -0.35 * out(t)); for (let i = 0; i < 3; i++) for (const sd of [1, -1]) Z(q, 2 + 4 * i + (sd > 0 ? 0 : 2), sd * 0.22 * r); } troi(s, s.cao);
}
function den(q, s) {
  const { st, t, T } = s; s.y = 0.62 + 0.12 * Math.sin(T * 2.2); s.lx = 0.1 + s.v * 0.07; let du = 0.1 * Math.sin(T * 2.6);
  if (st === ST.WIND) { s.y += 0.35 * out(t); s.lx = -0.45 * out(t); } else if (st === ST.HIT) { const p = Math.sin(cl(t * 1.15) * Math.PI); s.y += 0.35 * (1 - t) - 0.4 * p; s.lx = 0.75 * p; du = 0; } else if (st === ST.RISE) s.y -= 1.5 * (1 - out(t));
  Z(q, 0, du); Y(q, 1, 0.35 * Math.sin(T * 1.3)); X(q, 1, st === ST.HIT ? -0.35 : 0.06 * Math.sin(T * 3)); for (const [b, a] of [[2, 0.2], [3, 0.35]]) { Z(q, b, a * Math.sin(T * 7 - b)); X(q, b, a * Math.cos(T * 6.1 - b) - s.v * 0.12 - s.lx * 0.4); } for (let b = 4; b < 8; b++) { X(q, b, s.lx * 0.7 + s.v * 0.06 + 0.16 * Math.sin(T * 3.4 - b * 0.8)); Z(q, b, -du * 1.2 + 0.1 * Math.sin(T * 2.9 + b)); }
}
const BAY = { [E.GUONG]: 1, [E.DENLONG]: 1 };
/** Xác: con bò lật ngửa co chân, con bay rơi xuống nghiêng ngả. */
export function xacVat(c, dt) {
  const r = c.roi, q = r.them; q.length = 0; const u = c.t / c.life, p = out(c.t * 3.2); c.quay = (c.quay || 0) + dt * 5 * Math.exp(-c.t * 4); r.nghieng[0] = r.nghieng[1] = 0; let y = c.y;
  if (BAY[c.type]) { q.push([0, 1, 0, 0, -1.35 * p], [0, 0, 0, 1, c.spin * c.quay * 0.5]); y = Math.max(0.05, 0.8 * (1 - out(c.t * 2.4))) + c.y - r.k.hong * r.co * 0.85 * p; }
  else { q.push([0, 0, 0, 1, c.spin * 2.75 * p]); y = c.y + Math.sin(Math.min(1, c.t * 3.2) * Math.PI) * 0.35 + (0.32 - r.k.hong * r.co * 0.35) * p; const n = c.type === E.NHEN ? 4 : c.type === E.BO ? 3 : 0; for (let i = 0; i < n; i++) for (const sd of [1, -1]) { const b = 2 + 4 * i + (sd > 0 ? 0 : 2); q.push([b, 0, 0, 1, -sd * 0.55 * p + 0.1 * Math.sin(c.t * 30 + b) * (1 - u)], [b + 1, 0, 0, 1, -sd * 0.7 * p]); } if (c.type === E.BANTAY) for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) q.push([2 + 3 * i + j, 1, 0, 0, 0.55 * p]); }
  r.x = c.x; r.y = y; r.z = c.z; r.tinh(dt);
}
