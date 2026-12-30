// Gói tin nhị phân: một ảnh chụp trạng thái ~20 byte mỗi người, 12 byte mỗi con quái, 13 byte mỗi sự kiện.
import { E, STATS, TICK, WEAPONS, waveTime, xpNeed } from '../sim/data.js';
import { THANH_VAT } from '../sim/thanhvat.js';

const buf = new DataView(new ArrayBuffer(65536)), TAU = Math.PI * 2;
const ang = (a) => Math.round((((a % TAU) + TAU) % TAU) / TAU * 256) & 255;
const cm = (v) => Math.max(-32768, Math.min(32767, Math.round(v * 100)));

export function encodeSnap(g, events) {
  let o = 0;
  const u8 = (v) => { buf.setUint8(o, v); o += 1; }, u16 = (v) => { buf.setUint16(o, v, true); o += 2; }, mm = (v) => { buf.setInt16(o, Math.max(-32768, Math.min(32767, Math.round(v * 1000))), true); o += 2; }, i16 = (v) => { buf.setInt16(o, cm(v), true); o += 2; };
  u8(1); buf.setUint32(o, g.tick, true); o += 4; buf.setFloat32(o, g.time, true); o += 4;
  u8(g.phase); u8(g.wave); u16(Math.max(0, Math.round((g.phase === 2 || g.phase === 6 ? g.wait : g.left) * 10))); u16(g.level); u8(Math.min(255, g.xp / xpNeed(g.level) * 255)); u16(g.kills);
  u8(g.players.size);
  for (const p of g.players.values()) {
    u8(p.slot); u8((p.down ? 1 : 0) | (p.safe > 0 ? 2 : 0) | (p.online ? 4 : 0) | (p.cards ? 8 : 0) | (p.chieu ? 16 : 0) | (p.daCuu ? 32 : 0)); u8(Math.floor((p.nl || 0) * 255));
    mm(p.x); mm(p.z); mm(p.vx); mm(p.vz); u8(ang(p.face)); u8(Math.min(255, Math.round(p.speed * 25)));
    u16(p.hp); u16(p.maxHp); u16(p.ack); u8(Math.min(255, p.revive * 255));
    u8(p.hero); u16(Math.min(65535, p.hon)); u16(Math.min(65535, p.xu)); u8(p.doi || 0); u8(g.trangThai(p)); u8(Math.min(255, Math.round(g.nhipTay(p) * 50))); u8(Math.min(255, Math.round(g.tam(p) * 100))); for (const L of [p.weapons, STATS.map((x) => p.stats[x.id] || 0), p.rel.map((v) => Math.min(15, v))]) for (let i = 0; i < L.length; i += 2) u8(L[i] | (L[i + 1] || 0) << 4); // bậc vũ khí và thuộc tính, nửa byte mỗi món
  }
  const al = g.allies || [], n = Math.min(230, g.enemies.length), na = Math.min(25, al.length);
  u8(n + na);
  for (let i = 0; i < n; i++) {
    const e = g.enemies[i];
    u16(e.id); u8(e.type); u8(e.skill); i16(e.x); i16(e.z); u8(ang(e.face)); u8(e.state); u8(Math.min(255, e.t / e.dur * 255)); u8(Math.max(1, Math.ceil(e.hp / e.maxHp * 255))); u8(g.ttQuai(e));
  }
  for (let i = 0; i < na; i++) { const e = al[i]; u16(e.id); u8(e.than ? E.THANGAT : E.XUONG); u8(255); i16(e.x); i16(e.z); u8(ang(e.face)); u8(e.state); u8(Math.min(255, e.t / (e.dur || 1) * 255)); u8(Math.min(255, 200 + e.p.slot)); u8(0); }
  const m = Math.min(events.length, 1500);
  u16(m);
  for (let i = 0; i < m; i++) { const v = events[i]; u8(v[0]); u16(v[1]); i16(v[2]); i16(v[3]); i16(v[4]); i16(v[5]); i16(v[6]); }
  return buf.buffer.slice(0, o);
}

export function decodeSnap(ab) {
  const d = new DataView(ab); let o = 1;
  const u8 = () => d.getUint8(o++), u16 = () => (o += 2, d.getUint16(o - 2, true)), i16 = () => (o += 2, d.getInt16(o - 2, true) / 100), mm = () => (o += 2, d.getInt16(o - 2, true) / 1000), rad = () => u8() / 256 * TAU;
  const s = { tick: (o += 4, d.getUint32(o - 4, true)), time: (o += 4, d.getFloat32(o - 4, true)), phase: u8(), wave: u8(), left: u16() / 10, level: u16(), xp: u8() / 255, kills: u16(), players: [], enemies: [], events: [] };
  for (let n = u8(); n--;) {
    const p = { slot: u8() }, f = u8();
    p.down = !!(f & 1); p.safe = !!(f & 2); p.online = !!(f & 4); p.choosing = !!(f & 8); p.dangChieu = !!(f & 16); p.daCuu = !!(f & 32); p.nl = u8() / 255;
    p.x = mm(); p.z = mm(); p.vx = mm(); p.vz = mm(); p.face = rad(); p.speed = u8() / 25;
    p.hp = u16(); p.maxHp = u16(); p.ack = u16(); p.revive = u8() / 255;
    p.hero = u8(); p.hon = u16(); p.xu = u16(); p.doi = u8(); p.tt = u8(); p.nhip = u8() / 50; p.tam = u8() / 100; [p.weapons, p.stats, p.rel] = [WEAPONS.length, STATS.length, THANH_VAT.length].map((n) => { const L = []; for (let i = 0; i < n; i += 2) { const v = u8(); L.push(v & 15, v >> 4); } L.length = n; return L; });
    s.players.push(p);
  }
  for (let n = u8(); n--;) {
    const id = u16(), type = u8(), skill = u8();
    s.enemies.push({ id, type, skill, x: i16(), z: i16(), face: rad(), state: u8(), k: u8() / 255, hp: u8() / 255, tt: u8(), ally: skill === 255 });
  }
  for (let n = u16(); n--;) s.events.push([u8(), u16(), i16(), i16(), i16(), i16(), i16()]);
  return s;
}

/** Lệnh di chuyển và nút chiêu: 6 byte. */
export function encodeInput(i) {
  const d = new DataView(new ArrayBuffer(6));
  d.setUint8(0, 2); d.setUint16(1, i.seq, true); d.setInt8(3, Math.round(i.mx * 100)); d.setInt8(4, Math.round(i.mz * 100)); d.setUint8(5, i.nut ? 1 : 0);
  return d.buffer;
}

export function decodeInput(ab) {
  if (ab.byteLength !== 6) return null;
  const d = new DataView(ab);
  if (d.getUint8(0) !== 2) return null;
  const c = (v) => Math.max(-1, Math.min(1, v / 100));
  return { seq: d.getUint16(1, true), mx: c(d.getInt8(3)), mz: c(d.getInt8(4)), nut: d.getUint8(5) & 1 };
}
export { TICK, waveTime };
