// Dò bảng SUC trong src/sim/data.js để các vũ khí cùng loại mạnh ngang nhau. Chạy: node tools/can-bang.mjs [số lần dò] [số ván mỗi phép đo]
// Điểm của một vũ khí = trung bình nhân của sát thương thật mỗi giây ở ba tình huống: đám đông (nặng gấp đôi), ít quái, một trùm đứng gần.
import { ENEMIES, ST, SUC, WEAPONS } from '../src/sim/data.js';
import { Game } from '../src/sim/game.js';

const LAN = +(process.argv[2] ?? 6), N = +(process.argv[3] ?? 8), T = [0, 1, 5, 3, 2], TRUM = ENEMIES.findIndex((e) => e.boss);
export const CANH = { dong: 36, thua: 8, trum: 1 };
/** Món có ích ngoài sát thương thì được ít sát thương hơn: khiên đỡ đòn, trống đẩy lùi, băng làm chậm và đóng băng. */
export const BOT = { 1: 0.85, 18: 0.65, 19: 0.8, 22: 0.85 };
/** Riêng bậc I: vũ khí khởi đầu bù cho nhân vật. Seraphine có sẵn thêm cầu và nổ lan nên bớt; Vesna và Vô Danh ít máu nên thêm. */
const DAU = { 2: 0.85, 4: 1.25, 21: 1.45 };
/** Huyền thoại: bậc I mạnh gấp chừng này so với hai vũ khí bậc V sinh ra nó; và thiên về đánh ít mục tiêu hơn vũ khí thường, vì gộp hai món thì đám đông đã quá đủ. */
const HON = 1.5, TRUM_LEG = 1.15, V_LEG = 2.7; // V_LEG: bậc V mạnh gấp chừng này bậc I
export function chay(L, canh, n = N) {
  let S = 0; for (let r = 0; r < n; r++) {
    const g = new Game({ seed: r * 7 + 3 }); g.addPlayer(0, 'a', 0); g.start(); g.wave = 20; g.obstacles = []; g.nen.clear(); g.enemies = []; const p = g.players.get(0); p.x = p.z = 0; p.weapons = p.weapons.map((_, i) => L[i] || 0); p.H = { ...p.H, power: 1, rate: 0, area: 0, crit: 0 }; g.tinhDo(p);
    for (let k = 0; k < 600; k++) {
      while (g.enemies.filter((e) => e.alive).length < CANH[canh]) { const a = g.R() * 6.283, d = canh === 'trum' ? 2.4 : 4 + g.R() * 5, e = g.spawn(canh === 'trum' ? TRUM : T[(g.R() * 5) | 0], p.x + Math.sin(a) * d, p.z + Math.cos(a) * d); e.state = ST.MOVE; if (canh === 'trum') { e.hp = e.maxHp = 1e7; e.def = { ...e.def, speed: 0.9 }; } }
      g.acc = -1e9; g.xp = -1e9; g.pending = 0; g.left = 1e9; p.safe = 0; p.hp = p.maxHp = 1e6; p.nl = p.khien = 0; g.input(0, { seq: k, mx: Math.sin(k * 0.03) * 0.9, mz: Math.cos(k * 0.03) * 0.9 });
      if (canh === 'trum') for (const e of g.enemies) { if (e.state !== ST.MOVE && e.state !== ST.RISE) e.state = ST.MOVE; const dx = e.x - p.x, dz = e.z - p.z, l = Math.hypot(dx, dz) || 1, m = e.r + 1.6; if (l > m) { e.x = p.x + dx / l * m; e.z = p.z + dz / l * m; } }
      const B = g.enemies.map((e) => [e, Math.max(0, e.hp)]); g.step(); for (const [e, h] of B) S += Math.max(0, h - Math.max(0, e.hp));
    }
  } return S / n / 20;
}
const do3 = (L, n) => Object.fromEntries(Object.keys(CANH).map((k) => [k, Math.max(1, chay(L, k, n))])), tbn = (L) => Math.exp(L.reduce((t, x) => t + Math.log(x), 0) / L.length);
export const diem = (o) => (o.dong ** 2 * o.thua * o.trum) ** 0.25;
if (process.argv[1]?.endsWith('can-bang.mjs')) {
  const thuong = [], leg = [], lechTrum = (o) => o.trum / o.dong, kep = (v, a, b) => Math.max(a, Math.min(b, v)); WEAPONS.forEach((w, i) => (w.leg ? leg : thuong).push(i)); let dich;
  for (let l = 0; l <= LAN; l++) {
    const D = {}; for (const i of [...thuong, ...leg]) D[i] = [do3({ [i]: 1 }), do3({ [i]: 5 })]; const cap = {}; for (const i of leg) cap[i] = do3({ [WEAPONS[i].a]: 5, [WEAPONS[i].b]: 5 });
    dich ||= { t: [0, 1].map((b) => tbn(thuong.map((i) => diem(D[i][b]) / (BOT[i] || 1) / (b ? 1 : DAU[i] || 1)))) }; // giữ nguyên sức chung của cả nhóm, chỉ san cho đều
    if (l === LAN || l === 0) { const f = (o) => ['dong', 'thua', 'trum'].map((k) => o[k].toFixed(0).padStart(6)).join(''); console.log(`--- lần ${l}`); for (const i of thuong) console.log(WEAPONS[i].name.padEnd(22), 'I', f(D[i][0]), 'điểm', diem(D[i][0]).toFixed(0).padStart(5), '| V', f(D[i][1]), 'điểm', diem(D[i][1]).toFixed(0).padStart(5)); for (const i of leg) console.log(WEAPONS[i].name.padEnd(22), 'I/cặp', ['dong', 'thua', 'trum'].map((k) => (D[i][0][k] / cap[i][k]).toFixed(2)).join(' '), 'chung', (diem(D[i][0]) / diem(cap[i])).toFixed(2), '| điểm I', diem(D[i][0]).toFixed(0), 'V', diem(D[i][1]).toFixed(0)); }
    if (l === LAN) break;
    for (const nhom of [thuong, leg]) { const m = nhom === leg ? tbn(thuong.map((i) => lechTrum(D[i][1]))) * TRUM_LEG : tbn(nhom.map((i) => lechTrum(D[i][1]))); for (const i of nhom) SUC[i][2] = kep(SUC[i][2] * (m / lechTrum(D[i][1])) ** 0.6, 0.4, 3.2); } // kéo sức đánh trùm so với đánh đám đông lại gần nhau
    for (const i of thuong) for (const b of [0, 1]) SUC[i][b] *= (dich.t[b] * (BOT[i] || 1) * (b ? 1 : DAU[i] || 1) / diem(D[i][b])) ** 0.9;
    const c = tbn(leg.filter((i) => !BOT[i]).map((i) => diem(cap[i]))); for (const i of leg) { SUC[i][0] *= (c * HON * (BOT[i] || 1) / diem(D[i][0])) ** 0.9; SUC[i][1] *= (c * HON * V_LEG * (BOT[i] || 1) / diem(D[i][1])) ** 0.9; }
  }
  console.log('SUC = [' + SUC.map((x) => `[${x.map((v) => +v.toFixed(2)).join(', ')}]`).join(', ') + ']');
}
