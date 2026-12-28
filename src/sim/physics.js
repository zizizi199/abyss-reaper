// Vật lý tự viết cho mặt phẳng sân: thân tròn, vật cản tròn và hộp xoay, đẩy nhau theo khối lượng.
// Dùng chung cho máy khách (đoán trước) và máy chủ (quyết định), nên không đụng tới DOM hay Three.js.

export const ARENA = 21; // nửa cạnh sân, mét

/** Đẩy hình tròn (x, z, r) ra khỏi một vật cản. Trả về pháp tuyến nếu có chạm, ghi vị trí mới vào b. */
export function pushOut(b, o, r = b.r) {
  if (o.box) {
    const dx = b.x - o.x, dz = b.z - o.z;
    const lx = dx * o.c + dz * o.s, lz = -dx * o.s + dz * o.c;
    const qx = Math.max(-o.hw, Math.min(o.hw, lx)), qz = Math.max(-o.hd, Math.min(o.hd, lz));
    let nx = lx - qx, nz = lz - qz, d = Math.hypot(nx, nz), pen;
    if (d > 1e-5) {
      if (d >= r) return null;
      nx /= d; nz /= d; pen = r - d;
    } else { // tâm nằm trong hộp: ra theo cạnh gần nhất
      const px = o.hw - Math.abs(lx), pz = o.hd - Math.abs(lz);
      if (px < pz) { nx = Math.sign(lx) || 1; nz = 0; pen = px + r; } else { nx = 0; nz = Math.sign(lz) || 1; pen = pz + r; }
    }
    const wx = nx * o.c - nz * o.s, wz = nx * o.s + nz * o.c;
    b.x += wx * pen; b.z += wz * pen;
    return { nx: wx, nz: wz };
  }
  const dx = b.x - o.x, dz = b.z - o.z, rr = o.r + r, d2 = dx * dx + dz * dz;
  if (d2 >= rr * rr) return null;
  const d = Math.sqrt(d2) || 1e-4, nx = d2 ? dx / d : 1, nz = dz / d;
  b.x += nx * (rr - d); b.z += nz * (rr - d);
  return { nx, nz };
}

/** Giữ thân trong sân và ngoài vật cản; vận tốc bị bỏ phần đâm vào tường nên thân trượt dọc theo cạnh. */
export function collideStatic(b, obstacles, fly = false) {
  let hit = false;
  for (let k = 0; k < 2; k++) {
    let any = false;
    for (const o of obstacles) {
      if (fly && !o.tall) continue;
      const reach = o.reach + b.r;
      if (Math.abs(b.x - o.x) > reach || Math.abs(b.z - o.z) > reach) continue;
      const n = pushOut(b, o);
      if (!n) continue;
      any = hit = true;
      const vn = b.vx * n.nx + b.vz * n.nz;
      if (vn < 0) { b.vx -= vn * n.nx; b.vz -= vn * n.nz; }
    }
    if (!any) break;
  }
  const m = ARENA - b.r;
  if (b.x < -m) { b.x = -m; if (b.vx < 0) b.vx = 0; hit = true; } else if (b.x > m) { b.x = m; if (b.vx > 0) b.vx = 0; hit = true; }
  if (b.z < -m) { b.z = -m; if (b.vz < 0) b.vz = 0; hit = true; } else if (b.z > m) { b.z = m; if (b.vz > 0) b.vz = 0; hit = true; }
  return hit;
}

/** Lưới băm: tìm thân ở gần mà không phải xét mọi cặp. */
export class Grid {
  constructor(cell = 1.6) { this.cell = cell; this.map = new Map(); }
  key(i, j) { return (i + 512) * 1024 + (j + 512); }
  build(list) {
    this.map.clear();
    for (const b of list) {
      const k = this.key(Math.floor(b.x / this.cell), Math.floor(b.z / this.cell)), c = this.map.get(k);
      if (c) c.push(b); else this.map.set(k, [b]);
    }
  }
  near(x, z, r, fn) {
    const a = this.cell, i0 = Math.floor((x - r) / a), i1 = Math.floor((x + r) / a), j0 = Math.floor((z - r) / a), j1 = Math.floor((z + r) / a);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const c = this.map.get(this.key(i, j));
      if (c) for (const b of c) fn(b);
    }
  }
}

/** Các thân động đẩy nhau: sửa vị trí theo tỉ lệ khối lượng và triệt vận tốc lao vào nhau. */
export function separate(list, grid) {
  for (const a of list) {
    grid.near(a.x, a.z, a.r + 1.3, (b) => {
      if (b.id <= a.id || a.fly !== b.fly) return;
      const dx = b.x - a.x, dz = b.z - a.z, rr = a.r + b.r, d2 = dx * dx + dz * dz;
      if (d2 >= rr * rr) return;
      const d = Math.sqrt(d2) || 1e-3, nx = d2 ? dx / d : Math.cos(a.id), nz = d2 ? dz / d : Math.sin(a.id);
      const wa = b.mass / (a.mass + b.mass), wb = 1 - wa, pen = (rr - d) * 0.55;
      a.x -= nx * pen * wa; a.z -= nz * pen * wa; b.x += nx * pen * wb; b.z += nz * pen * wb;
      const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
      if (rel < 0) {
        a.vx += nx * rel * wa; a.vz += nz * rel * wa; b.vx -= nx * rel * wb; b.vz -= nz * rel * wb;
      }
    });
  }
}

/** Góc lệch ngắn nhất từ a tới b, trong (-π, π]. */
export function angDiff(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2; else if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

// ---------------------------------------------------------------- người chơi
export const PLAYER = { r: 0.38, speed: 5.3, accel: 52 };

/** Một nhịp di chuyển của người chơi. Máy khách và máy chủ chạy đúng hàm này nên đoán trước khớp nhau. */
export function stepPlayer(p, inp, dt, obstacles) {
  let mx = inp.mx, mz = inp.mz;
  const l = Math.hypot(mx, mz);
  if (l > 1) { mx /= l; mz /= l; }
  if (p.down) mx = mz = 0;
  const tx = mx * p.speed, tz = mz * p.speed, dx = tx - p.vx, dz = tz - p.vz, d = Math.hypot(dx, dz), a = PLAYER.accel * dt;
  if (d <= a) { p.vx = tx; p.vz = tz; } else { p.vx += dx / d * a; p.vz += dz / d * a; }
  if (l > 0.15 && !p.down) p.face = Math.atan2(mx, mz);
  p.x += p.vx * dt; p.z += p.vz * dt;
  collideStatic(p, obstacles);
}
