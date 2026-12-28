// Bộ xương: đọc động tác, trộn động tác, lan truyền khớp, vải mềm. Không đụng tới WebGL nên chạy thử được bằng Node.
export const X = { hong: 0, lung: 1, nguc: 2, co: 3, dau: 4, donT: 5, tayT: 6, cangT: 7, banT: 8, ngonT: 9, donP: 10, tayP: 11, cangP: 12, banP: 13, ngonP: 14, duiT: 15, ongT: 16, chanT: 17, muiT: 18, duiP: 19, ongP: 20, chanP: 21, muiP: 22 };
/** Kéo cao người thêm một chút: nhìn chéo từ trên xuống ai cũng bị lùn đi. */
export const KEO = 1.12;
export const N = 23, CHA = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 8, 2, 10, 11, 12, 13, 0, 15, 16, 17, 0, 19, 20, 21];
const CON = { 6: 7, 7: 8, 8: 9, 11: 12, 12: 13, 13: 14, 15: 16, 16: 17, 19: 20, 20: 21 };

// ---- số học góc xoay trên mảng phẳng
export function mul(o, i, a, j, b, k) { const x = a[j], y = a[j + 1], z = a[j + 2], w = a[j + 3], u = b[k], v = b[k + 1], s = b[k + 2], t = b[k + 3]; o[i] = w * u + x * t + y * s - z * v; o[i + 1] = w * v - x * s + y * t + z * u; o[i + 2] = w * s + x * v - y * u + z * t; o[i + 3] = w * t - x * u - y * v - z * s; }
const inv = (o, i, a, j) => { o[i] = -a[j]; o[i + 1] = -a[j + 1]; o[i + 2] = -a[j + 2]; o[i + 3] = a[j + 3]; };
export function rot(o, i, q, j, x, y, z) { const a = q[j], b = q[j + 1], c = q[j + 2], w = q[j + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); o[i] = x + w * tx + b * tz - c * ty; o[i + 1] = y + w * ty + c * tx - a * tz; o[i + 2] = z + w * tz + a * ty - b * tx; }
/** Góc xoay ngắn nhất đưa hướng a tới hướng b. */
export function tu(o, i, ax, ay, az, bx, by, bz) { let d = ax * bx + ay * by + az * bz + 1, x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; if (d < 1e-5) { x = 0; y = 0; z = 1; d = 0; if (Math.abs(az) > 0.9) { x = 1; z = 0; } } const l = 1 / Math.sqrt(x * x + y * y + z * z + d * d); o[i] = x * l; o[i + 1] = y * l; o[i + 2] = z * l; o[i + 3] = d * l; }
/** Trộn dần o về b một khoảng t (nội suy tuyến tính rồi chuẩn hoá). */
function ve(o, i, b, j, t) { const s = o[i] * b[j] + o[i + 1] * b[j + 1] + o[i + 2] * b[j + 2] + o[i + 3] * b[j + 3] < 0 ? -t : t, r = 1 - t; let x = o[i] * r + b[j] * s, y = o[i + 1] * r + b[j + 1] * s, z = o[i + 2] * r + b[j + 2] * s, w = o[i + 3] * r + b[j + 3] * s; const l = 1 / Math.sqrt(x * x + y * y + z * z + w * w || 1); o[i] = x * l; o[i + 1] = y * l; o[i + 2] = z * l; o[i + 3] = w * l; }
const truc = (o, i, x, y, z, a) => { const s = Math.sin(a / 2); o[i] = x * s; o[i + 1] = y * s; o[i + 2] = z * s; o[i + 3] = Math.cos(a / 2); };

/** Kho động tác: góc xoay cục bộ từng khung hình. */
export class DongTac {
  constructor(buf) {
    const d = new DataView(buf), l = d.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, l))); this.huong = h.huong; this.clip = {};
    for (const [ten, c] of Object.entries(h.clip)) {
      const w = new Int16Array(buf.slice(4 + l + c.o, 4 + l + c.o + c.n * N * 8)), p = new Int16Array(buf.slice(4 + l + c.o + c.n * N * 8, 4 + l + c.o + c.n * (N * 8 + 6))), q = new Float32Array(c.n * N * 4), W = Float32Array.from(w, (v) => v / 32767), P = Float32Array.from(p, (v) => v / 8000), t = new Float32Array(4);
      for (let f = 0; f < c.n; f++) for (let b = 0; b < N; b++) { const i = (f * N + b) * 4; if (CHA[b] < 0) q.set(W.subarray(i, i + 4), i); else { inv(t, 0, W, (f * N + CHA[b]) * 4); mul(q, i, t, 0, W, i); } }
      this.clip[ten] = { ten, n: c.n, t: c.t, lap: c.lap, q, p: P, w: W };
    }
  }
}
/** Lấy dáng tại vị trí u (0..1) của động tác. */
function lay(c, u, q, p) {
  let f = c.lap ? (u - Math.floor(u)) * c.n : Math.min(1, Math.max(0, u)) * (c.n - 1); const a = Math.min(c.n - 1, Math.floor(f)), b = c.lap ? (a + 1) % c.n : Math.min(c.n - 1, a + 1); f -= a; const i = a * N * 4, j = b * N * 4;
  for (let k = 0; k < N * 4; k++) q[k] = c.q[i + k]; for (let k = 0; k < N; k++) ve(q, k * 4, c.q, j + k * 4, f);
  for (let k = 0; k < 3; k++) p[k] = c.p[a * 3 + k] * (1 - f) + c.p[b * 3 + k] * f;
}

/** Phần riêng của mỗi loại nhân vật: khớp, góc nắn từ dáng tranh về dáng chuẩn, chuỗi vải. */
export class Khung {
  constructor(head, dt) {
    this.vat = !!head.cha; this.cha = head.cha || CHA; this.head = head; this.J = Float32Array.from(head.khop.flat()); this.so = head.xuong; const J = this.J, al = this.al = new Float32Array(N * 4); for (let b = 0; b < N; b++) al[b * 4 + 3] = 1;
    if (!this.vat) for (const [b, c] of Object.entries(CON)) { const x = J[c * 3] - J[b * 3], y = J[c * 3 + 1] - J[b * 3 + 1], z = J[c * 3 + 2] - J[b * 3 + 2], l = Math.hypot(x, y, z), h = dt.huong[b]; tu(al, b * 4, x / l, y / l, z / l, ...h); }
    this.off = new Float32Array(N * 3); for (let b = 1; b < N; b++) for (let k = 0; k < 3; k++) this.off[b * 3 + k] = J[b * 3 + k] - J[this.cha[b] * 3 + k];
    // chân thẳng ra thì dài hơn dáng đứng trong tranh: nâng hông cho bàn chân chạm đất
    const L = (a, b) => Math.hypot(J[a * 3] - J[b * 3], J[a * 3 + 1] - J[b * 3 + 1], J[a * 3 + 2] - J[b * 3 + 2]); this.dai = L(15, 16) + L(16, 17); this.nang = this.dai - (J[15 * 3 + 1] - J[17 * 3 + 1]); if (this.vat) this.nang = 0; this.hong = this.J[1] + this.nang; // quái không dáng người: xương đặt thẳng theo hình, không nắn
    this.mem = head.mem.map((m) => { const n = m.diem.length, r = Float32Array.from(m.diem.flat()), len = []; for (let i = 1; i < n; i++) len.push(Math.hypot(r[i * 3] - r[i * 3 - 3], r[i * 3 + 1] - r[i * 3 - 2], r[i * 3 + 2] - r[i * 3 - 1])); return { ...m, n, r, len }; });
    this.nhip = {}; this.nhanh = 1; // sải chân mỗi vòng lặp tính bằng mét, để chân không trượt trên sân
  }
}
const Q = new Float32Array(N * 4), P = new Float32Array(3), T4 = new Float32Array(4), U4 = new Float32Array(4), V3 = new Float32Array(3), YAW = new Float32Array(4);
const TREN = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

/** Một con rối đang sống trên sân. */
export class Roi {
  constructor(khung, dt, dau = 'dung') {
    this.k = khung; this.dt = dt; this.q = new Float32Array(N * 4); this.w = new Float32Array(N * 4); this.f = new Float32Array(N * 4); this.pos = new Float32Array(N * 3); this.cu = new Float32Array(N * 4); this.cup = new Float32Array(3); this.goc = new Float32Array(3);
    this.nen = { c: dt.clip[dau], u: 0 }; this.fade = 0; this.fadeT = 0.15; this.tren = null; this.trenW = 0; this.trenK = 1; this.x = this.y = this.z = 0; this.yaw = 0; this.ngam = null; this.nghieng = [0, 0]; this.co = 1; this.ep = 1; this.them = []; this.nam = 0; this.khoi = true;
    this.day = khung.mem.map((m) => ({ p: new Float32Array(m.n * 3), v: new Float32Array(m.n * 3) })); this.cho = 0; this.gio = 0; this.moi = true;
  }
  /** Đổi động tác nền (cả người); dáng cũ được giữ lại rồi tan dần sang dáng mới. */
  doi(ten, fade = 0.16, u = 0) { if (this.nen.c.ten === ten) return; this.cu.set(this.q); this.cup.set(this.goc); this.fade = 1; this.fadeT = fade; const c = this.dt.clip[ten]; if (!c) throw new Error('thiếu động tác ' + ten); this.nen = { c, u }; }
  /** Động tác thân trên: đánh, niệm, bắn. a..b: khoảng dùng của động tác, t: thời gian chạy hết. */
  danh(ten, t, a = 0, b = 1, vao = 0.06, ra = 0.16) { this.tren = { c: this.dt.clip[ten], t, a, b, vao, ra, s: 0 }; }
  buoc(dt) { if (this.fade > 0) this.fade = Math.max(0, this.fade - dt / this.fadeT); const t = this.tren; if (t) { t.s += dt; if (t.s >= t.t) this.tren = null; } }

  /** Tính dáng của khung hình này. */
  tinh(dt) {
    const { k, q, w, f, pos } = this, J = k.J; if (k.vat) { q.fill(0); for (let b = 3; b < N * 4; b += 4) q[b] = 1; P.fill(0); this.fade = 0; } else lay(this.nen.c, this.nen.u, q, P); const s = k.hong;
    if (this.fade > 0) { const e = this.fade * this.fade * (3 - 2 * this.fade); for (let b = 0; b < N; b++) ve(q, b * 4, this.cu, b * 4, e); for (let i = 0; i < 3; i++) P[i] += (this.cup[i] - P[i]) * e; }
    this.goc.set(P); let tw = 0, tq = null;
    if (this.tren) {
      const t = this.tren, u = t.a + (t.b - t.a) * Math.min(1, t.s / t.t), e = Math.min(1, t.s / t.vao, (t.t - t.s) / t.ra); tw = e * e * (3 - 2 * e); lay(t.c, u, Q, V3); tq = Q;
      for (const b of TREN) if (b > 1) ve(q, b * 4, Q, b * 4, tw); const h = this.trenK; if (h < 1) { const g = tw * (1 - h); for (const b of [0, 15, 16, 17, 18, 19, 20, 21, 22]) ve(q, b * 4, Q, b * 4, g); for (let i = 0; i < 3; i++) P[i] += (V3[i] - P[i]) * g; }
    }
    for (const [b, x, y, z, a] of this.them) { truc(T4, 0, x, y, z, a); mul(U4, 0, q, b * 4, T4, 0); q.set(U4, b * 4); }
    // hướng người, nghiêng theo gia tốc, ngã
    truc(YAW, 0, 0, 1, 0, this.yaw); const nx = this.nghieng[0], nz = this.nghieng[1], na = Math.hypot(nx, nz); if (na > 1e-4) { truc(T4, 0, nz / na, 0, -nx / na, na); mul(U4, 0, T4, 0, YAW, 0); YAW.set(U4); }
    const c = this.co, ex = c / Math.sqrt(this.ep), ey = c * this.ep; let vx = P[0] * s, vy = k.hong + P[1] * s, vz = J[2] * 0 + P[2] * s; rot(pos, 0, YAW, 0, vx * ex, vy * ey, vz * ex); pos[0] += this.x; pos[1] += this.y; pos[2] += this.z;
    mul(w, 0, YAW, 0, q, 0); f.set(w.subarray(0, 4), 0);
    for (let b = 1; b < N; b++) {
      const p = k.cha[b], i = b * 4, j = p * 4; mul(w, i, w, j, q, i);
      if (b === 1 && tq && tw > 0 && this.trenK > 0) { const yw = this.ngam ?? this.yaw; truc(T4, 0, 0, 1, 0, yw); mul(U4, 0, T4, 0, tq, 0); mul(T4, 0, U4, 0, tq, 4); ve(w, i, T4, 0, tw * this.trenK); } else if (b === 1 && this.ngam !== null && !tq) { let d = this.ngam - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); truc(T4, 0, 0, 1, 0, d * 0.6); mul(U4, 0, T4, 0, w, i); w.set(U4, i); }
      if (CON[b] && !k.vat) mul(f, i, w, i, k.al, i); else for (let n = 0; n < 4; n++) f[i + n] = w[i + n];
      const o = b * 3, a = p * 3; rot(pos, o, f, j, k.off[o] * c, k.off[o + 1] * c, k.off[o + 2] * c); pos[o] += pos[a]; pos[o + 1] += pos[a + 1]; pos[o + 2] += pos[a + 2];
    }
    this.vai(dt);
  }
  /** Vải mềm: hạt nối dây, bị kéo về dáng gốc, đẩy ra khỏi chân và lưng. Tính theo nhịp 1/60 giây cố định. */
  vai(dt) {
    const { k, pos, f, w } = this; if (!k.mem.length) return; const dX = this.x - (this.lx ?? this.x), dZ = this.z - (this.lz ?? this.z), moi = this.moi || Math.hypot(this.lx - this.x, this.lz - this.z) > 3; this.lx = this.x; this.lz = this.z; this.cho = Math.min(0.05, this.cho + dt); let n = moi ? 1 : 0; while (this.cho >= 1 / 60) { this.cho -= 1 / 60; n++; } const h = 1 / 60, G = -13 * h * h * this.co, J = k.J, c = this.co; this.gio += dt; const wx = Math.sin(this.gio * 1.7) * 0.00035, wz = Math.cos(this.gio * 1.3) * 0.00035;
    const gio = k.head.gio || 0; // khăn choàng: sóng gió chạy dọc theo đuôi khăn
    const caps = this.caps ||= new Float32Array(4 * 7), R = k.head.banchan || 0.075; [[15, 16], [16, 17], [19, 20], [20, 21]].forEach(([a, b], i) => { const o = i * 7; for (let t = 0; t < 3; t++) { caps[o + t] = pos[a * 3 + t]; caps[o + 3 + t] = pos[b * 3 + t]; } caps[o + 6] = (i & 1 ? R * 0.85 : R * 1.15) * c; });
    rot(V3, 0, w, 0, 0, 0, 1); let hx = V3[0], hz = V3[2]; { const l = Math.hypot(hx, hz) || 1; hx /= l; hz /= l; } // hướng trước mặt: áo choàng không được lật qua phía này
    k.mem.forEach((m, mi) => {
      const d = this.day[mi], p = d.p, v = d.v, b = m.cha, vay = m.loai === 'vay', toc = m.loai === 'toc' || m.loai === 'ao', theo = vay ? 0.82 : toc ? 0.4 : 0.4, ks = vay ? 0.2 : m.loai === 'ao' ? 0 : toc ? 0.12 : 0.045, dam = vay ? 0.86 : toc ? 0.88 : 0.92;
      const goal = (i) => { rot(V3, 0, f, b * 4, (m.r[i * 3] - J[b * 3]) * c, (m.r[i * 3 + 1] - J[b * 3 + 1]) * c, (m.r[i * 3 + 2] - J[b * 3 + 2]) * c); V3[0] += pos[b * 3]; V3[1] += pos[b * 3 + 1]; V3[2] += pos[b * 3 + 2];
        if (!vay || !i) return; // váy: chân bước tới đâu thì vạt đó bị đẩy ra tới đó
        const rx = m.r[i * 3], rz = m.r[i * 3 + 2] - J[2], rl = Math.hypot(rx, rz) || 1, gx = V3[0], gy = V3[1], gz = V3[2]; rot(V3, 0, w, 0, rx / rl, 0, rz / rl); const ox = V3[0], oz = V3[2]; let e = 0; const thap = m.r[i * 3 + 1] < J[16 * 3 + 1];
        for (const L of [15, 19]) { if (L === 15 ? rx < -0.05 : rx > 0.05) continue; const j = thap ? L + 1 : L; rot(V3, 0, f, j * 4, (rx - J[j * 3]) * c, (m.r[i * 3 + 1] - J[j * 3 + 1]) * c, (m.r[i * 3 + 2] - J[j * 3 + 2]) * c); e = Math.max(e, (V3[0] + pos[j * 3] - gx) * ox + (V3[2] + pos[j * 3 + 2] - gz) * oz); }
        V3[0] = gx + ox * e; V3[1] = gy + e * 0.25; V3[2] = gz + oz * e; };
      if (moi) for (let i = 0; i < m.n; i++) { goal(i); p.set(V3, i * 3); v.fill(0, i * 3, i * 3 + 3); }
      goal(0); const sx = V3[0], sy = V3[1], sz = V3[2], px = p[0], py = p[1], pz = p[2];
      if (!moi) for (let i = 1; i < m.n; i++) { p[i * 3] += dX * theo; p[i * 3 + 2] += dZ * theo; } // một phần vải đi theo người, phần còn lại bị gió kéo
      for (let s = 1; s <= n; s++) {
        const t = s / n; p[0] = px + (sx - px) * t; p[1] = py + (sy - py) * t; p[2] = pz + (sz - pz) * t;
        for (let i = 1; i < m.n; i++) {
          const o = i * 3, a = o - 3; const g_ = gio && m.loai === 'choang' ? gio * Math.sin(this.gio * 1.9 - i * 0.95 + mi) * 0.00035 : 0; let x = p[o] + v[o] * dam + wx * i + g_ * hz * i, y = p[o + 1] + v[o + 1] * dam + G, z = p[o + 2] + v[o + 2] * dam + wz * i - g_ * hx * i; goal(i); const kk = ks * (vay ? 1 : 1 / i); x += (V3[0] - x) * kk; y += (V3[1] - y) * kk; z += (V3[2] - z) * kk;
          if (!toc) for (let u = 0; u < 28; u += 7) { const ax = caps[u], ay = caps[u + 1], az = caps[u + 2], dx = caps[u + 3] - ax, dy = caps[u + 4] - ay, dz = caps[u + 5] - az, to = vay ? 1.25 + 1.15 * Math.sqrt((dx * dx + dz * dz) / (dx * dx + dy * dy + dz * dz + 1e-6)) : 1.1, /* chân giơ càng ngang, vạt váy càng phải phủ rộng */ g = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz + 1e-6))), ex = x - ax - dx * g, ey = y - ay - dy * g, ez = z - az - dz * g, r2 = ex * ex + ey * ey + ez * ez, r = caps[u + 6] * to; if (r2 < r * r && r2 > 1e-8) { const e = r / Math.sqrt(r2) - 1; x += ex * e; y += ey * e; z += ez * e; } }
          if (m.loai === 'choang') { const q = (x - pos[6]) * hx + (z - pos[8]) * hz - (m.r[o + 2] - J[8]) * c - 0.05; if (q > 0) { x -= hx * q; z -= hz * q; } const top = p[a + 1] + m.len[i - 1] * c * (gio ? -0.12 : 0.35); if (y > top) y = top; }
          let dx = x - p[a], dy = y - p[a + 1], dz = z - p[a + 2]; const l = m.len[i - 1] * c / (Math.sqrt(dx * dx + dy * dy + dz * dz) || 1); x = p[a] + dx * l; y = Math.max(0.03, p[a + 1] + dy * l); z = p[a + 2] + dz * l; v[o] = x - p[o]; v[o + 1] = y - p[o + 1]; v[o + 2] = z - p[o + 2]; p[o] = x; p[o + 1] = y; p[o + 2] = z;
        }
      }
      if (!n) { const dx = sx - px, dy = sy - py, dz = sz - pz; for (let i = 0; i < m.n; i++) { const g = Math.max(0, 1 - i / m.n * 0.7 - (i ? theo : 0)); p[i * 3] += dx * g; p[i * 3 + 1] += dy * g; p[i * 3 + 2] += dz * g; } }
    }); this.moi = false;
  }
  /** Ghi ma trận xương vào kết cấu: 3 ô RGBA mỗi xương. */
  ghi(A, o) {
    const { k, f, pos } = this, J = k.J, c = this.co; const put = (i, q, j, jx, jy, jz, x, y, z) => {
      const a = q[j], b = q[j + 1], e = q[j + 2], w = q[j + 3], g = o + i * 12, x2 = a + a, y2 = b + b, z2 = e + e, m0 = (1 - b * y2 - e * z2) * c, m1 = (a * y2 - w * z2) * c, m2 = (a * z2 + w * y2) * c, m4 = (a * y2 + w * z2) * c, m5 = (1 - a * x2 - e * z2) * c, m6 = (b * z2 - w * x2) * c, m8 = (a * z2 - w * y2) * c, m9 = (b * z2 + w * x2) * c, m10 = (1 - a * x2 - b * y2) * c;
      A[g] = m0; A[g + 1] = m1; A[g + 2] = m2; A[g + 3] = x - m0 * jx - m1 * jy - m2 * jz; A[g + 4] = m4; A[g + 5] = m5; A[g + 6] = m6; A[g + 7] = y - m4 * jx - m5 * jy - m6 * jz; A[g + 8] = m8; A[g + 9] = m9; A[g + 10] = m10; A[g + 11] = z - m8 * jx - m9 * jy - m10 * jz;
    };
    for (let b = 0; b < N; b++) put(b, f, b * 4, J[b * 3], J[b * 3 + 1], J[b * 3 + 2], pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]);
    k.mem.forEach((m, mi) => { const p = this.day[mi].p, r = m.r, b = m.cha * 4; for (let i = 0; i < m.xuong.length; i++) { const u = i * 3, l = m.len[i] || 1; rot(V3, 0, f, b, (r[u + 3] - r[u]) / l, (r[u + 4] - r[u + 1]) / l, (r[u + 5] - r[u + 2]) / l); const dx = p[u + 3] - p[u], dy = p[u + 4] - p[u + 1], dz = p[u + 5] - p[u + 2], d = Math.hypot(dx, dy, dz) || 1; tu(T4, 0, V3[0], V3[1], V3[2], dx / d, dy / d, dz / d); mul(U4, 0, T4, 0, f, b); put(m.xuong[i], U4, 0, r[u], r[u + 1], r[u + 2], p[u], p[u + 1], p[u + 2]); } });
  }
  /** Điểm gắn trên xương (mũi kiếm, tay...) trong toạ độ sân. */
  diem(b, x, y, z, o = new Float32Array(3)) { const J = this.k.J, c = this.co; rot(o, 0, this.f, b * 4, (x - J[b * 3]) * c, (y - J[b * 3 + 1]) * c, (z - J[b * 3 + 2]) * c); o[0] += this.pos[b * 3]; o[1] = (o[1] + this.pos[b * 3 + 1]) * KEO; o[2] += this.pos[b * 3 + 2]; return o; }
}
