// Bố trí Hầm Mộ từ một hạt giống: máy chủ gửi hạt giống, mọi máy khách dựng ra cùng một sân.
import { ARENA } from './physics.js';

export function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const box = (kind, x, z, hw, hd, a, tall) => ({ kind, box: true, x, z, hw, hd, a, c: Math.cos(a), s: Math.sin(a), reach: Math.hypot(hw, hd), tall });
const disc = (kind, x, z, r, tall) => ({ kind, x, z, r, a: 0, reach: r, tall });

/** khu: 0 Hầm Mộ, 1 Thánh Đường (nhiều hồ, cột), 2 Nhà Hát (nhiều nến, ít hồ), 3 Đáy Vực (hồ lửa). */
const BO = [[5, 9, 9, 16, 0.5], [7, 11, 3, 12, 0.06], [2, 8, 7, 22, 0.8], [7, 7, 6, 9, 0.96]];
export function buildMap(seed, khu = 0) {
  const R = rng(seed + khu * 7919), out = [], [ho, cot, hom, nen, lua] = BO[khu];
  const free = (x, z, r, gap) => Math.hypot(x, z) > 5.2 + r && Math.abs(x) < ARENA - 1.4 - r && Math.abs(z) < ARENA - 1.4 - r
    && out.every((o) => Math.hypot(o.x - x, o.z - z) > o.reach + r + gap);
  const put = (n, r, gap, make) => {
    for (let i = 0, tries = 0; i < n && tries < 400; tries++) {
      const x = (R() * 2 - 1) * ARENA, z = (R() * 2 - 1) * ARENA;
      if (!free(x, z, r, gap)) continue;
      out.push(make(x, z)); i++;
    }
  };
  put(ho, 2.6, 2.4, (x, z) => box(R() < lua ? 'fire' : 'soul', x, z, 1.7 + R() * 0.5, 1.7 + R() * 0.5, 0, false));
  put(cot, 0.75, 1.9, (x, z) => disc('column', x, z, 0.62, true));
  put(hom, 1.3, 1.6, (x, z) => box('coffin', x, z, 0.55, 1.15, Math.round(R() * 4) * Math.PI / 4 + (R() - 0.5) * 0.3, false));
  put(nen, 0.4, 1.3, (x, z) => disc('candle', x, z, 0.26, false));
  return out;
}
